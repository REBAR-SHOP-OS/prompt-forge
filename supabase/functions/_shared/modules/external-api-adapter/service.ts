// External API Adapter — service implementation.
// Provider/model resolution + cost estimation + real provider calls.
// Wan provider uses Alibaba DashScope (Singapore) image-to-video API.
import type { SupabaseClient } from "../../core/supabase.ts";
import { getServiceClient } from "../../core/supabase.ts";
import type {
  AiGateway,
  GenerationPollResult,
  GenerationStartInput,
  GenerationStartResult,
  ProviderKey,
  ResolvedRoute,
  ResolveRouteOptions,
} from "./contract.ts";
import { getEnv } from "../../core/env.ts";
import { logError, logInfo } from "../../core/observability.ts";
import { assertSupportedCloudModel, computeUsd } from "./model-policy.ts";
import {
  buildVeoReferenceImages,
  guardedProviderStart as guardStart,
  ReferenceStartBlockedError,
} from "./reference-guards.ts";

const guardedProviderStart = (
  input: Pick<GenerationStartInput, "referenceImageUrls" | "revalidateReferences">,
  url: string,
  init: RequestInit,
  doFetch: (url: string, init: RequestInit) => Promise<Response> = providerStartFetch,
) => guardStart(input, url, init, doFetch);

/** Map the public model alias to a concrete provider model. The cheaper
 *  Veo 3.1 Fast tier is preferred by default; we fall back to Veo 3.1
 *  Standard when the request *requires* a capability Fast does not support:
 *   - first+last frame interpolation (lastFrame),
 *   - reference (character) images, or
 *   - durations > 8s, delivered via the Veo extension chain.
 *  NOTE: the Veo 3.0 model ids were retired from the Gemini API, so every
 *  flow route now resolves to a Veo 3.1 preview model. */
function resolveVeoModel(model: string, opts: ResolveRouteOptions = {}): string {
  const needs31 =
    Boolean(opts.hasLastFrame) ||
    Boolean(opts.hasReferenceImages) ||
    (opts.durationSeconds ?? 0) > 8;
  if (model === "flow-video-1") {
    return needs31 ? "veo-3.1-generate-preview" : "veo-3.1-fast-generate-preview";
  }
  if (model === "flow-video-1-pro") return "veo-3.1-generate-preview";
  // Legacy/retired Veo 3.0 ids → map onto the closest available 3.1 tier.
  if (model === "veo-3.0-fast-generate-001") return "veo-3.1-fast-generate-preview";
  if (model === "veo-3.0-generate-001") return "veo-3.1-generate-preview";
  return model;
}

/** Veo Fast cannot be extended. When a job needs more than a single 8s base
 *  clip (i.e. an extension chain), force the model up to Veo 3.1 Standard even
 *  if an alias/legacy route resolved to Fast. Keeps the fix independent of the
 *  route-preview path. */
function ensureVeoExtensionCapable(model: string, willExtend: boolean): string {
  if (willExtend && model === "veo-3.1-fast-generate-preview") {
    return "veo-3.1-generate-preview";
  }
  return model;
}

/** Returns true when the resolved Wan model is text-to-video (no frames). */
function isWanTextToVideoModel(model: string): boolean {
  return /-t2v(-|$)/i.test(model);
}

const MOCK_VIDEO_URL = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";
const MOCK_THUMB = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg";

const DASHSCOPE_BASE_URL = "https://dashscope-intl.aliyuncs.com";
const DASHSCOPE_CREATE_PATH = "/api/v1/services/aigc/video-generation/video-synthesis";
const DASHSCOPE_TASK_PATH = "/api/v1/tasks";
const PROVIDER_START_TIMEOUT_MS = 45_000;
function sanitizePrompt(p: string): string {
  return p.replace(/\s+/g, " ").trim();
}

async function providerStartFetch(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_START_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (controller.signal.aborted) {
      throw new Error("Provider did not accept the job before the start timeout. Please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// ---- Provider capability helpers -------------------------------------------
// Centralize which providers/models can accept which kinds of image
// conditioning, so reference-image continuity logic stays explicit instead of
// scattered across each start* function.
//
//  - supportsStartImage:      can take a first-frame/start image (continuation).
//  - supportsReferenceImages: can take separate persistent reference/identity
//                             images (distinct from the start frame).
//
// Only Veo 3.1 exposes a true, dedicated reference-image input today. Wan
// (DashScope) accepts a start frame but has no proven dedicated
// reference-image channel, so it falls back to prompt augmentation.
function supportsStartImage(providerKey: ProviderKey, resolvedModel: string): boolean {
  if (providerKey === "flow") {
    // Veo text-to-video resolves with no frame; i2v paths pass a firstFrameUrl.
    return true;
  }
  if (providerKey === "wan") return !isWanTextToVideoModel(resolvedModel);
  return false;
}

function supportsReferenceImages(providerKey: ProviderKey, resolvedModel: string): boolean {
  // Veo 3.1 (resolved from flow aliases) supports dedicated referenceImages.
  // Veo 3.1 Standard supports dedicated reference images; startVeo upgrades
  // from Fast when references are present, so report true for the flow provider
  // here and let startVeo gate on the concrete model.
  if (providerKey === "flow") return true;
  // No other provider has a proven dedicated reference-image input.
  return false;
}

/** Append a strict character-identity lock to the prompt for providers that
 *  cannot accept dedicated reference images. The URLs are included so a
 *  prompt-aware router can fetch them; the strict wording keeps the subject's
 *  face, body, and full wardrobe identical across chained cards. */
function augmentPromptWithReferences(prompt: string, referenceImageUrls?: string[] | null): string {
  if (!referenceImageUrls || referenceImageUrls.length === 0) return prompt;
  const refs = referenceImageUrls.slice(0, 3).join(", ");
  const lock = [
    "CHARACTER IDENTITY LOCK (highest priority):",
    "The main character MUST be the exact same person as in the reference image(s):",
    `${refs}.`,
    "Keep the identical face, head, hairstyle, skin/body, proportions, and the EXACT same outfit —",
    "same clothing items, same colors, same logos/prints, same trousers, same shoes and accessories.",
    "Do NOT change, restyle, recolor, swap, add, or remove any clothing or accessory.",
    "Do NOT redesign the character. Only the pose, action, camera, and environment may change.",
  ].join(" ");
  return sanitizePrompt(`${lock}\n\n${prompt}`);
}



function getProviderApiKey(providerKey: ProviderKey): string | null {
  if (providerKey === "flow") {
    return Deno.env.get("GEMINI_API_KEY") ?? Deno.env.get("FLOW_API_KEY") ?? null;
  }
  if (providerKey === "wan") return Deno.env.get("WAN_API_KEY") ?? null;
  return null;
}

function allowMockGeneration(): boolean {
  return getEnv("ALLOW_MOCK_GENERATION", false).toLowerCase() === "true";
}



async function resolveRoute(
  svc: SupabaseClient,
  providerKey: ProviderKey,
  requestedModel: string | undefined,
  prompt: string,
  opts: ResolveRouteOptions = {},
): Promise<ResolvedRoute> {
  const { data, error } = await svc
    .from("core_ai_provider_registry")
    .select("provider_key, default_model, enabled")
    .eq("provider_key", providerKey)
    .maybeSingle();

  if (error) throw new Error(`provider lookup failed: ${error.message}`);
  if (!data) throw new Error(`unknown provider: ${providerKey}`);
  if (!data.enabled) throw new Error(`provider disabled: ${providerKey}`);

  const aliasOrModel = (requestedModel?.trim() || data.default_model);
  // For Veo (flow) provider we expand the alias to a concrete model so cost
  // is computed against the actual tier we'll bill against.
  const resolvedModel = providerKey === "flow"
    ? resolveVeoModel(aliasOrModel, opts)
    : aliasOrModel;

  // Never dispatch an arbitrary or unpriced cloud model. This validation is
  // intentionally applied after alias resolution so both caller overrides and
  // provider-registry defaults fail closed against the concrete model id.
  assertSupportedCloudModel(providerKey, resolvedModel);

  const duration = opts.durationSeconds && opts.durationSeconds > 0
    ? opts.durationSeconds
    : 5;
  const estimatedCost = computeUsd(resolvedModel, duration);

  return { providerKey, resolvedModel, estimatedCost };
}

// ----- Wan / DashScope ------------------------------------------------------

interface DashScopeCreateResponse {
  output?: { task_id?: string; task_status?: string };
  request_id?: string;
  code?: string;
  message?: string;
}

interface DashScopeTaskResponse {
  output?: {
    task_id?: string;
    task_status?: "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED" | "UNKNOWN" | "CANCELED";
    video_url?: string;
    submit_time?: string;
    scheduled_time?: string;
    end_time?: string;
    code?: string;
    message?: string;
    /** Some providers return progress like "50%" or a numeric value. */
    progress?: number | string;
  };
  usage?: { duration?: number; SR?: number; output_video_duration?: number; video_count?: number };
  request_id?: string;
  code?: string;
  message?: string;
}

// Expected total render time for 5s 720P i2v on Wan, used purely to estimate
// progress when DashScope does not return a real percentage. Conservative so
// progress doesn't sit at 95% for too short a time.
const WAN_EXPECTED_RENDER_MS = 150_000; // ~2.5 minutes

// Time-based progress that ramps 15 -> 60 over `expectedMs`, then slowly creeps
// 60 -> ~95 on an asymptotic tail so a long-running provider job never looks
// frozen. Never returns 100 (reserved for real completion).
export function creepingProgress(elapsedMs: number, expectedMs: number): number {
  const ratio = expectedMs > 0 ? Math.max(0, elapsedMs) / expectedMs : 0;
  if (ratio <= 1) return Math.max(15, Math.round(15 + ratio * 45));
  const tail = ratio - 1;
  return Math.min(95, Math.round(60 + (tail / (tail + 3)) * 35));
}

function parseProviderProgress(raw: number | string | undefined): number | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(0, Math.min(100, Math.round(raw <= 1 ? raw * 100 : raw)));
  }
  if (typeof raw === "string") {
    const m = raw.match(/(\d+(?:\.\d+)?)/);
    if (m) return Math.max(0, Math.min(100, Math.round(parseFloat(m[1]))));
  }
  return null;
}

function estimateWanProgress(
  status: string,
  submitTime: string | undefined,
  providerProgress: number | null,
): number {
  // Honor the provider's real progress as-is (it's the truth).
  if (providerProgress !== null) return Math.max(0, Math.min(99, providerProgress));
  if (status === "SUCCEEDED") return 100;
  if (status === "FAILED" || status === "CANCELED") return 0;
  if (status === "PENDING") return 8;
  // RUNNING / UNKNOWN with no real provider progress: time-based ramp to 60
  // over the expected window, then a slow asymptotic creep toward ~95 so the
  // bar keeps visibly moving when the provider takes longer than usual instead
  // of freezing at 60. It never reaches 100 — only real completion does.
  const startedAt = submitTime ? Date.parse(submitTime.replace(" ", "T") + "Z") : NaN;
  if (Number.isFinite(startedAt)) {
    return creepingProgress(Date.now() - startedAt, WAN_EXPECTED_RENDER_MS);
  }
  return 20;
}

async function startWanI2V(
  resolvedModel: string,
  input: GenerationStartInput,
  apiKey: string,
): Promise<GenerationStartResult> {
  if (!input.firstFrameUrl && !input.lastFrameUrl) {
    throw new Error("Wan i2v requires at least firstFrameUrl or lastFrameUrl");
  }

  // Per Wan image-to-video general API reference, the new media[] protocol
  // accepts first_frame and/or last_frame entries. When only one frame is
  // provided, the model treats it as the anchor and generates the rest of
  // the clip from the prompt.
  const media: Array<{ type: "first_frame" | "last_frame"; url: string }> = [];
  if (input.firstFrameUrl) {
    media.push({ type: "first_frame", url: await resolveDownloadableFrameUrl(input.firstFrameUrl) });
  }
  if (input.lastFrameUrl) {
    media.push({ type: "last_frame", url: await resolveDownloadableFrameUrl(input.lastFrameUrl) });
  }

  // Wan (DashScope) i2v has no dedicated reference-image channel — media[]
  // only carries first/last frames. Keep firstFrameUrl as the continuation
  // anchor and fold persistent character identity into the prompt as a
  // non-breaking fallback so the subject stays consistent across cards.
  const hasReference = Boolean(input.referenceImageUrls && input.referenceImageUrls.length > 0);
  const wanPrompt = augmentPromptWithReferences(input.prompt, input.referenceImageUrls);

  const body = {
    model: resolvedModel,
    input: {
      prompt: wanPrompt,
      media,
    },

    parameters: {
      resolution: "720P",
      ratio: input.aspectRatio ?? "16:9",
      duration: input.durationSeconds ?? 5,
      // Provider prompt expansion can reinterpret/restyle the character's
      // wardrobe. When a Character Sheet anchor is present, keep the strict
      // identity-lock prompt verbatim instead of letting Wan rewrite it.
      prompt_extend: !hasReference,
      watermark: false,
    },
  };

  const res = await guardedProviderStart(input, `${DASHSCOPE_BASE_URL}${DASHSCOPE_CREATE_PATH}`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "X-DashScope-Async": "enable",
    },
    body: JSON.stringify(body),
  });

  const json = (await res.json().catch(() => ({}))) as DashScopeCreateResponse;
  if (!res.ok) {
    logError("dashscope create failed", {
      status: res.status,
      code: json.code,
      message: json.message,
      requestId: json.request_id,
      model: resolvedModel,
    });
    throw new Error(
      `DashScope ${res.status} ${json.code ?? ""} ${json.message ?? "unknown error"} (request_id=${json.request_id ?? "?"})`.trim(),
    );
  }
  const taskId = json.output?.task_id;
  if (!taskId) {
    throw new Error(`DashScope returned no task_id (request_id=${json.request_id ?? "?"})`);
  }

  return {
    providerJobId: taskId,
    videoUrl: null,
    thumbnailUrl: null,
    aspectRatio: null,
    duration: null,
    isComplete: false,
  };
}

async function startWanT2V(
  resolvedModel: string,
  input: GenerationStartInput,
  apiKey: string,
): Promise<GenerationStartResult> {
  // Wan 2.7 text-to-video: prompt only, no media. Same async create endpoint.
  const body = {
    model: resolvedModel,
    input: { prompt: input.prompt },
    parameters: {
      resolution: "720P",
      ratio: input.aspectRatio ?? "16:9",
      duration: input.durationSeconds ?? 5,
      prompt_extend: true,
      watermark: false,
    },
  };

  const res = await guardedProviderStart(input, `${DASHSCOPE_BASE_URL}${DASHSCOPE_CREATE_PATH}`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "X-DashScope-Async": "enable",
    },
    body: JSON.stringify(body),
  });

  const json = (await res.json().catch(() => ({}))) as DashScopeCreateResponse;
  if (!res.ok) {
    logError("dashscope t2v create failed", {
      status: res.status,
      code: json.code,
      message: json.message,
      requestId: json.request_id,
      model: resolvedModel,
    });
    throw new Error(
      `DashScope ${res.status} ${json.code ?? ""} ${json.message ?? "unknown error"} (request_id=${json.request_id ?? "?"})`.trim(),
    );
  }
  const taskId = json.output?.task_id;
  if (!taskId) {
    throw new Error(`DashScope returned no task_id (request_id=${json.request_id ?? "?"})`);
  }

  return {
    providerJobId: taskId,
    videoUrl: null,
    thumbnailUrl: null,
    aspectRatio: null,
    duration: null,
    isComplete: false,
  };
}

async function pollWanI2V(taskId: string, apiKey: string): Promise<GenerationPollResult> {
  const res = await fetch(`${DASHSCOPE_BASE_URL}${DASHSCOPE_TASK_PATH}/${encodeURIComponent(taskId)}`, {
    method: "GET",
    headers: { "Authorization": `Bearer ${apiKey}` },
  });
  const json = (await res.json().catch(() => ({}))) as DashScopeTaskResponse;
  if (!res.ok) {
    logError("dashscope poll failed", {
      status: res.status, code: json.code, message: json.message, requestId: json.request_id,
    });
    throw new Error(
      `DashScope ${res.status} ${json.code ?? ""} ${json.message ?? "unknown error"} (request_id=${json.request_id ?? "?"})`.trim(),
    );
  }
  const status = json.output?.task_status ?? "UNKNOWN";
  const providerProgress = parseProviderProgress(json.output?.progress);
  const progressPercent = estimateWanProgress(status, json.output?.submit_time, providerProgress);

  if (status === "SUCCEEDED") {
    const sr = json.usage?.SR;
    return {
      status: "completed",
      videoUrl: json.output?.video_url ?? null,
      thumbnailUrl: null,
      aspectRatio: typeof sr === "number" ? `${sr}P` : null,
      duration: json.usage?.output_video_duration ?? json.usage?.duration ?? null,
      progressPercent: 100,
    };
  }
  if (status === "FAILED" || status === "CANCELED") {
    const providerCode = json.output?.code ?? json.code ?? "";
    const providerMessage = json.output?.message ?? json.message ?? `task ${status.toLowerCase()}`;
    // DashScope content moderation ("green net") rejects the prompt or start
    // image. Surface a clear, actionable message so the user knows to reword
    // the prompt / swap the image instead of seeing a bare provider error.
    const isModeration = /DataInspectionFailed|green net|inappropriate content/i.test(
      `${providerCode} ${providerMessage}`,
    );
    const reason = isModeration
      ? "This scene was blocked by the video provider's content filter. Reword the prompt (avoid brand names, real people, logos, or sensitive wording) or change the start image, then try again."
      : providerMessage;
    return {
      status: "failed",
      videoUrl: null,
      thumbnailUrl: null,
      aspectRatio: null,
      duration: null,
      reason,
      progressPercent: null,
    };
  }
  if (status === "RUNNING") {
    return { status: "processing", videoUrl: null, thumbnailUrl: null, aspectRatio: null, duration: null, progressPercent };
  }
  if (status === "UNKNOWN") {
    // DashScope returns UNKNOWN when the task_id is expired (>24h) or invalid.
    // Treat as terminal failure so the job doesn't hang forever.
    return {
      status: "failed",
      videoUrl: null,
      thumbnailUrl: null,
      aspectRatio: null,
      duration: null,
      reason: "Video provider lost track of this task (expired or unknown). Please try again.",
      progressPercent: null,
    };
  }
  return { status: "pending", videoUrl: null, thumbnailUrl: null, aspectRatio: null, duration: null, progressPercent };
}

// ----- Google Veo (Gemini API) ---------------------------------------------

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";
// Single-call Veo clip length. 10s/15s are delivered by chaining one
// 8s base render + one +7s extension call (see veoTargetDuration below).
const VEO_BASE_DURATION_SECONDS = 8;
const VEO_EXTENDED_DURATION_SECONDS = 16; // 8 base + 8 extension

// Veo 3 supports 16:9 and 9:16 only.
function mapVeoAspect(ar: string | null | undefined): "16:9" | "9:16" {
  if (ar === "9:16") return "9:16";
  if (ar && ar !== "16:9") {
    logError("veo aspect downgrade", { requested: ar, used: "16:9" });
  }
  return "16:9";
}

// Per-operation start time for time-based progress estimation only. In-memory
// only; safe to lose across restarts because durable state lives in the
// encoded provider_job_id (see VeoState below).
const veoStartedAt = new Map<string, number>();

// ----- Durable Veo state -----------------------------------------------------
// We encode everything we need to resume a Veo job (including the optional
// extension chain for 10s/15s outputs) inside the provider_job_id stored on
// the job row. That way an edge-function restart between polls cannot lose
// the extension state and silently truncate a 15s clip down to 8s.
//
// Wire format: "veo:v1:<base64url-json>"
interface VeoState {
  // The original predictLongRunning operation name (phase 1).
  initialOp: string;
  // The currently-active operation we should poll (phase 1 op, or phase 2 op
  // once the extension call has been kicked off).
  currentOp: string;
  // 8 for single-call clips, 15 when extension chaining is required.
  targetDuration: number;
  // Veo model name used for the create call (also used for the extension).
  model: string;
  // 16:9 / 9:16 — required to re-issue the extension call.
  aspectRatio: "16:9" | "9:16";
  // Original prompt — required to re-issue the extension call.
  prompt: string;
  // Whether phase 2 (extension) has already been dispatched.
  extensionStarted: boolean;
  // Reference image URLs the initial (guarded) start was authorized for.
  // Carried durably so a later poll can revalidate the caller's access
  // immediately before the PAID extension submission — a share revoked
  // while phase 1 renders must stop the extension, not just the next job.
  // Absent on states written before this field existed.
  referenceImageUrls?: string[];
  // ms since epoch when the *current* phase started; used for progress.
  phaseStartedAt: number;
  // Phase-1 video URI we still need to extend (set when extend was attempted
  // but Veo wasn't ready yet — retried on subsequent polls).
  pendingExtensionUri?: string;
  // How many times we've tried to start the extension. Capped to avoid loops.
  extensionAttempts?: number;
  // ms since epoch — the earliest time we're allowed to retry the extension
  // call. Google needs a real ingest window after phase-1 finishes; retrying
  // every poll (~2-4s) burns the attempt budget before the file is ready.
  nextExtensionAttemptAt?: number;
}

const MAX_EXTENSION_ATTEMPTS = 20;
// Backoff between extension retries when Google says the phase-1 clip isn't
// processed yet. Linear: 15s, 30s, 45s, ... capped at 90s.
const EXTENSION_RETRY_BASE_MS = 15_000;
const EXTENSION_RETRY_CAP_MS = 90_000;

const VEO_STATE_PREFIX = "veo:v1:";

function encodeVeoState(state: VeoState): string {
  // Use UTF-8 safe base64url so non-Latin1 prompts (e.g. Persian) don't blow
  // up btoa() with "Cannot encode string: string contains characters outside
  // of the Latin1 range".
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  const b64 = bytesToBase64(bytes)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  return `${VEO_STATE_PREFIX}${b64}`;
}

function decodeVeoState(providerJobId: string): VeoState | null {
  if (!providerJobId.startsWith(VEO_STATE_PREFIX)) return null;
  const b64url = providerJobId.slice(VEO_STATE_PREFIX.length);
  const padded = b64url.replace(/-/g, "+").replace(/_/g, "/")
    + "=".repeat((4 - (b64url.length % 4)) % 4);
  try {
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as VeoState;
    if (typeof parsed.currentOp !== "string" || typeof parsed.initialOp !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Veo errors that should NOT permanently fail the job — the next poll will
 * retry the same operation. Covers Google's transient capacity / availability
 * messages and standard 5xx-style transient codes.
 */
function isTransientVeoError(message: string | undefined | null): boolean {
  if (!message) return false;
  const m = message.toLowerCase();
  return (
    m.includes("high demand") ||
    m.includes("try again later") ||
    m.includes("temporarily unavailable") ||
    m.includes("temporary") ||
    m.includes("overloaded") ||
    m.includes("unavailable") ||
    m.includes("deadline exceeded") ||
    m.includes("rate limit") ||
    m.includes("quota") ||
    m.includes("resource exhausted") ||
    m.includes("internal error") ||
    m.includes("generation failed") ||
    m.includes("unable to generate") ||
    m.includes("failed to generate") ||
    m.includes("generation incomplete") ||
    m.includes("server error") ||
    m.includes("service unavailable") ||
    m.includes("processing") ||
    isVeoNotProcessedYet(message)
  );
}

/**
 * Veo's extend endpoint briefly rejects a just-finished phase-1 clip with
 * "Input video must be a video that was generated by VEO that has been
 * processed." while Google's side finishes ingesting the file. Retry, don't
 * fail.
 */
function isVeoNotProcessedYet(message: string | undefined | null): boolean {
  if (!message) return false;
  const m = message.toLowerCase();
  return (
    m.includes("has been processed") ||
    m.includes("not been processed") ||
    m.includes("still processing") ||
    m.includes("is being processed") ||
    m.includes("not yet processed") ||
    m.includes("input video must be a video that was generated by veo") ||
    m.includes("must be processed") ||
    m.includes("processing video") ||
    m.includes("video is not ready")
  );
}

async function fetchAsInlineData(url: string): Promise<{ mimeType: string; data: string }> {
  // Frames are commonly staged into our OWN (private) Supabase Storage buckets
  // — e.g. `wan-frames/<userId>/scene-chain-...png` used for >15s scene chaining.
  // A `getPublicUrl()` on a private bucket yields a `/object/public/...` URL that
  // an unauthenticated fetch cannot download (returns 400), which surfaced as
  // "Failed to download …scene-chain-…png" on chained cards. Download those via
  // the service-role client instead. This also works for `/object/sign/...`
  // URLs and is immune to signed-URL expiry during long extension/queue waits.
  const ownStorage = parseOwnStorageObject(url);
  if (ownStorage) {
    const client = getServiceClient();
    const { data, error } = await client.storage
      .from(ownStorage.bucket)
      .download(ownStorage.key);
    if (error || !data) {
      throw new Error(
        `failed to download frame from storage ${ownStorage.bucket}/${ownStorage.key}: ${
          error?.message ?? "no data"
        }`,
      );
    }
    const mimeType = data.type?.split(";")[0]?.trim() || "image/png";
    const buf = new Uint8Array(await data.arrayBuffer());
    return { mimeType, data: bytesToBase64(buf) };
  }

  const r = await fetch(url);
  if (!r.ok) throw new Error(`failed to fetch frame ${url}: ${r.status}`);
  const mimeType = r.headers.get("content-type")?.split(";")[0]?.trim() || "image/png";
  const buf = new Uint8Array(await r.arrayBuffer());
  return { mimeType, data: bytesToBase64(buf) };
}

/**
 * Ensure a frame URL is downloadable by an EXTERNAL provider (e.g. DashScope),
 * which fetches the URL itself over plain HTTP with no auth.
 *
 * Scene-chain / reframe frames are staged into our own Supabase Storage. The
 * `wan-frames` bucket is PRIVATE, so a `getPublicUrl()` `/object/public/...`
 * link returns 400 to an unauthenticated fetch — which surfaced as
 * "Failed to download …scene-chain-…png" on chained cards. For own-storage
 * objects we mint a time-limited signed URL with the service-role client so the
 * provider can download it regardless of the bucket's public/private setting.
 * Genuinely external URLs are returned unchanged.
 */
async function resolveDownloadableFrameUrl(url: string): Promise<string> {
  const ownStorage = parseOwnStorageObject(url);
  if (!ownStorage) return url;
  try {
    const client = getServiceClient();
    // 6h covers long extension/queue waits before the provider downloads it.
    const { data, error } = await client.storage
      .from(ownStorage.bucket)
      .createSignedUrl(ownStorage.key, 6 * 60 * 60);
    if (error || !data?.signedUrl) return url;
    return data.signedUrl;
  } catch {
    return url;
  }
}

/**
 * If `url` points to THIS project's Supabase Storage object API, return its
 * bucket + key so we can download with the service-role client. Otherwise null
 * (genuinely external URL — fall back to a plain fetch).
 */
function parseOwnStorageObject(url: string): { bucket: string; key: string } | null {
  let supabaseUrl: string;
  try {
    supabaseUrl = getEnv("SUPABASE_URL");
  } catch {
    return null;
  }
  let parsed: URL;
  let base: URL;
  try {
    parsed = new URL(url);
    base = new URL(supabaseUrl);
  } catch {
    return null;
  }
  if (parsed.host !== base.host) return null;
  // Matches /storage/v1/object/{public|sign|authenticated}/<bucket>/<key...>
  const m = parsed.pathname.match(
    /^\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/(.+)$/,
  );
  if (!m) return null;
  const bucket = decodeURIComponent(m[1]);
  const key = decodeURIComponent(m[2]);
  if (!bucket || !key) return null;
  return { bucket, key };
}

function bytesToBase64(buf: Uint8Array): string {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < buf.length; i += chunk) {
    bin += String.fromCharCode.apply(null, Array.from(buf.subarray(i, i + chunk)));
  }
  return btoa(bin);
}

async function startVeo(
  resolvedModel: string,
  input: GenerationStartInput,
  apiKey: string,
): Promise<GenerationStartResult> {
  const requested = input.durationSeconds ?? VEO_BASE_DURATION_SECONDS;
  // Veo's single call is capped at 8s; longer requests are served by extension.
  const willExtend = requested > VEO_BASE_DURATION_SECONDS;

  // Expand any alias (no-op when already concrete) and then guarantee the
  // model can actually be extended. Veo Fast does not support the extension
  // chain, so a 10s/15s request must run on Veo 3.1 Standard.
  const hasReferenceImages = Boolean(input.referenceImageUrls && input.referenceImageUrls.length > 0);
  const veoModel = ensureVeoExtensionCapable(
    resolveVeoModel(resolvedModel, {
      durationSeconds: requested,
      hasLastFrame: Boolean(input.lastFrameUrl),
      hasReferenceImages,
    }),
    willExtend,
  );
  const aspectRatio = mapVeoAspect(input.aspectRatio);

  const instance: Record<string, unknown> = { prompt: input.prompt };
  if (input.firstFrameUrl) {
    const frame = await fetchAsInlineData(input.firstFrameUrl);
    instance.image = { bytesBase64Encoded: frame.data, mimeType: frame.mimeType };
  }
  if (input.lastFrameUrl) {
    const frame = await fetchAsInlineData(input.lastFrameUrl);
    if (!input.firstFrameUrl) {
      // "End only" mode: Veo requires an initial `image` for generation and does
      // not support a lone `lastFrame`. Anchor the generation on the user's End
      // frame (image-to-video) instead of sending an invalid last-frame-only
      // request that Veo rejects with a 400. Safe, non-breaking fallback.
      logInfo("veo: last-frame-only request promoted to image-to-video anchor", {
        model: veoModel,
      });
      instance.image = { bytesBase64Encoded: frame.data, mimeType: frame.mimeType };
    } else {
      // Veo 3.1 supports first+last frame interpolation via the `lastFrame` field.
      instance.lastFrame = { bytesBase64Encoded: frame.data, mimeType: frame.mimeType };
    }
  }


  // Persistent identity anchor: forward reference (Character Sheet / product)
  // images so the subject stays consistent across chained cards. Veo 3.1 only;
  // capped at 3. References are REQUIRED once requested: they must arrive
  // pre-authorized and caller-downloaded (input.referenceImages). A missing
  // reference fails the start BEFORE the paid Veo call (the orchestrator then
  // fails the job and refunds) — never a silent identity drop, and never a
  // service-role re-fetch that would bypass the caller's storage permissions.
  instance.referenceImages = buildVeoReferenceImages(input);


  const body = {
    instances: [instance],
    parameters: {
      aspectRatio,
      durationSeconds: VEO_BASE_DURATION_SECONDS,
      // `personGeneration: "allow_all"` was deprecated by Google for image-to-
      // video / interpolation flows. Omit so the default ("allow_adult") applies.
      sampleCount: 1,
    },
  };

  const res = await guardedProviderStart(input, 
    `${GEMINI_BASE}/models/${encodeURIComponent(veoModel)}:predictLongRunning?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  const json = await res.json().catch(() => ({} as Record<string, unknown>));
  if (!res.ok) {
    logError("veo create failed", { status: res.status, body: json, model: veoModel });
    const err = (json as { error?: { message?: string } }).error;
    throw new Error(`Veo ${res.status} ${err?.message ?? "unknown error"}`);
  }
  const opName = (json as { name?: string }).name;
  if (!opName) throw new Error("Veo returned no operation name");

  const targetDuration = willExtend ? VEO_EXTENDED_DURATION_SECONDS : VEO_BASE_DURATION_SECONDS;
  const state: VeoState = {
    initialOp: opName,
    currentOp: opName,
    targetDuration,
    model: veoModel,
    aspectRatio,
    prompt: input.prompt,
    extensionStarted: false,
    phaseStartedAt: Date.now(),
    referenceImageUrls: input.referenceImageUrls && input.referenceImageUrls.length > 0
      ? [...input.referenceImageUrls]
      : undefined,
  };
  veoStartedAt.set(opName, Date.now());

  return {
    providerJobId: encodeVeoState(state),
    videoUrl: null,
    thumbnailUrl: null,
    aspectRatio,
    duration: targetDuration,
    isComplete: false,
  };
}

// Veo clips of 8s typically render in ~60–120s. Bound progress 18..95.
const VEO_EXPECTED_RENDER_MS = 90_000;
function estimateVeoProgressFromState(state: VeoState): number {
  const elapsed = Date.now() - (state.phaseStartedAt || veoStartedAt.get(state.currentOp) || Date.now());
  const ratio = elapsed / VEO_EXPECTED_RENDER_MS;
  const phaseProgress = Math.max(18, Math.min(95, Math.round(18 + ratio * 77)));
  const hasExtension = state.targetDuration > VEO_BASE_DURATION_SECONDS;
  if (!hasExtension) return phaseProgress;
  if (!state.extensionStarted) return Math.round(phaseProgress * 0.5);
  return Math.min(95, 50 + Math.round(phaseProgress * 0.45));
}

async function startVeoExtension(
  state: VeoState,
  videoUri: string,
  apiKey: string,
  revalidateReferences?: (() => Promise<void>) | null,
): Promise<string> {
  // Gemini Developer API for Veo 3.1 video extension accepts the previously
  // generated clip *by URI only* (not inline bytes — that returns 400
  // "`inlineData` isn't supported by this model"). The URI is the same
  // generativelanguage Files resource we got back from phase 1.
  const body = {
    instances: [{
      prompt: state.prompt,
      video: { uri: videoUri },
    }],
    parameters: {
      // The raw Gemini predictLongRunning endpoint does not accept the SDK
      // field `numberOfVideos` for Veo extension. Extension supports a very
      // small parameter set; keep this aligned with the Developer API shape.
      resolution: "720p",
      aspectRatio: state.aspectRatio,
      durationSeconds: VEO_BASE_DURATION_SECONDS,
    },
  };

  // The extension is a PAID provider start, so it goes through the same
  // guard as the initial start: when the job carries references, the
  // caller's access is revalidated immediately before this submission (and
  // the submission is blocked outright when polling carries no revalidation
  // callback). A share revoked during phase 1 therefore stops the extension
  // instead of only blocking future jobs.
  const res = await guardedProviderStart(
    {
      referenceImageUrls: state.referenceImageUrls ?? null,
      revalidateReferences: revalidateReferences ?? null,
    },
    `${GEMINI_BASE}/models/${encodeURIComponent(state.model)}:predictLongRunning?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  const json = await res.json().catch(() => ({} as Record<string, unknown>));
  if (!res.ok) {
    logError("veo extend failed", { status: res.status, body: json, initialOp: state.initialOp });
    const err = (json as { error?: { message?: string } }).error;
    throw new Error(`Veo extend ${res.status} ${err?.message ?? "unknown error"}`);
  }
  const newOp = (json as { name?: string }).name;
  if (!newOp) throw new Error("Veo extension returned no operation name");
  return newOp;
}

async function pollVeo(
  providerJobId: string,
  apiKey: string,
  ctx?: {
    client: SupabaseClient;
    userId: string;
    revalidateReferences?: (() => Promise<void>) | null;
  },
): Promise<GenerationPollResult> {
  // Decode durable state. Fall back to legacy "raw opName" providerJobIds so
  // jobs created before this rollout keep working.
  const state: VeoState = decodeVeoState(providerJobId) ?? {
    initialOp: providerJobId,
    currentOp: providerJobId,
    targetDuration: VEO_BASE_DURATION_SECONDS,
    model: "veo-3.1-generate-preview",
    aspectRatio: "16:9",
    prompt: "",
    extensionStarted: false,
    phaseStartedAt: veoStartedAt.get(providerJobId) ?? Date.now(),
  };

  const res = await fetch(
    `${GEMINI_BASE}/${state.currentOp}?key=${encodeURIComponent(apiKey)}`,
    { method: "GET" },
  );
  const json = (await res.json().catch(() => ({}))) as {
    done?: boolean;
    error?: { message?: string; code?: number };
    response?: {
      generateVideoResponse?: {
        generatedSamples?: Array<{ video?: { uri?: string } }>;
      };
    };
  };

  // Transient HTTP failure on the poll itself (5xx, 429): keep processing,
  // do not throw — the next poll will retry the same operation.
  if (!res.ok) {
    logError("veo poll http failed", { status: res.status, body: json, op: state.currentOp });
    if (res.status >= 500 || res.status === 429 || isTransientVeoError(json.error?.message)) {
      return {
        status: "processing",
        videoUrl: null,
        thumbnailUrl: null,
        aspectRatio: null,
        duration: null,
        progressPercent: estimateVeoProgressFromState(state),
      };
    }
    throw new Error(`Veo poll ${res.status} ${json.error?.message ?? "unknown error"}`);
  }

  if (!json.done) {
    return {
      status: "processing",
      videoUrl: null,
      thumbnailUrl: null,
      aspectRatio: null,
      duration: null,
      progressPercent: estimateVeoProgressFromState(state),
    };
  }

  // The operation finished, possibly with an error.
  if (json.error) {
    // Treat capacity / availability errors as retryable: the next poll will
    // see the same `done:true + error`, so we re-issue the create call to
    // retry from scratch with a fresh operation. This keeps the user job
    // alive instead of immediately failing on a transient capacity spike.
    if (isTransientVeoError(json.error.message)) {
      logError("veo transient terminal error — retrying create", {
        op: state.currentOp,
        message: json.error.message,
      });
      try {
        // Re-issue the same Veo predictLongRunning call (text-only resume).
        // We can't re-attach images here without ctx, so this only fully
        // recovers text-to-video and image-to-video where the orchestrator
        // is fine with retrying the same prompt. For now we just surface
        // a friendlier failure if we can't safely retry.
        // Safer: report processing and let the user manually retry by
        // submitting again. Keeping it as a soft processing state could
        // loop forever on persistent capacity issues, so we mark failed
        // with a clear retryable reason.
        return {
          status: "failed",
          videoUrl: null,
          thumbnailUrl: null,
          aspectRatio: null,
          duration: null,
          reason: "Video provider is at capacity. Please try again in a moment.",
          progressPercent: null,
        };
      } catch (e) {
        logError("veo retry path errored", { error: (e as Error).message });
      }
    }
    return {
      status: "failed",
      videoUrl: null,
      thumbnailUrl: null,
      aspectRatio: null,
      duration: null,
      reason: json.error.message ?? "Veo generation failed",
      progressPercent: null,
    };
  }

  const uri = json.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;
  if (!uri) {
    return {
      status: "failed",
      videoUrl: null,
      thumbnailUrl: null,
      aspectRatio: null,
      duration: null,
      reason: "Veo returned no video URI",
      progressPercent: null,
    };
  }

  if (!ctx) {
    logError("veo poll missing ctx for upload", { op: state.currentOp });
    return {
      status: "processing",
      videoUrl: null,
      thumbnailUrl: null,
      aspectRatio: null,
      duration: null,
      progressPercent: estimateVeoProgressFromState(state),
    };
  }

  const hasExtension = state.targetDuration > VEO_BASE_DURATION_SECONDS;

  // Phase 1 just finished and the user asked for a longer clip → kick off
  // the extension and return updated durable state so the next poll picks
  // up the extension operation even after an edge restart.
  if (hasExtension && !state.extensionStarted) {
    // Honor the backoff timer set by a previous "not yet processed" rejection.
    // Until it elapses, just report processing and don't burn an attempt.
    if (state.nextExtensionAttemptAt && Date.now() < state.nextExtensionAttemptAt) {
      return {
        status: "processing",
        videoUrl: null,
        thumbnailUrl: null,
        aspectRatio: null,
        duration: null,
        progressPercent: 50,
        providerJobId: encodeVeoState(state),
      };
    }

    // Prefer the URI we already captured from a prior phase-1 success.
    const extendUri = state.pendingExtensionUri ?? uri;

    try {
      const newOp = await startVeoExtension(state, extendUri, apiKey, ctx.revalidateReferences);
      const nextState: VeoState = {
        ...state,
        currentOp: newOp,
        extensionStarted: true,
        phaseStartedAt: Date.now(),
        pendingExtensionUri: undefined,
        nextExtensionAttemptAt: undefined,
      };
      veoStartedAt.set(newOp, Date.now());
      return {
        status: "processing",
        videoUrl: null,
        thumbnailUrl: null,
        aspectRatio: null,
        duration: null,
        progressPercent: 50,
        providerJobId: encodeVeoState(nextState),
      };
    } catch (e) {
      // A reference-revalidation block is terminal, not a provider hiccup:
      // fail with the guard's reason instead of retrying toward another
      // paid submission the caller is no longer authorized for.
      if (e instanceof ReferenceStartBlockedError) {
        logError("veo extension blocked by reference revalidation", {
          error: (e as Error).message,
          initialOp: state.initialOp,
        });
        return {
          status: "failed",
          videoUrl: null,
          thumbnailUrl: null,
          aspectRatio: null,
          duration: null,
          reason: (e as Error).message,
          progressPercent: null,
        };
      }
      const errMsg = (e as Error).message;
      const attempts = (state.extensionAttempts ?? 0) + 1;

      // Google sometimes rejects the extend call for a short window after
      // phase 1 finishes ("Input video must be a video that was generated by
      // VEO that has been processed."). Re-queue the same state so the next
      // poll re-issues the extend, up to MAX_EXTENSION_ATTEMPTS, with a
      // growing time gap between attempts so we actually let Google ingest.
      if (isVeoNotProcessedYet(errMsg) && attempts < MAX_EXTENSION_ATTEMPTS) {
        const waitMs = Math.min(EXTENSION_RETRY_BASE_MS * attempts, EXTENSION_RETRY_CAP_MS);
        logInfo("veo extension not ready yet — will retry", {
          attempt: attempts,
          retryInMs: waitMs,
          initialOp: state.initialOp,
        });
        const retryState: VeoState = {
          ...state,
          extensionStarted: false,
          pendingExtensionUri: extendUri,
          extensionAttempts: attempts,
          phaseStartedAt: state.phaseStartedAt,
          nextExtensionAttemptAt: Date.now() + waitMs,
        };
        return {
          status: "processing",
          videoUrl: null,
          thumbnailUrl: null,
          aspectRatio: null,
          duration: null,
          progressPercent: 50,
          providerJobId: encodeVeoState(retryState),
        };
      }

      logError("veo extension start failed", { error: errMsg, initialOp: state.initialOp, attempts });
      const friendly = isVeoNotProcessedYet(errMsg)
        ? "Video provider could not finalize the 15s extension after multiple attempts. Please try again."
        : `Video provider could not extend clip: ${errMsg}`;
      return {
        status: "failed",
        videoUrl: null,
        thumbnailUrl: null,
        aspectRatio: null,
        duration: null,
        reason: friendly,
        progressPercent: null,
      };
    }
  }

  // Final download + re-upload to our own merged-videos bucket, which is
  // private (20260827160000) — the returned value is a bucket-relative path,
  // not a public URL.
  const downloadUrl = uri.includes("?")
    ? `${uri}&key=${encodeURIComponent(apiKey)}`
    : `${uri}?key=${encodeURIComponent(apiKey)}`;
  const dl = await fetch(downloadUrl);
  if (!dl.ok) {
    logError("veo download failed", { status: dl.status });
    throw new Error(`Veo download ${dl.status}`);
  }
  const bytes = new Uint8Array(await dl.arrayBuffer());

  const path = `${ctx.userId}/veo-${crypto.randomUUID()}.mp4`;
  const { error: upErr } = await ctx.client.storage
    .from("merged-videos")
    .upload(path, bytes, { contentType: "video/mp4", upsert: false });
  if (upErr) {
    logError("veo upload failed", { error: upErr.message, path });
    throw new Error(`Veo upload failed: ${upErr.message}`);
  }
  // Persist a bucket-relative path (not a getPublicUrl() result): the
  // merged-videos bucket is now PRIVATE, so a `/object/public/...` URL is
  // dead. The frontend re-signs bucket-relative paths on demand.
  return {
    status: "completed",
    videoUrl: `merged-videos/${path}`,
    thumbnailUrl: null,
    aspectRatio: null,
    duration: state.targetDuration,
    progressPercent: 100,
  };
}

async function startGeneration(
  providerKey: ProviderKey,
  resolvedModel: string,
  input: GenerationStartInput,
): Promise<GenerationStartResult> {
  const apiKey = getProviderApiKey(providerKey);

  // Make reference-image continuity behavior explicit and observable.
  if (input.referenceImageUrls && input.referenceImageUrls.length > 0) {
    logInfo("reference-image continuity", {
      providerKey,
      resolvedModel,
      referenceCount: input.referenceImageUrls.length,
      startImage: supportsStartImage(providerKey, resolvedModel),
      dedicatedReferenceSupport: supportsReferenceImages(providerKey, resolvedModel),
    });
  }


  if (providerKey === "wan" && apiKey) {
    if (isWanTextToVideoModel(resolvedModel)) {
      return await startWanT2V(resolvedModel, input, apiKey);
    }
    return await startWanI2V(resolvedModel, input, apiKey);
  }

  if (providerKey === "flow" && apiKey) {
    return await startVeo(resolvedModel, input, apiKey);
  }

  if (!apiKey && allowMockGeneration()) {
    return {
      providerJobId: `mock_${crypto.randomUUID()}`,
      videoUrl: MOCK_VIDEO_URL,
      thumbnailUrl: MOCK_THUMB,
      aspectRatio: "16:9",
      duration: 5,
      isComplete: true,
    };
  }

  if (!apiKey) {
    throw new Error(`provider API key missing for ${providerKey}`);
  }

  // Fallback for other real providers without specific implementation: queued.
  return {
    providerJobId: `${providerKey}_${crypto.randomUUID()}`,
    videoUrl: null,
    thumbnailUrl: null,
    aspectRatio: "16:9",
    duration: 5,
    isComplete: false,
  };
}

async function pollGeneration(
  providerKey: ProviderKey,
  providerJobId: string,
  ctx?: {
    client: SupabaseClient;
    userId: string;
    revalidateReferences?: (() => Promise<void>) | null;
  },
): Promise<GenerationPollResult> {
  const apiKey = getProviderApiKey(providerKey);

  // Mock providerJobIds always come back complete (mock generations are sync).
  if (providerJobId.startsWith("mock_")) {
    return {
      status: "completed",
      videoUrl: MOCK_VIDEO_URL,
      thumbnailUrl: MOCK_THUMB,
      aspectRatio: "16:9",
      duration: 5,
      progressPercent: 100,
    };
  }

  if (providerKey === "wan" && apiKey) {
    return await pollWanI2V(providerJobId, apiKey);
  }

  if (providerKey === "flow" && apiKey) {
    return await pollVeo(providerJobId, apiKey, ctx);
  }

  // Unknown provider / no key — treat as still processing rather than failing.
  return { status: "processing", videoUrl: null, thumbnailUrl: null, aspectRatio: null, duration: null, progressPercent: 25 };
}

export const aiGateway: AiGateway = {
  resolveRoute,
  sanitizePrompt,
  getProviderApiKey,
  startGeneration,
  pollGeneration,
};
