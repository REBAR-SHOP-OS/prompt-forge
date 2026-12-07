// Job-Orchestrator — domain gateway (single public ingress for this domain).
//
// Public contract (v1):
//   - listMyJobs() -> { items: JobSummary[] }
//   - createJob({ providerKey, requestedModel?, prompt }) -> { jobId, status, video? }
//   - getJob({ jobId })  -> JobDetail
//
// createJob orchestrates: external-api-adapter.resolveRoute → start_job RPC
// (atomic credit debit) → external-api-adapter.startGeneration → if complete,
// complete_job RPC (writes asset + flips status). If async, leaves job in
// "processing" for the worker/poller to finish in a later phase.

import { z } from "https://esm.sh/zod@3.23.8";
import { errorResponse, jsonResponse, readJsonBody, startRequest } from "../../core/http.ts";
import { authenticate } from "../../core/auth.ts";
import { getEnv } from "../../core/env.ts";
import { getServiceClient, getUserScopedClient } from "../../core/supabase.ts";
import { logError, logInfo, writeApiRequestLog } from "../../core/observability.ts";
import { writeAuditLog } from "../../core/audit.ts";
import { rateLimit } from "../../core/ratelimit.ts";
import { parseOwnedStorageRef } from "../../core/owned-storage.ts";
import { authorizeReferences, rlsSharedAssetLookup } from "../../core/reference-auth.ts";
import { createReferenceSession } from "../../core/reference-fetch.ts";
import { jobService } from "./service.ts";
import { aiGateway } from "../external-api-adapter/service.ts";
import type { ProviderKey } from "../external-api-adapter/contract.ts";
import type { DomainContractMeta } from "../_gateway/types.ts";

export const JOB_ORCHESTRATOR_CONTRACT: DomainContractMeta = {
  domain: "job-orchestrator",
  version: "v1",
  operations: ["listMyJobs", "createJob", "getJob", "deleteJob"],
} as const;

const CreateJobSchema = z.object({
  providerKey: z.enum(["wan", "flow", "local"]),
  requestedModel: z.string().trim().min(1).max(100).optional(),
  clientRequestId: z.string().uuid().optional(),
  prompt: z.string().min(1).max(16000),
  firstFrameUrl: z.string().url().max(2048).optional(),
  lastFrameUrl: z.string().url().max(2048).optional(),
  /** Persistent character/reference image URL(s) for identity anchoring (max 3). */
  referenceImageUrls: z.array(z.string().url().max(2048)).max(3).optional(),
  durationSeconds: z.union([z.literal(5), z.literal(10), z.literal(15)]).optional(),
  aspectRatio: z.enum(["9:16", "1:1", "16:9"]).optional(),
  /** Durable per-project group id so all clips in one session stay one draft. */
  draftGroupId: z.string().uuid().optional(),
  /** Authoritative narration (spoken lines) written in the scenario for this card. */
  narrationText: z.string().max(8000).optional(),
});

const GetJobSchema = z.object({ jobId: z.string().uuid() });
const DeleteJobSchema = z.object({ jobId: z.string().uuid() });
const MAX_PROVIDER_START_ATTEMPTS = 3;

const SUPABASE_STORAGE_ORIGIN = new URL(getEnv("SUPABASE_URL")).origin;

// Local video routers (ComfyUI/Wan/LTX on the RTX box) often return the clip
// inline as a `data:video/mp4;base64,...` URL instead of a hosted link. Storing
// that multi-MB string in the asset row bloats the DB and the preview fails to
// load it. Decode such payloads once and upload to our video bucket, returning a
// real URL — mirroring the Veo download/re-upload path. Non-data URLs pass
// through unchanged.
// Persist a completed video into our own durable storage so playback never
// breaks when a provider's temporary URL expires.
//   - data:        -> decode + upload (local-LLM router path)
//   - our storage  -> return as-is (already durable; no needless re-copy)
//   - http(s) other -> download provider bytes + re-host, with a safe fallback
//                      to the original URL if the download/upload fails (so a
//                      job never falsely fails or refunds credits).
async function materializeVideoUrl(
  svc: ReturnType<typeof getServiceClient>,
  userId: string,
  videoUrl: string,
): Promise<string> {
  // 1) Local-LLM router data URLs — decode and upload.
  if (videoUrl.startsWith("data:")) {
    const match = videoUrl.match(/^data:([^;,]+)?(;base64)?,(.*)$/s);
    if (!match) throw new Error("Local router returned an unparseable data URL");
    const contentType = match[1] || "video/mp4";
    const isBase64 = Boolean(match[2]);
    const rawData = match[3] ?? "";

    let bytes: Uint8Array;
    if (isBase64) {
      const binary = atob(rawData);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    } else {
      bytes = new TextEncoder().encode(decodeURIComponent(rawData));
    }

    const ext = contentType.includes("webm") ? "webm" : "mp4";
    const path = `${userId}/local-${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await svc.storage
      .from("merged-videos")
      .upload(path, bytes, { contentType, upsert: false });
    if (upErr) {
      logError("local video upload failed", { error: upErr.message, path });
      throw new Error(`Local video upload failed: ${upErr.message}`);
    }
    // Persist a bucket-relative path (not a getPublicUrl() result): the
    // merged-videos bucket is now PRIVATE, so a `/object/public/...` URL is
    // dead. The frontend re-signs bucket-relative paths on demand.
    return `merged-videos/${path}`;
  }

  // 2) Anything that already lives in our own Supabase storage is durable.
  //    This includes bucket-relative paths: pollVeo and the branch above now
  //    return `merged-videos/<path>` rather than a dead `/object/public/` URL.
  //    Without this check such a value falls through to (3) and we fetch() a
  //    string that is not a URL — one failed request and one error log per
  //    completed job, for a value that was already durable.
  if (/^(merged-videos|user-videos)\//.test(videoUrl)) return videoUrl;

  const ownStoragePrefix = `${new URL(getEnv("SUPABASE_URL")).origin}/storage/v1/object/`;
  if (videoUrl.startsWith(ownStoragePrefix)) return videoUrl;

  // 3) External provider URL (e.g. DashScope/WAN): these are short-lived and
  //    expire, leaving blank cards. Download the bytes and re-host in our own
  //    private bucket so playback stays durable.
  try {
    const res = await fetch(videoUrl);
    if (!res.ok) throw new Error(`download failed: HTTP ${res.status}`);
    const contentType = res.headers.get("content-type") || "video/mp4";
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength === 0) throw new Error("download returned 0 bytes");

    const ext = contentType.includes("webm")
      ? "webm"
      : (videoUrl.split("?")[0].toLowerCase().endsWith(".webm") ? "webm" : "mp4");
    const uploadType = ext === "webm" ? "video/webm" : "video/mp4";
    const path = `${userId}/job-${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await svc.storage
      .from("merged-videos")
      .upload(path, bytes, { contentType: uploadType, upsert: false });
    if (upErr) throw new Error(`upload failed: ${upErr.message}`);

    logInfo("provider video re-hosted", { userId, bytes: bytes.byteLength, path });
    return `merged-videos/${path}`;
  } catch (e) {
    // Non-fatal: keep the provider URL so the job still completes and is
    // playable short-term. We never fail/refund a job over re-hosting.
    logError("provider video re-host failed, keeping provider URL", {
      error: (e as Error).message,
    });
    return videoUrl;
  }
}
const EXTRA_PUBLIC_FRAME_HOSTS = getEnv("ALLOWED_PUBLIC_FRAME_HOSTS", false)
  .split(",")
  .map((value) => value.trim().toLowerCase())
  .filter(Boolean);

function isAllowedFrameUrl(url: string, userId: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") {
    return false;
  }

  // Only trust URLs hosted on our own Supabase storage origin.
  if (parsed.origin === SUPABASE_STORAGE_ORIGIN) {
    const path = parsed.pathname;
    // Accept both public and signed object URLs for the caller's own wan-frames
    // uploads. The frontend signs private-bucket frames for preview, so the
    // path arrives as /object/sign/... rather than /object/public/...
    const publicPrefix = `/storage/v1/object/public/wan-frames/${userId}/`;
    const signPrefix = `/storage/v1/object/sign/wan-frames/${userId}/`;
    return path.startsWith(publicPrefix) || path.startsWith(signPrefix);
  }

  return EXTRA_PUBLIC_FRAME_HOSTS.includes(parsed.hostname.toLowerCase());
}

// Reference (Character Sheet) images come from the user's own image buckets
// (e.g. user-images / generator assets), not wan-frames, so they use a more
// relaxed-but-still-safe check: HTTPS, and either hosted on our own Supabase
// storage origin under the caller's own user folder, or an explicitly allowlisted
// public host. Prevents SSRF to arbitrary URLs while accepting signed/public
// object URLs for the user's character assets.
// Authorizes every reference for the caller (own folder, exact RLS-visible
// generator_user_images row incl. library shares, or allowlisted host).
// Used at job creation AND again right before every provider start/retry so a
// revoked share can never reach a paid render.
async function authorizeJobReferences(userId: string, authHeader: string, urls: readonly string[]): Promise<boolean> {
  if (urls.length === 0) return true;
  const { allOk } = await authorizeReferences(urls, {
    userId,
    ownStorageOrigin: SUPABASE_STORAGE_ORIGIN,
    extraHosts: EXTRA_PUBLIC_FRAME_HOSTS,
    lookup: rlsSharedAssetLookup(getUserScopedClient(authHeader)),
  });
  return allOk;
}

export async function loadCallerReferenceImages(
  userId: string,
  authHeader: string,
  urls: readonly string[],
): Promise<{ images: Array<{ mimeType: string; data: string }>; revalidate: () => Promise<void> } | null> {
  if (urls.length === 0) return null;
  const session = createReferenceSession(
    urls.map((url) => ({ url })),
    {
      userId,
      ownStorageOrigin: SUPABASE_STORAGE_ORIGIN,
      extraHosts: EXTRA_PUBLIC_FRAME_HOSTS,
      lookup: rlsSharedAssetLookup(getUserScopedClient(authHeader)),
    },
    { ownStorageOrigin: SUPABASE_STORAGE_ORIGIN, authHeader, anonKey: getEnv("SUPABASE_ANON_KEY") },
  );
  try {
    await session.prepare();
    // A share revoked while a LATER reference was downloading must not leave
    // earlier bytes usable: re-check every reference once all are downloaded.
    await session.revalidate();
  } catch (e) {
    throw new Error(`Reference image access could not be validated for this user (${(e as Error).message})`);
  }
  const images = urls.map((url) => {
    const m = /^data:([^;]+);base64,(.*)$/.exec(session.dataUrl(url));
    if (!m) throw new Error("Reference image access could not be validated for this user");
    return { mimeType: m[1], data: m[2] };
  });
  return { images, revalidate: () => session.revalidate() };
}

// Estimate render progress when the provider hasn't reported one yet.
// Capped conservatively so the UI never falsely implies "almost done".
// Real provider progress (when present) is honored as-is up to 99 — only
// actual completion returns 100.
function expectedRenderMsForDuration(durationSeconds: number | null | undefined): number {
  const dur = durationSeconds && durationSeconds > 0 ? durationSeconds : 5;
  return Math.max(120_000, dur * 30_000);
}

function estimateProgressFromJob(
  status: string,
  createdAt: string | undefined,
  durationSeconds?: number | null,
): number | null {
  if (status === "completed") return 100;
  if (status === "failed" || status === "cancelled") return null;
  const startedAt = createdAt ? Date.parse(createdAt) : NaN;
  const expectedMs = expectedRenderMsForDuration(durationSeconds);
  if (!Number.isFinite(startedAt)) return status === "pending" ? 8 : 20;
  const elapsed = Date.now() - startedAt;
  const ratio = elapsed / expectedMs;
  if (status === "pending") return Math.max(8, Math.min(20, Math.round(8 + ratio * 12)));
  // Ramp to 60 over the expected window, then creep slowly toward ~95 so a
  // long-running provider job doesn't appear frozen. Only real completion = 100.
  if (ratio <= 1) return Math.max(15, Math.round(15 + ratio * 45));
  const tail = ratio - 1;
  return Math.min(95, Math.round(60 + (tail / (tail + 3)) * 35));
}

// Dynamic hard-timeout: longer clips legitimately take longer; we still
// guarantee no job stays "processing" forever.
function stuckTimeoutMsForDuration(durationSeconds: number | null | undefined): number {
  const dur = durationSeconds && durationSeconds > 0 ? durationSeconds : 5;
  // Floor at 15min for short clips, scale up for longer ones, cap at 45min.
  return Math.min(45 * 60_000, Math.max(15 * 60_000, dur * 2.5 * 60_000));
}

function providerStartHandoffTimeoutMs(durationSeconds: number | null | undefined): number {
  // With async create, a job can legitimately sit in pending while a slow local
  // router or provider accepts the request. Fail the handoff before the final
  // stuck-timeout, but never at the old 60s synchronous-start threshold.
  return Math.min(stuckTimeoutMsForDuration(durationSeconds) - 60_000, 10 * 60_000);
}

function providerStartClaimStaleSeconds(
  providerKey: ProviderKey | string | null | undefined,
  durationSeconds: number | null | undefined,
): number {
  if (providerKey === "local") {
    const raw = Number(Deno.env.get("LOCAL_VIDEO_ROUTER_TIMEOUT_MS"));
    const localTimeoutMs = Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 300_000;
    return Math.ceil(Math.max(localTimeoutMs + 60_000, 180_000) / 1000);
  }
  return Math.ceil(Math.min(providerStartHandoffTimeoutMs(durationSeconds), 120_000) / 1000);
}

function buildStatusMessage(
  status: string,
  createdAt: string | undefined,
  durationSeconds: number | null | undefined,
  hasError: boolean,
): string | null {
  if (status === "completed") return "Ready";
  if (status === "failed") return hasError ? "Render failed — credits refunded" : "Failed";
  if (status === "cancelled") return "Cancelled";
  if (status === "pending") return "Queued — waiting for provider";
  // processing
  const startedAt = createdAt ? Date.parse(createdAt) : NaN;
  if (!Number.isFinite(startedAt)) return "Rendering";
  const elapsedMin = (Date.now() - startedAt) / 60_000;
  const expectedMin = expectedRenderMsForDuration(durationSeconds) / 60_000;
  if (elapsedMin < expectedMin * 0.8) return "Rendering";
  if (elapsedMin < expectedMin * 1.5) return "Still rendering — almost there";
  return "Still rendering — provider is taking longer than usual";
}

function safeUserStatusMessage(raw: string | null | undefined): string | null {
  const value = raw?.replace(/\s+/g, " ").trim();
  if (!value) return null;
  if (/api[_-]?key|bearer\s+|token|secret|password|authorization/i.test(value)) {
    return "Render failed — credits refunded";
  }
  return value.slice(0, 240);
}

function safeProviderFailureReason(raw: string | null | undefined): string {
  return safeUserStatusMessage(raw) ?? "Provider start failed — credits refunded";
}

async function failedJobMessage(
  svc: ReturnType<typeof getServiceClient>,
  userId: string,
  jobId: string,
): Promise<string | null> {
  const { data, error } = await svc
    .from("billing_credit_transactions")
    .select("description")
    .eq("user_id", userId)
    .eq("job_id", jobId)
    .eq("type", "refund")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    logError("failedJobMessage lookup failed", { error: error.message, jobId });
    return null;
  }
  return safeUserStatusMessage((data as { description?: string | null } | null)?.description);
}

type EdgeRuntimeGlobal = typeof globalThis & {
  EdgeRuntime?: { waitUntil?: (promise: Promise<unknown>) => void };
};

interface BackgroundStartParams {
  userId: string;
  /** Caller's bearer header, used to revalidate references under RLS. */
  authHeader: string;
  jobId: string;
  requestId: string;
  providerKey: ProviderKey;
  resolvedModel: string;
  estimatedCost: number;
  prompt: string;
  firstFrameUrl: string | null;
  lastFrameUrl: string | null;
  referenceImageUrls: string[];
  durationSeconds: 5 | 10 | 15 | null;
  aspectRatio: "9:16" | "1:1" | "16:9";
}

function waitUntilBackground(task: Promise<unknown>, context?: { requestId?: string; jobId?: string; provider?: string }) {
  const runtime = globalThis as EdgeRuntimeGlobal;
  if (typeof runtime.EdgeRuntime?.waitUntil === "function") {
    runtime.EdgeRuntime.waitUntil(task);
    logInfo("background provider start retained", {
      requestId: context?.requestId,
      jobId: context?.jobId,
      provider: context?.provider,
      mode: "waitUntil",
    });
    return;
  }
  logError("EdgeRuntime.waitUntil unavailable; provider start is best-effort", {
    requestId: context?.requestId,
    jobId: context?.jobId,
    provider: context?.provider,
  });
  // Local/Deno test fallback. The task itself owns its errors, so this is safe.
  void task;
}

async function runProviderStartInline(task: Promise<unknown>, context?: { requestId?: string; jobId?: string; provider?: string }) {
  logInfo("provider start retained", {
    requestId: context?.requestId,
    jobId: context?.jobId,
    provider: context?.provider,
    mode: "inline",
  });
  await task;
}

async function startProviderGenerationInBackground(
  svc: ReturnType<typeof getServiceClient>,
  params: BackgroundStartParams,
): Promise<void> {
  const startedAt = Date.now();
  let statusCode = 200;
  let errorCode: string | null = null;

  try {
    logInfo("provider start queued", {
      requestId: params.requestId,
      jobId: params.jobId,
      provider: params.providerKey,
      model: params.resolvedModel,
    });

    // Re-authorize AND download every required reference with the caller's
    // own storage permissions immediately before the paid provider start (and
    // every redispatch). Revocation since job creation, a missing/expired
    // object, a network failure or a bad image all throw here -> failJob with
    // refund below, and the provider is never called.
    const callerRefs = await loadCallerReferenceImages(params.userId, params.authHeader, params.referenceImageUrls);

    const gen = await aiGateway.startGeneration(params.providerKey, params.resolvedModel, {
      prompt: params.prompt,
      firstFrameUrl: params.firstFrameUrl,
      lastFrameUrl: params.lastFrameUrl,
      referenceImageUrls: params.referenceImageUrls.length > 0 ? params.referenceImageUrls : null,
      referenceImages: callerRefs?.images ?? null,
      // Adapter calls this right before each paid start request.
      revalidateReferences: callerRefs?.revalidate ?? null,
      durationSeconds: params.durationSeconds,
      aspectRatio: params.aspectRatio,
    });

    if (!gen.providerJobId && !(gen.isComplete && gen.videoUrl)) {
      errorCode = "PROVIDER_NO_JOB_ID";
      statusCode = 502;
      await jobService.failJob(svc, {
        userId: params.userId,
        jobId: params.jobId,
        reason: "Provider did not return a job id",
        refundCredits: true,
      });
      logError("background start returned no providerJobId", {
        requestId: params.requestId,
        jobId: params.jobId,
        provider: params.providerKey,
      });
      return;
    }

    if (gen.providerJobId) {
      await jobService.markProcessing(svc, params.userId, params.jobId, gen.providerJobId);
    }

    if (gen.isComplete && gen.videoUrl) {
      const storagePath = await materializeVideoUrl(svc, params.userId, gen.videoUrl);
      await jobService.completeJob(svc, {
        userId: params.userId,
        jobId: params.jobId,
        storagePath,
        thumbnailUrl: gen.thumbnailUrl,
        aspectRatio: gen.aspectRatio,
        duration: gen.duration,
      });
    }

    await writeAuditLog(svc, {
      actorUserId: params.userId,
      action: "job_orchestrator.provider_start",
      targetType: "generation_job",
      targetId: params.jobId,
      requestId: params.requestId,
      metadata: {
        provider: params.providerKey,
        model: params.resolvedModel,
        status: gen.isComplete ? "completed" : "processing",
      },
    });
    logInfo("provider start finished", {
      requestId: params.requestId,
      jobId: params.jobId,
      provider: params.providerKey,
      providerJobId: gen.providerJobId,
      complete: gen.isComplete,
    });
  } catch (e) {
    const reason = safeProviderFailureReason((e as Error).message);
    statusCode = 502;
    errorCode = "PROVIDER_START_FAILED";
    try {
      await jobService.recordProviderStartError(svc, params.userId, params.jobId, reason);
    } catch (recordError) {
      logError("background provider-start error persist failed", {
        requestId: params.requestId,
        jobId: params.jobId,
        error: (recordError as Error).message,
      });
    }
    try {
      await jobService.failJob(svc, {
        userId: params.userId,
        jobId: params.jobId,
        reason,
        refundCredits: true,
      });
    } catch (failError) {
      logError("background failJob persist failed", {
        requestId: params.requestId,
        jobId: params.jobId,
        error: (failError as Error).message,
      });
    }
    logError("background provider start failed", {
      requestId: params.requestId,
      jobId: params.jobId,
      provider: params.providerKey,
      error: reason,
    });
  } finally {
    await writeApiRequestLog(svc, {
      requestId: params.requestId,
      userId: params.userId,
      route: "/job-orchestrator/provider-start",
      method: "BACKGROUND",
      statusCode,
      latencyMs: Date.now() - startedAt,
      providerKey: params.providerKey,
      modelKey: params.resolvedModel,
      estimatedCost: params.estimatedCost,
      errorCode,
    });
  }
}

async function dispatchProviderStartIfClaimed(
  svc: ReturnType<typeof getServiceClient>,
  params: BackgroundStartParams,
  options: { inline?: boolean } = {},
): Promise<boolean> {
  const claimed = await jobService.claimProviderStart(
    svc,
    params.userId,
    params.jobId,
    providerStartClaimStaleSeconds(params.providerKey, params.durationSeconds),
  );
  if (!claimed) {
    logInfo("provider start claim skipped", {
      requestId: params.requestId,
      jobId: params.jobId,
      provider: params.providerKey,
    });
    return false;
  }
  const task = startProviderGenerationInBackground(svc, params);
  const context = {
    requestId: params.requestId,
    jobId: params.jobId,
    provider: params.providerKey,
  };
  if (options.inline) {
    await runProviderStartInline(task, context);
  } else {
    waitUntilBackground(task, context);
  }
  return true;
}

async function failProviderStartAfterRetries(
  svc: ReturnType<typeof getServiceClient>,
  userId: string,
  detail: {
    id: string;
    provider_key?: string | null;
    provider_start_attempts?: number | null;
    provider_start_claimed_at?: string | null;
    provider_start_last_error?: string | null;
  },
  requestedDuration: number | null | undefined,
): Promise<boolean> {
  const attempts = detail.provider_start_attempts ?? 0;
  if (attempts < MAX_PROVIDER_START_ATTEMPTS) return false;
  const claimStartedAt = detail.provider_start_claimed_at ? Date.parse(detail.provider_start_claimed_at) : NaN;
  const hasFreshClaim = Number.isFinite(claimStartedAt) &&
    Date.now() - claimStartedAt < providerStartClaimStaleSeconds(detail.provider_key, requestedDuration) * 1000;
  if (hasFreshClaim) return false;
  const reason = safeProviderFailureReason(
    detail.provider_start_last_error ?? "Provider start could not be confirmed after several attempts — credits refunded.",
  );
  await jobService.failJob(svc, {
    userId,
    jobId: detail.id,
    reason,
    refundCredits: true,
  });
  return true;
}

export const jobOrchestratorGateway = {
  contract: JOB_ORCHESTRATOR_CONTRACT,

  async handle(req: Request, operation: string): Promise<Response> {
    const ctx = startRequest(req, `/${JOB_ORCHESTRATOR_CONTRACT.domain}/${operation}`);
    const svc = getServiceClient();
    try {
      const auth = await authenticate(req);
      if (!auth) {
        await writeApiRequestLog(svc, { ...ctx, statusCode: 401, latencyMs: Date.now() - ctx.startedAt, errorCode: "UNAUTHORIZED" });
        return errorResponse("UNAUTHORIZED", "Missing or invalid token", 401, ctx.requestId);
      }

      const userClient = getUserScopedClient(auth.authHeader);

      switch (operation) {
        case "listMyJobs": {
          const limitParam = Number(new URL(req.url).searchParams.get("limit"));
          const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(500, Math.floor(limitParam)) : undefined;
          const items = await jobService.listMyJobs(auth.userId, userClient, limit, new URL(req.url).searchParams.get("shared") === "1");
          await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 200, latencyMs: Date.now() - ctx.startedAt });
          return jsonResponse({ items, requestId: ctx.requestId });
        }

        case "getJob": {
          const url = new URL(req.url);
          const jobIdParam = url.searchParams.get("jobId") ?? undefined;
          const parsed = GetJobSchema.safeParse({ jobId: jobIdParam });
          if (!parsed.success) {
            return errorResponse("VALIDATION_ERROR", "jobId required", 400, ctx.requestId);
          }
          let detail = await jobService.getMyJob(auth.userId, parsed.data.jobId, userClient);
          if (!detail) {
            await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 200, latencyMs: Date.now() - ctx.startedAt, errorCode: "NOT_FOUND" });
            return jsonResponse({ error: { code: "NOT_FOUND", message: "Job not found" }, missing: true, requestId: ctx.requestId });
          }

          let progressPercent: number | null = null;
          let terminalFailedReason: string | null = null;
          const requestedDuration = (detail as { requested_duration?: number | null }).requested_duration ?? null;
          let providerStartRedispatched = false;
          if (
            detail.status === "processing" &&
            detail.provider_job_id &&
            detail.provider_key
          ) {
            try {
              const pollReferenceUrls = detail.reference_image_urls ?? [];
              const poll = await aiGateway.pollGeneration(
                detail.provider_key as ProviderKey,
                detail.provider_job_id,
                {
                  client: svc,
                  userId: auth.userId,
                  // A poll can trigger a PAID Veo extension start. Carry the
                  // caller-scoped reference authorization into polling so a
                  // share revoked while phase 1 renders is re-checked (under
                  // this caller's RLS) immediately before that submission.
                  revalidateReferences: pollReferenceUrls.length > 0
                    ? async () => {
                      if (!(await authorizeJobReferences(auth.userId, auth.authHeader, pollReferenceUrls))) {
                        throw new Error("Reference image access changed");
                      }
                    }
                    : null,
                },
              );
              logInfo("inline poll result", {
                jobId: detail.id,
                provider: detail.provider_key,
                pollStatus: poll.status,
                pollProgress: poll.progressPercent ?? null,
                hasVideo: Boolean(poll.videoUrl),
              });
              if (poll.status === "completed" && poll.videoUrl) {
                const storagePath = await materializeVideoUrl(svc, auth.userId, poll.videoUrl);
                await jobService.completeJob(svc, {
                  userId: auth.userId,
                  jobId: detail.id,
                  storagePath,
                  thumbnailUrl: poll.thumbnailUrl,
                  aspectRatio: poll.aspectRatio,
                  duration: poll.duration,
                });
                detail = await jobService.getMyJob(auth.userId, parsed.data.jobId, userClient) ?? detail;
                progressPercent = 100;
              } else if (poll.status === "failed") {
                terminalFailedReason = poll.reason ?? "Generation failed";
                try {
                  await jobService.failJob(svc, {
                    userId: auth.userId,
                    jobId: detail.id,
                    reason: poll.reason ?? null,
                    refundCredits: true,
                  });
                  detail = await jobService.getMyJob(auth.userId, parsed.data.jobId, userClient) ?? detail;
                } catch (e) {
                  logError("failJob persist failed", { error: (e as Error).message, jobId: detail.id });
                }
                progressPercent = null;
              } else {
                // Persist updated durable provider state (e.g. Veo extension
                // handoff) so a later poll picks up the right operation even
                // after an edge function restart.
                if (poll.providerJobId && poll.providerJobId !== detail.provider_job_id) {
                  try {
                    await jobService.markProcessing(svc, auth.userId, detail.id, poll.providerJobId);
                    detail = await jobService.getMyJob(auth.userId, parsed.data.jobId, userClient) ?? detail;
                  } catch (e) {
                    logError("persist providerJobId failed", { error: (e as Error).message, jobId: detail.id });
                  }
                }
                progressPercent = poll.progressPercent ?? estimateProgressFromJob(detail.status, detail.created_at, requestedDuration);
              }
            } catch (e) {
              // Don't fail the request just because polling errored — return current state.
              logError("inline poll failed", {
                error: (e as Error).message,
                stack: (e as Error).stack,
                jobId: detail.id,
                provider: detail.provider_key,
              });
              progressPercent = estimateProgressFromJob(detail.status, detail.created_at, requestedDuration);
            }
          } else {
            progressPercent = estimateProgressFromJob(detail.status, detail.created_at, requestedDuration);
          }

          // Self-healing fallback: EdgeRuntime.waitUntil is fast but not a
          // durable queue. If a pending job has no provider id and no active
          // fresh claim, polling can safely re-dispatch provider start. The DB
          // claim guarantees only one caller actually starts the provider.
          if (
            !terminalFailedReason &&
            (detail.status === "processing" || detail.status === "pending") &&
            !detail.provider_job_id &&
            (detail.provider_key === "wan" || detail.provider_key === "flow" || detail.provider_key === "local") &&
            detail.model_key
          ) {
            try {
              const failedAfterRetries = await failProviderStartAfterRetries(svc, auth.userId, detail, requestedDuration);
              if (failedAfterRetries) {
                terminalFailedReason = safeProviderFailureReason(detail.provider_start_last_error);
                detail = await jobService.getMyJob(auth.userId, parsed.data.jobId, userClient) ?? detail;
                progressPercent = null;
              } else {
                // Re-resolve persisted provider/model state before a self-heal
                // dispatch. This applies the same cloud model allowlist and
                // explicit pricing as createJob, so an old or tampered row can
                // never become an unpriced provider call.
                const redispatchRoute = await aiGateway.resolveRoute(
                  svc,
                  detail.provider_key as ProviderKey,
                  detail.model_key,
                  detail.input_prompt,
                  {
                    durationSeconds: requestedDuration,
                    hasLastFrame: Boolean(detail.last_frame_url),
                    hasReferenceImages: (detail.reference_image_urls?.length ?? 0) > 0,
                  },
                );
                providerStartRedispatched = await dispatchProviderStartIfClaimed(svc, {
                  userId: auth.userId,
                  authHeader: auth.authHeader,
                  jobId: detail.id,
                  requestId: ctx.requestId,
                  providerKey: redispatchRoute.providerKey,
                  resolvedModel: redispatchRoute.resolvedModel,
                  estimatedCost: redispatchRoute.estimatedCost,
                  prompt: detail.input_prompt,
                  firstFrameUrl: detail.first_frame_url ?? null,
                  lastFrameUrl: detail.last_frame_url ?? null,
                  referenceImageUrls: detail.reference_image_urls ?? [],
                  durationSeconds: (requestedDuration === 5 || requestedDuration === 10 || requestedDuration === 15) ? requestedDuration : null,
                  aspectRatio: detail.requested_aspect_ratio === "9:16" || detail.requested_aspect_ratio === "1:1" || detail.requested_aspect_ratio === "16:9"
                    ? detail.requested_aspect_ratio
                    : "16:9",
                });
              }
              if (providerStartRedispatched) {
                detail = await jobService.getMyJob(auth.userId, parsed.data.jobId, userClient) ?? detail;
                progressPercent = estimateProgressFromJob(detail.status, detail.created_at, requestedDuration);
              }
            } catch (e) {
              logError("provider start redispatch failed", {
                error: (e as Error).message,
                jobId: detail.id,
                provider: detail.provider_key,
              });
            }
          }

          // Early-stuck guard: if the row sits in pending/processing without a
          // provider_job_id (so the inline poll above can never advance it),
          // fail with refund after the async provider-start handoff window.
          // This must be comfortably longer than slow router start calls; the
          // previous 60s threshold was only safe for synchronous provider start.
          if (
            !terminalFailedReason &&
            !providerStartRedispatched &&
            (detail.status === "processing" || detail.status === "pending") &&
            !detail.provider_job_id
          ) {
            const startedAt = Date.parse(detail.created_at);
            const claimStartedAt = detail.provider_start_claimed_at ? Date.parse(detail.provider_start_claimed_at) : NaN;
            const hasFreshClaim = Number.isFinite(claimStartedAt) && Date.now() - claimStartedAt < providerStartClaimStaleSeconds(detail.provider_key, requestedDuration) * 1000;
            if (!hasFreshClaim && Number.isFinite(startedAt) && Date.now() - startedAt > providerStartHandoffTimeoutMs(requestedDuration)) {
              terminalFailedReason = "Provider never returned a job id — credits refunded. Please try again.";
              try {
                await jobService.failJob(svc, {
                  userId: auth.userId,
                  jobId: detail.id,
                  reason: terminalFailedReason,
                  refundCredits: true,
                });
                detail = await jobService.getMyJob(auth.userId, parsed.data.jobId, userClient) ?? detail;
              } catch (e) {
                logError("null-providerJobId fail failed", { error: (e as Error).message, jobId: detail.id });
              }
              progressPercent = null;
            }
          }

          // Final safety net: if the job is still "processing" after the
          // hard timeout, force-fail with refund so the UI doesn't sit on a
          // forever-rendering card. Skips if we already flipped to terminal.
          if (
            !terminalFailedReason &&
            !providerStartRedispatched &&
            (detail.status === "processing" || detail.status === "pending")
          ) {
            const startedAt = Date.parse(detail.created_at);
            const stuckTimeoutMs = stuckTimeoutMsForDuration(requestedDuration);
            if (Number.isFinite(startedAt) && Date.now() - startedAt > stuckTimeoutMs) {
              const minutes = Math.round(stuckTimeoutMs / 60_000);
              terminalFailedReason = `Video provider did not return a result within ${minutes} minutes. Credits refunded — please try again.`;
              try {
                await jobService.failJob(svc, {
                  userId: auth.userId,
                  jobId: detail.id,
                  reason: terminalFailedReason,
                  refundCredits: true,
                });
                detail = await jobService.getMyJob(auth.userId, parsed.data.jobId, userClient) ?? detail;
              } catch (e) {
                logError("stuck-timeout fail failed", { error: (e as Error).message, jobId: detail.id });
              }
              progressPercent = null;
            }
          }

          const responseStatus = terminalFailedReason ? "failed" : detail.status;
          const responseDetail = terminalFailedReason
            ? { ...detail, status: "failed" as const }
            : detail;
          const persistedFailedMessage = responseStatus === "failed"
            ? await failedJobMessage(svc, auth.userId, detail.id)
            : null;
          const statusMessage = terminalFailedReason
            ?? persistedFailedMessage
            ?? buildStatusMessage(responseStatus, detail.created_at, requestedDuration, Boolean(persistedFailedMessage));

          await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 200, latencyMs: Date.now() - ctx.startedAt });
          return jsonResponse({
            ...responseDetail,
            progress_percent: progressPercent,
            status_message: statusMessage,
            requestId: ctx.requestId,
          });
        }

        case "createJob": {
          if (req.method !== "POST") {
            return errorResponse("METHOD_NOT_ALLOWED", "Use POST", 405, ctx.requestId);
          }
          if (!rateLimit(`jobs-create:${auth.userId}`, 10, 60_000)) {
            await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 429, latencyMs: Date.now() - ctx.startedAt, errorCode: "RATE_LIMITED" });
            return errorResponse("RATE_LIMITED", "Too many requests", 429, ctx.requestId);
          }

          const bodyResult = await readJsonBody<unknown>(req, ctx.requestId);
          if (!bodyResult.ok) {
            return bodyResult.response;
          }

          const parsed = CreateJobSchema.safeParse(bodyResult.value);
          if (!parsed.success) {
            return jsonResponse({ error: { code: "VALIDATION_ERROR", details: parsed.error.flatten().fieldErrors }, requestId: ctx.requestId }, 400);
          }

          const prompt = aiGateway.sanitizePrompt(parsed.data.prompt);
          const providerKey = parsed.data.providerKey as ProviderKey;
          const firstFrameUrl = parsed.data.firstFrameUrl ?? null;
          const lastFrameUrl = parsed.data.lastFrameUrl ?? null;

          if (firstFrameUrl && !isAllowedFrameUrl(firstFrameUrl, auth.userId)) {
            await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 400, latencyMs: Date.now() - ctx.startedAt, errorCode: "INVALID_FIRST_FRAME_URL" });
            return errorResponse(
              "INVALID_FIRST_FRAME_URL",
              "firstFrameUrl must point to your own wan-frames upload",
              400,
              ctx.requestId,
            );
          }

          if (lastFrameUrl && !isAllowedFrameUrl(lastFrameUrl, auth.userId)) {
            await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 400, latencyMs: Date.now() - ctx.startedAt, errorCode: "INVALID_LAST_FRAME_URL" });
            return errorResponse(
              "INVALID_LAST_FRAME_URL",
              "lastFrameUrl must point to your own wan-frames upload",
              400,
              ctx.requestId,
            );
          }

          // Persistent character/reference image(s). Filtered to the caller's own
          // assets; any URL that fails the safety check is dropped (non-fatal) so
          // generation still proceeds with the frame-based continuation.
          // Required references are never silently dropped: any reference the
          // caller cannot access fails the request BEFORE a job is created or
          // credits are debited.
          const referenceImageUrls = parsed.data.referenceImageUrls ?? [];
          if (!(await authorizeJobReferences(auth.userId, auth.authHeader, referenceImageUrls))) {
            await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 400, latencyMs: Date.now() - ctx.startedAt, errorCode: "REFERENCE_NOT_AUTHORIZED" });
            return errorResponse("REFERENCE_NOT_AUTHORIZED", "One or more reference images could not be validated. Re-select the product/character and try again.", 400, ctx.requestId);
          }

          // Image-to-video accepts one or both frames; text-to-video provides
          // neither. No additional cross-frame validation needed here.

          // Veo (flow) renders 8s base clips; 10s/15s are now delivered by
          // chaining a Veo extension call inside the adapter (~15s total).
          // No up-front rejection needed — the adapter handles the chain.

          // Preflight: for local models, verify the router is configured BEFORE
          // creating a job + debiting credits, so a misconfiguration never
          // leaves a broken Pending job behind.
          if (providerKey === "local") {
            const localStatus = await aiGateway.localVideoStatus(false);
            if (localStatus.status === "not_configured") {
              await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 503, latencyMs: Date.now() - ctx.startedAt, errorCode: "LOCAL_NOT_CONFIGURED" });
              return errorResponse("LOCAL_NOT_CONFIGURED", localStatus.message, 503, ctx.requestId);
            }
          }



          // Cross-domain call via external-api-adapter contract.
          // Pass duration + lastFrame so cost is accurate and Veo tier is
          // chosen correctly (Fast unless last-frame interpolation needed).
          const route = await aiGateway.resolveRoute(svc, providerKey, parsed.data.requestedModel, prompt, {
            durationSeconds: parsed.data.durationSeconds ?? 5,
            hasLastFrame: Boolean(lastFrameUrl),
            hasReferenceImages: referenceImageUrls.length > 0,
          });

          // Convert USD cost to credits (1 credit = $0.01). Local models are
          // allowed to cost 0 because they run on the RTX box, not a cloud API.
          const costCredits = Math.max(0, Math.ceil(route.estimatedCost * 100));

          // Atomic: duplicate-guard + quota check + balance debit + create pending job.
          const chosenAspectRatio = parsed.data.aspectRatio ?? "16:9";
          let jobId: string;
          try {
            jobId = await jobService.createJob(svc, {
              userId: auth.userId,
              prompt,
              providerKey: route.providerKey,
              modelKey: route.resolvedModel,
              estimatedCost: costCredits,
              clientRequestId: parsed.data.clientRequestId ?? null,
              firstFrameUrl,
              lastFrameUrl,
              referenceImageUrls: referenceImageUrls.length > 0 ? referenceImageUrls : null,
              aspectRatio: chosenAspectRatio,
              durationSeconds: parsed.data.durationSeconds ?? null,
              draftGroupId: parsed.data.draftGroupId ?? null,
              narrationText: parsed.data.narrationText ?? null,
            });
          } catch (e) {
            const msg = (e as Error).message ?? "";
            logError("createJob failed", { error: msg });

            // Map RPC error tags → clean HTTP responses for the UI.
            if (msg.includes("duplicate_job")) {
              await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 409, latencyMs: Date.now() - ctx.startedAt, errorCode: "DUPLICATE_JOB" });
              return errorResponse("DUPLICATE_JOB", "An identical request was just submitted. Please wait a moment.", 409, ctx.requestId);
            }
            if (msg.includes("quota_exceeded_daily")) {
              await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 402, latencyMs: Date.now() - ctx.startedAt, errorCode: "QUOTA_DAILY" });
              return errorResponse("QUOTA_DAILY", "Daily generation budget reached. Try again tomorrow or ask an admin to raise your limit.", 402, ctx.requestId);
            }
            if (msg.includes("quota_exceeded_monthly")) {
              await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 402, latencyMs: Date.now() - ctx.startedAt, errorCode: "QUOTA_MONTHLY" });
              return errorResponse("QUOTA_MONTHLY", "Monthly generation budget reached. Ask an admin to raise your limit.", 402, ctx.requestId);
            }
            if (msg.includes("insufficient_credits")) {
              await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 402, latencyMs: Date.now() - ctx.startedAt, errorCode: "INSUFFICIENT_CREDITS" });
              return errorResponse("INSUFFICIENT_CREDITS", "Not enough credits for this generation. Top up to continue.", 402, ctx.requestId);
            }
            // Row locks on the user's profile/quota were held by another in-flight
            // create for too long (lock_timeout) or the statement ran long
            // (statement_timeout). Fail fast and tell the client to retry instead
            // of letting the request hang to the 120s client timeout.
            if (/lock_timeout|statement_timeout|canceling statement due to|lock timeout/i.test(msg)) {
              await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 503, latencyMs: Date.now() - ctx.startedAt, errorCode: "JOB_START_BUSY" });
              return errorResponse("JOB_START_BUSY", "The service is busy finishing your previous request. Please try again in a moment.", 503, ctx.requestId);
            }
            await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 500, latencyMs: Date.now() - ctx.startedAt, errorCode: "JOB_START_FAILED" });
            return errorResponse("JOB_START_FAILED", "Could not start the job. Please try again.", 500, ctx.requestId);
          }

          // Trigger generation through the adapter contract.
          // Debug/repeatability: record which reference image(s) anchored this job.
          if (referenceImageUrls.length > 0) {
            logInfo("job reference images", {
              jobId,
              provider: route.providerKey,
              referenceCount: referenceImageUrls.length,
            });
          }
          const providerStartParams = {
            userId: auth.userId,
            authHeader: auth.authHeader,
            jobId,
            requestId: ctx.requestId,
            providerKey: route.providerKey,
            resolvedModel: route.resolvedModel,
            estimatedCost: route.estimatedCost,
            prompt,
            firstFrameUrl,
            lastFrameUrl,
            referenceImageUrls,
            durationSeconds: parsed.data.durationSeconds ?? null,
            aspectRatio: chosenAspectRatio,
          } satisfies BackgroundStartParams;
          // For cloud providers, the external create call is short and must be
          // durable before we answer the browser. Relying only on waitUntil is
          // best-effort in edge runtimes and is what leaves user-visible Pending
          // cards with no provider_job_id. Local routers can be long-running, so
          // they keep the background/self-healing path.
          const providerStartInline = route.providerKey === "flow" || route.providerKey === "wan";
          const providerStartDispatched = await dispatchProviderStartIfClaimed(svc, providerStartParams, {
            inline: providerStartInline,
          });
          logInfo("provider start handoff recorded", {
            requestId: ctx.requestId,
            jobId,
            provider: route.providerKey,
            dispatched: providerStartDispatched,
            mode: providerStartInline ? "inline" : "background",
          });

          const postStartDetail = providerStartInline
            ? await jobService.getMyJob(auth.userId, jobId, svc)
            : null;
          if (postStartDetail?.status === "failed") {
            const reason = safeProviderFailureReason(postStartDetail.provider_start_last_error);
            await writeApiRequestLog(svc, {
              ...ctx,
              userId: auth.userId,
              statusCode: 502,
              latencyMs: Date.now() - ctx.startedAt,
              providerKey: route.providerKey,
              modelKey: route.resolvedModel,
              estimatedCost: route.estimatedCost,
              errorCode: "PROVIDER_START_FAILED",
            });
            return errorResponse("PROVIDER_START_FAILED", reason, 502, ctx.requestId);
          }

          await Promise.all([
            writeAuditLog(svc, {
              actorUserId: auth.userId,
              action: "job_orchestrator.create_job",
              targetType: "generation_job",
              targetId: jobId,
              requestId: ctx.requestId,
              metadata: { provider: route.providerKey, model: route.resolvedModel, status: "pending" },
            }),
            writeApiRequestLog(svc, {
              ...ctx, userId: auth.userId, statusCode: 202, latencyMs: Date.now() - ctx.startedAt,
              providerKey: route.providerKey, modelKey: route.resolvedModel, estimatedCost: route.estimatedCost,
            }),
          ]);

          return jsonResponse({
            jobId,
            status: postStartDetail?.status === "completed"
              ? "completed"
              : postStartDetail?.status === "processing"
                ? "processing"
                : "pending",
            videoAssetId: null,
            providerKey: route.providerKey,
            resolvedModel: route.resolvedModel,
            requestId: ctx.requestId,
          }, 202);
        }

        case "deleteJob": {
          if (req.method !== "POST") {
            return errorResponse("METHOD_NOT_ALLOWED", "Use POST", 405, ctx.requestId);
          }
          if (!rateLimit(`jobs-delete:${auth.userId}`, 30, 60_000)) {
            return errorResponse("RATE_LIMITED", "Too many requests", 429, ctx.requestId);
          }

          const bodyResult = await readJsonBody<unknown>(req, ctx.requestId);
          if (!bodyResult.ok) {
            return bodyResult.response;
          }

          const parsed = DeleteJobSchema.safeParse(bodyResult.value);
          if (!parsed.success) {
            return errorResponse("VALIDATION_ERROR", "jobId required", 400, ctx.requestId);
          }

          let storagePaths: string[] = [];
          try {
            storagePaths = await jobService.deleteJob(svc, auth.userId, parsed.data.jobId);
          } catch (e) {
            const msg = (e as Error).message;
            const isNotFound = msg.toLowerCase().includes("not found");
            if (isNotFound) {
              // Idempotent: job already gone (e.g. double-click, stale UI).
              // Return success so the client clears the card cleanly.
              await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 200, latencyMs: Date.now() - ctx.startedAt });
              return jsonResponse({ ok: true, jobId: parsed.data.jobId, requestId: ctx.requestId });
            }
            logError("deleteJob failed", { error: msg, jobId: parsed.data.jobId });
            return errorResponse("DELETE_FAILED", "Could not delete job. Please try again.", 500, ctx.requestId);
          }

          // Best-effort physical deletion. Service-role removes bypass Storage
          // RLS, so prove each value belongs to this caller before deleting it.
          const KNOWN_BUCKETS = ["merged-videos", "wan-frames", "user-videos"] as const;
          const byBucket: Record<string, string[]> = {};
          for (const raw of storagePaths) {
            const owned = parseOwnedStorageRef(raw, SUPABASE_STORAGE_ORIGIN, auth.userId, KNOWN_BUCKETS);
            if (!owned) {
              if (raw) logError("skipped unowned storage purge path", { jobId: parsed.data.jobId });
              continue;
            }
            (byBucket[owned.bucket] ??= []).push(owned.path);
          }
          for (const [bucket, paths] of Object.entries(byBucket)) {
            try {
              const { error: rmErr } = await svc.storage.from(bucket).remove(paths);
              if (rmErr) logError("storage remove failed", { bucket, error: rmErr.message });
            } catch (e) {
              logError("storage remove threw", { bucket, error: (e as Error).message });
            }
          }

          await writeAuditLog(svc, {
            actorUserId: auth.userId,
            action: "job_orchestrator.delete_job",
            targetType: "generation_job",
            targetId: parsed.data.jobId,
            requestId: ctx.requestId,
            metadata: { purgedFiles: storagePaths.length },
          });
          await writeApiRequestLog(svc, { ...ctx, userId: auth.userId, statusCode: 200, latencyMs: Date.now() - ctx.startedAt });
          return jsonResponse({ ok: true, jobId: parsed.data.jobId, requestId: ctx.requestId });
        }

        default:
          return errorResponse("UNKNOWN_OPERATION", `Unknown operation: ${operation}`, 404, ctx.requestId);
      }
    } catch (e) {
      logError("job-orchestrator gateway unhandled", { error: (e as Error).message, operation });
      await writeApiRequestLog(svc, { ...ctx, statusCode: 500, latencyMs: Date.now() - ctx.startedAt, errorCode: "INTERNAL" });
      return errorResponse("INTERNAL", "Internal error", 500, ctx.requestId);
    }
  },
};
