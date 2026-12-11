import { Fragment, type ChangeEvent, type FormEvent, type SyntheticEvent, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  CalendarDays,
  ChevronsRight,
  Check,
  ChevronLeft,
  ChevronDown,
  Cpu,
  Camera,
  ListChecks,
  Clapperboard,
  Package,
  Heart,
  RectangleVertical,
  Square,
  RectangleHorizontal,
  Combine,
  Crop,
  Database,
  Download,
  FileUp,
  Film,
  GripVertical,
  Hammer,
  History,
  Image as ImageIcon,
  ImagePlus,
  Library,
  Languages,
  LoaderCircle,
  Lock,
  LogOut,
  Mic,
  MicOff,
  Music,
  Music2,
  SlidersHorizontal,
  Paperclip,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Scissors,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  Drama,
  Wand2,
  FileText,
  FolderOpen,
  FolderPlus,
  Contact,
  Eye,
  EyeOff,
  Building2,
  X
} from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'

import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { toast } from 'sonner'

import { ApiError } from '@/core/api/client'
import { useAuth } from '@/core/auth/auth-context'
import { supabase } from '@/integrations/supabase/client'
import { UserImageView } from '@/modules/generator-ui/components/UserImageView'
import { ChooseProductDialog } from '@/modules/generator-ui/components/ChooseProductDialog'
import {
  FRAMES_BUCKET,
  USER_IMAGES_BUCKET,
  resolveImageBucketKey,
  signUserImageRows,
  signUserImageUrl,
} from '@/modules/generator-ui/lib/userImageUrl'
import WelcomeVideoOverlay from '@/modules/generator-ui/components/WelcomeVideoOverlay'
import { SoundtrackWaveform, type SoundtrackWaveformHandle } from '@/modules/generator-ui/components/SoundtrackWaveform'
import { TransitionPreview } from '@/modules/generator-ui/components/TransitionPreview'
import { TransitionPicker } from '@/modules/generator-ui/components/TransitionPicker'
import { SequentialClipPlayer } from '@/modules/generator-ui/components/SequentialClipPlayer'
import { DraggablePreview } from '@/modules/generator-ui/components/DraggablePreview'
import { usePreviewPosition } from '@/modules/generator-ui/hooks/usePreviewPosition'
import { useDocumentLanguage } from '@/modules/generator-ui/hooks/useDocumentLanguage'
import { VideoWithSoundtrack } from '@/modules/generator-ui/components/VideoWithSoundtrack'
import { PlayableVideo } from '@/modules/generator-ui/components/PlayableVideo'
import { LibraryCardPreview } from '@/modules/generator-ui/components/LibraryCardPreview'
import { writeCompactedLibraryValue } from '@/modules/generator-ui/lib/libraryStateCompaction'
import { persistFinalFilmPoster } from '@/modules/generator-ui/lib/finalFilmPoster'
import {
  resolveDraftLibraryPreview,
  type LibraryCardPreviewAsset,
} from '@/modules/generator-ui/lib/libraryCardPreview'
import { LiveJobProgress } from '@/modules/generator-ui/components/LiveJobProgress'
import { getJobProgressPercent, isTerminalStatus } from '@/modules/generator-ui/lib/jobProgress'
import type { CreateJobResult, JobDetail, JobSummary } from '@/modules/job-orchestrator/contract'
import { jobOrchestratorGateway } from '@/modules/job-orchestrator/gateway'
import { videoLibraryGateway } from '@/modules/video-library/gateway'
import type { VideoSummary } from '@/modules/video-library/contract'
import { generatorUiGateway } from '@/modules/generator-ui/gateway'
import { externalApiAdapterGateway, type LocalVideoStatusResult } from '@/modules/external-api-adapter/gateway'
import { mergeVideoUrls, MergeCancelledError, type TransitionId, type TransitionSpec } from '@/modules/generator-ui/lib/mergeVideos'
import { TRANSITION_LABEL, DEFAULT_TRANSITION_DURATION, transitionSpecFor, applyTransitionToAll } from '@/modules/generator-ui/lib/transitions'
import { mergeVideoUrlsWebCodecs, canEncodeWithWebCodecs, WebCodecsUnsupportedError } from '@/modules/generator-ui/lib/mergeVideosWebCodecs'
import { awaitUploadWithLateCleanup, createFinalFilmPipeline } from '@/modules/generator-ui/lib/finalFilmPipeline'
import { selectActiveContactOverlay } from '@/modules/generator-ui/lib/contactOverlaySelection'
import { ensureMp4 } from '@/modules/generator-ui/lib/transcodeToMp4'
import {
  loadContinuity,
  saveContinuity,
  applyContinuityPrompt,
  type ContinuityState,
} from '@/modules/generator-ui/lib/continuity'
import { recordBlobToMp4, canRecordMp4 } from '@/modules/generator-ui/lib/recordToMp4'
import {
  prepareProductStartFrameImage,
  stageProductAdStartFrame,
} from '@/modules/generator-ui/lib/productAdHandoff'
import ClipTrimmerDialog from '@/modules/generator-ui/components/ClipTrimmerDialog'
import { AccountCenterDialog } from '@/modules/generator-ui/components/AccountCenterDialog'
import { CreditBalanceChip } from '@/modules/generator-ui/components/CreditBalanceChip'
import { initialsForName } from '@/modules/generator-ui/lib/initials'
import { ThemeSwitcher } from '@/modules/generator-ui/components/ThemeSwitcher'
import VideoToVideoDialog from '@/modules/generator-ui/components/VideoToVideoDialog'
import { VoiceoverDialog } from '@/modules/generator-ui/components/VoiceoverDialog'
import CalendarInfoDialog from '@/modules/generator-ui/components/CalendarInfoDialog'

import ImageReframeDialog from '@/modules/generator-ui/components/ImageReframeDialog'
import AiImageDialog from '@/modules/generator-ui/components/AiImageDialog'
import MakeFilmWizardDialog, { type FilmAspect, type FilmIdentity, type FilmCreative } from '@/modules/generator-ui/components/MakeFilmWizardDialog'
import {
  storyboardFramesForShot,
  storyboardShotInstruction,
  type ApprovedStoryboardSnapshot,
} from '@/modules/generator-ui/lib/storyboardSheet'
import ProductAdDialog from '@/modules/generator-ui/components/ProductAdDialog'
import { BusinessProfileDialog } from '@/modules/generator-ui/components/BusinessProfileDialog'
import { TranscriptPanel } from '@/modules/generator-ui/components/TranscriptPanel'
import { extractNarration } from '@/modules/generator-ui/lib/narration'
import { buildReferenceImageUrls, explicitCharacterAnchor } from '@/modules/generator-ui/lib/identityAnchors'
import { computeClipDurations, resolveSceneNarration } from '@/modules/generator-ui/lib/makeFilmWizard'
import {
  requireThirtySecondHandoff,
  requireThirtySecondScenePlan,
} from '@/modules/generator-ui/lib/thirtySecondContinuity'
import {
  groupProductPhotos,
  mergeEmptyProductFolders,
  normalizeProductFolderName,
  productFolderNameKey,
  productFolderStorageId,
  productPhotoStoragePath,
  storedProductFolderId,
  type ProductFolderRecord,
  type ProductPhotoGroup,
} from '@/modules/generator-ui/lib/productPhotoGroups'
import {
  PRODUCT_IDENTITY_CATEGORIES,
  activeProjectProductIdentity,
  approvedProductViewUrls,
  filterProductIdentityGroups,
  productIdentityCategory,
  productViewsForScene,
  refreshProductIdentity,
  persistProjectProductIdentity,
  mergeRestoredProductIdentities,
  productDescriptionUpdates,
  applyProductDescriptionUpdates,
  persistProductDescriptionUpdates,
  type ProductIdentityCategoryId,
} from '@/modules/generator-ui/lib/productIdentity'
import { buildSceneEditRequestBody, buildSceneGenerateRequestBody, buildSceneCompositionPrompt } from '@/modules/generator-ui/lib/sceneComposition'
import { appendPreviewQualityCorrection } from '@/modules/generator-ui/lib/previewPromptCorrection'
import {
  GlobalSceneBatchError,
  queueSceneBatch,
  queueSequentialSceneBatch,
  waitForSceneBatch,
  type SceneBatchResult,
} from '@/modules/generator-ui/lib/sceneBatch'
import {
  evaluateShotActionQualityBatch,
  type ShotActionQualityCandidate,
} from '@/modules/generator-ui/lib/shotActionQuality'
import {
  type ModelMeta,
  getAvailableModels,
  toImageToVideoModel,
  toTextToVideoModel,
  getFallbackModel,
  DEFAULT_MODEL_ID,
} from '@/modules/generator-ui/lib/modelRegistry'
import { safeMediaUrl } from '@/modules/generator-ui/lib/safeMediaUrl'
import {
  resolveVisibleProjectImages,
  selectLegacyProjectImagesByOwnerId,
} from '@/modules/generator-ui/lib/projectImageIsolation'
import { syncPreviewSizeCssVars } from '@/modules/generator-ui/lib/previewSize'
import {
  imageAspectCss,
  imageRatioPreset,
  readImageFileDimensions,
  recoverableImageDimensions,
  validImageDimensions,
  type ImageDimensions,
} from '@/modules/generator-ui/lib/imageAspect'
import {
  autoFilmPreviewReducer,
  createAutoFilmPreviewState,
  summarizeAutoFilmBatch,
} from '@/modules/generator-ui/lib/autoFilmPreview'
import CharacterSheetDialog from '@/modules/generator-ui/components/CharacterSheetDialog'
import { PromptOptimizerPopover, type PromptOptimizationRequest } from '@/modules/generator-ui/components/PromptOptimizerPopover'




import { imageUrlToClip } from '@/modules/generator-ui/lib/imageToClip'
import { proxiedVideoUrl, parseStorageRef } from '@/modules/generator-ui/lib/proxiedVideoUrl'
import { purgeMergedFilmStorage } from '@/modules/generator-ui/lib/mergedFilmPurge'
import { getUpcomingMajorOccasion } from '@/modules/generator-ui/lib/majorOccasions'
import { resolveMusicTimelineEnd } from '@/modules/generator-ui/lib/musicTimeline'
import { finalFilmAutoName, filterLibraryItems } from '@/modules/generator-ui/lib/libraryNaming'
import { spliceRegeneratedCard } from '@/modules/generator-ui/lib/regenerationOrder'
import {
  copyCoverBetweenScopes,
  copyCoverDurationBetweenScopes,
  moveCoverBetweenScopes,
  moveCoverDurationBetweenScopes,
} from '@/modules/generator-ui/lib/coverScope'
import { shiftAudioTimelineAfterCover } from '@/modules/generator-ui/lib/filmTimeline'

/**
 * Generates a unique random id. Uses WebCrypto (randomUUID / getRandomValues) when
 * available for cryptographic strength. Falls back to a timestamp-based id on runtimes
 * without WebCrypto — that path is NOT cryptographically secure but still avoids
 * Math.random() and is sufficient for non-security-critical draft identifiers.
 */
// Supabase's FunctionsHttpError surfaces only "Edge Function returned a
// non-2xx status code" in `.message`; the real, actionable error lives in the
// response body (`{ error: string }`). Read it so the user sees the actual
// reason (e.g. "Business information is required…") instead of a generic code.
async function extractFunctionError(fnErr: unknown, fallback: string): Promise<string> {
  try {
    const ctx = (fnErr as { context?: { json?: () => Promise<unknown>; text?: () => Promise<string> } })?.context
    if (ctx && typeof ctx.json === 'function') {
      const body = (await ctx.json()) as { error?: string } | null
      if (body?.error) return String(body.error)
    }
    if (ctx && typeof ctx.text === 'function') {
      const txt = await ctx.text()
      try {
        const parsed = JSON.parse(txt) as { error?: string }
        if (parsed?.error) return String(parsed.error)
      } catch { /* not JSON */ }
      if (txt) return txt
    }
  } catch { /* ignore */ }
  if (fnErr instanceof Error && fnErr.message) return fnErr.message
  return fallback
}

function secureRandomId(): string {
  const c = globalThis.crypto as unknown as { randomUUID?: () => string; getRandomValues?: (a: Uint8Array) => Uint8Array } | undefined
  if (c?.randomUUID) return c.randomUUID()
  if (c?.getRandomValues) {
    const bytes = new Uint8Array(16)
    c.getRandomValues(bytes)
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  }
  // Non-crypto fallback for runtimes without WebCrypto (still avoids Math.random).
  const hiRes = typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : 0
  return `${Date.now().toString(36)}-${Math.floor(hiRes * 1000).toString(36)}`
}

type VideoJobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
type UploadTarget = 'Start' | 'End'
type UploadedFile = {
  id: number
  name: string
  size: number
  target: UploadTarget
  type: string
  status: 'uploading' | 'ready' | 'failed'
  url: string | null
  error: string | null
  // Where this frame came from. 'product' marks one this page staged itself
  // from the selected product, which it may therefore restage or replace.
  // Anything the user put there is left alone. Absent means user-supplied.
  source?: 'product'
}

export type UserImageItem = {
  id: string
  /** Owner; differs from the viewer for shared (read-only) items. */
  user_id?: string
  storage_path: string
  created_at: string
  still_duration_seconds: number
  width?: number | null
  height?: number | null
  category?: string | null
  title?: string | null
  /** Free-text description the user writes so the AI understands this product image. */
  description?: string | null
  /** Durable per-project group id; mirrors job draft_group_id. */
  draft_group_id?: string | null
}

type ProductFolderTarget = {
  groupId: string
  name: string
  storageFolderId: string | null
}

const USER_IMAGE_ROW_SELECT = 'id, user_id, storage_path, created_at, still_duration_seconds, width, height, category, title, description, draft_group_id'

type UnifiedClip =
  | { kind: 'video'; id: string; createdAt: string; job: JobDetail }
  | { kind: 'image'; id: string; createdAt: string; image: UserImageItem }

type UserAudioItem = {
  id: string
  /** Owner; differs from the viewer for shared (read-only) items. */
  user_id?: string
  storage_path: string
  kind: 'music' | 'voiceover'
  name: string | null
  duration_seconds: number | null
  created_at: string
  /** Signed URL for playback/download (private bucket). */
  url?: string | null
}


// Error name marking a continuity seed-frame capture failure. The strict 30s+
// chain treats it as fatal; shorter multi-scene callers may continue unseeded.
const SEED_FRAME_ERROR = 'SeedFrameCaptureError'
const MERGED_BUCKET = 'merged-videos'
const USER_AUDIO_BUCKET = 'user-audio'

function mergeUserImageRows<T extends { id: string; created_at: string }>(current: T[], incoming: T[]): T[] {
  const byId = new Map<string, T>()
  for (const row of current) byId.set(row.id, row)
  for (const row of incoming) byId.set(row.id, { ...(byId.get(row.id) ?? row), ...row })
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )
}

/**
 * The `wan-frames` bucket is PRIVATE, so a public URL returns 400 in an <img>.
 * Resolve a year-long signed URL for display; fall back to the raw value.
 */
async function signFramesUrl(storagePath: string | null | undefined): Promise<string> {
  const raw = storagePath ?? ''
  if (/^blob:|^data:/.test(raw)) return raw
  if (/\/object\/sign\//.test(raw)) return raw
  const marker = `/${FRAMES_BUCKET}/`
  const idx = raw.indexOf(marker)
  let key: string | null = null
  if (idx >= 0) key = raw.slice(idx + marker.length)
  else if (!/^https?:|^blob:|^data:/.test(raw)) key = raw
  if (!key) return raw
  try {
    const { data, error } = await supabase.storage
      .from(FRAMES_BUCKET)
      .createSignedUrl(key, 60 * 60 * 24 * 365)
    if (!error && data?.signedUrl) return data.signedUrl
  } catch {
    /* fall through */
  }
  return raw
}

/**
 * The `merged-videos` bucket is PRIVATE, so the public URL persisted for a
 * project's music / voiceover returns 400 and never loads. Resolve a long-lived
 * signed URL so the saved soundtrack actually plays after a Final film is
 * reopened as a Draft. Falls back to the raw value when it can't be signed.
 */
async function signMergedAudioUrl(storagePath: string | null | undefined): Promise<string> {
  const raw = storagePath ?? ''
  if (/^blob:|^data:/.test(raw)) return raw
  if (/\/object\/sign\//.test(raw)) return raw
  const marker = `/${MERGED_BUCKET}/`
  const idx = raw.indexOf(marker)
  let key: string | null = null
  if (idx >= 0) key = raw.slice(idx + marker.length)
  else if (!/^https?:|^blob:|^data:/.test(raw)) key = raw
  if (!key) return raw
  try {
    const { data, error } = await supabase.storage
      .from(MERGED_BUCKET)
      .createSignedUrl(key, 60 * 60 * 24 * 365)
    if (!error && data?.signedUrl) return data.signedUrl
  } catch {
    /* fall through */
  }
  return raw
}

/**
 * Verify an audio URL actually loads. Used as the fallback guard so that a
 * dead/missing soundtrack never leaves an empty chip + waveform strip behind.
 */
function audioUrlLoads(url: string, timeoutMs = 12_000): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false
    const done = (ok: boolean) => {
      if (settled) return
      settled = true
      resolve(ok)
    }
    try {
      const a = new Audio()
      a.preload = 'metadata'
      a.addEventListener('loadedmetadata', () => done(Number.isFinite(a.duration)))
      a.addEventListener('canplaythrough', () => done(true))
      a.addEventListener('error', () => done(false))
      a.src = url
      setTimeout(() => done(false), timeoutMs)
    } catch {
      done(false)
    }
  })
}

// ModelMeta and model utilities are imported from modelRegistry.



type LocalPlannerModelChoice = {
  id: string
  label: string
  description: string
}

const LOCAL_PLANNER_MODEL_CHOICES: LocalPlannerModelChoice[] = [
  {
    id: 'gpt-oss:20b',
    label: 'gpt-oss:20b',
    description: 'Fast general-purpose local planner.',
  },
  {
    id: 'qwen3.5:27b',
    label: 'qwen3.5:27b',
    description: 'Stronger instruction following for video prompts.',
  },
  {
    id: 'qwen3:14b',
    label: 'qwen3:14b',
    description: 'Lighter local planner for quick rewrites.',
  },
  {
    id: 'qwen3.6:32b',
    label: 'qwen3.6:32b',
    description: 'Best larger local option for prompt quality.',
  },
  {
    id: 'gemma4:27b',
    label: 'gemma4:27b',
    description: 'Alternative high-quality local planner.',
  },
]


// Mirrors backend pricing in supabase/functions/_shared/modules/external-api-adapter/service.ts.
// 1 USD = 100 credits. Keep in sync with COST_MAP_USD.
function estimateGenerationCost(
  model: ModelMeta,
  totalDurationSec: number,
  opts?: { hasLastFrame?: boolean; hasReferenceImages?: boolean },
): {
  usd: number
  credits: number
  clips: number
  perClipSec: number
  perClipUsd: number
} {
  const clips = totalDurationSec === 135 ? 9 : totalDurationSec === 45 ? 3 : totalDurationSec === 30 ? 2 : 1
  const perClipSec = clips > 1 ? 15 : totalDurationSec
  // Mirror backend computeUsd exactly: a single Veo call is capped at 8s; any
  // clip >8s is delivered via the extension chain and billed as a fixed 16s
  // (8s base + 8s extension), and Veo Fast >8s is forced up to Veo 3.1 ($0.40/s).
  const billedSec = perClipSec > 8 ? 16 : Math.min(8, perClipSec)
  // A last-frame or reference (Character Sheet) image forces Veo Fast up to
  // Veo 3.1 on the backend ($0.40/s), because Fast supports neither two-frame
  // interpolation nor reference-guided generation. Reflect that here so the
  // quoted price matches what the server actually charges.
  const forcesVeo31 = Boolean(opts?.hasLastFrame || opts?.hasReferenceImages)
  let perClipUsd = 0
  if (model.model === 'flow-video-1') {
    const veoRate = (perClipSec > 8 || forcesVeo31) ? 0.40 : 0.10
    perClipUsd = veoRate * billedSec
  }

  else if (model.model === 'flow-video-1-pro') perClipUsd = 0.40 * billedSec
  else if (model.providerKey === 'local') perClipUsd = 0
  else perClipUsd = 0.15 // wan (fixed per clip)
  const usd = perClipUsd * clips
  const credits = Math.round(usd * 100)
  return { usd, credits, clips, perClipSec, perClipUsd }
}




function ImageDurationInput({
  id,
  value,
  onCommit,
}: {
  id: string
  value: number
  onCommit: (seconds: number) => void
}) {
  const [text, setText] = useState<string>(String(value))
  useEffect(() => { setText(String(value)) }, [value])
  const commit = () => {
    const n = parseInt(text, 10)
    if (!Number.isFinite(n)) { setText(String(value)); return }
    const clamped = Math.max(1, Math.min(15, n))
    setText(String(clamped))
    if (clamped !== value) onCommit(clamped)
  }
  return (
    <input
      id={id}
      type="number"
      min={1}
      max={15}
      step={1}
      inputMode="numeric"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur() }
      }}
      onClick={(e) => e.stopPropagation()}
      aria-label="Image duration in seconds"
      className="w-10 bg-transparent text-center text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
    />
  )
}


const COMPLETED_WITHOUT_VIDEO_TIMEOUT_MS = 60_000

function completedWithoutVideoTimedOut(job: JobDetail) {
  if (job.status !== 'completed' || job.video?.storage_path) return false
  const createdAt = Date.parse(job.created_at)
  return Number.isFinite(createdAt) && Date.now() - createdAt > COMPLETED_WITHOUT_VIDEO_TIMEOUT_MS
}

function failCompletedWithoutVideo(job: JobDetail): JobDetail {
  if (!completedWithoutVideoTimedOut(job)) return job
  return {
    ...job,
    status: 'failed',
    status_message: 'Render finished without a playable video. Please try again.',
  }
}

// A job needs more polling when it isn't terminal, OR when it reports
// "completed" but hasn't yet delivered its video asset. The latter happens with
// synchronous local models (Wan 2.1 / LTX): createJob returns "completed" but
// the seeded card has video: null, so we must fetch the full detail to get the
// rendered clip URL.
function isJobAwaitingResolution(job: JobDetail) {
  if (!isTerminalStatus(job.status)) return true
  return job.status === 'completed' && !job.video?.storage_path && !completedWithoutVideoTimedOut(job)
}

function normalizeStatus(status: string): VideoJobStatus {
  if (status === 'completed' || status === 'failed' || status === 'cancelled' || status === 'processing') {
    return status
  }

  return 'pending'
}

function formatStatusLabel(status: string) {
  switch (normalizeStatus(status)) {
    case 'completed':
      return 'Ready'
    case 'processing':
      return 'Rendering'
    case 'failed':
      return 'Failed'
    case 'cancelled':
      return 'Cancelled'
    default:
      return 'Queued'
  }
}

function getStatusDotClassName(status: string) {
  const normalizedStatus = normalizeStatus(status)

  if (normalizedStatus === 'completed') {
    return 'bg-action-emerald'
  }

  if (normalizedStatus === 'failed' || normalizedStatus === 'cancelled') {
    return 'bg-action-rose'
  }

  return 'bg-amber-300'
}

function formatCreatedAt(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Just now'
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(date)
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function buildPromptWithUploadedFiles(prompt: string, files: UploadedFile[]) {
  if (files.length === 0) {
    return prompt
  }

  const fileContext = files
    .map((file) => `- ${file.target}: ${file.name} (${formatFileSize(file.size)})`)
    .join('\n')

  return [prompt || 'Generate from uploaded context', `Attached files:\n${fileContext}`].filter(Boolean).join('\n\n')
}

function mergeJob(currentJobs: JobDetail[], nextJob: JobDetail) {
  const remainingJobs = currentJobs.filter((job) => job.id !== nextJob.id)
  return [nextJob, ...remainingJobs].sort(
    (left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
  )
}

function isMissingJobError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404 && error.code === 'NOT_FOUND'
}

function isExpectedBillingError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 402 || error.code === 'INSUFFICIENT_CREDITS')
}

function isExpectedLocalRouterError(error: unknown): boolean {
  return error instanceof ApiError && (
    error.code === 'LOCAL_ENDPOINT_NOT_FOUND' ||
    error.code === 'LOCAL_UNREACHABLE' ||
    error.code === 'LOCAL_NOT_CONFIGURED'
  )
}

function generationStartErrorMessage(error: unknown, fallback: string): string {
  if (isExpectedBillingError(error)) {
    return 'Not enough credits for this generation. Add credits or choose a lower-cost model/duration.'
  }
  if (error instanceof ApiError && error.code === 'TIMEOUT') {
    return 'Still queuing. Pending was refreshed automatically; if no card appears, try again.'
  }
  if (error instanceof ApiError && (error.code === 'JOB_START_BUSY' || error.status === 503)) {
    return 'The service is busy finishing your previous request. Please try again in a moment.'
  }
  if (error instanceof ApiError) return `${error.code}: ${error.message}`
  if (error instanceof Error && error.message) {
    if (/failed to fetch|networkerror|load failed|timed out|timeout/i.test(error.message)) {
      return 'Connection dropped while queuing. Pending was refreshed automatically; if no card appears, try again.'
    }
    return error.message
  }
  return fallback
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: number | undefined
  const timeout = new Promise<T>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error(`${label} timed out`)), ms)
  })
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) window.clearTimeout(timer)
  })
}

async function fetchWithTimeout(url: string, ms: number, label: string): Promise<Response> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), ms)
  try {
    return await fetch(url, { signal: controller.signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(`${label} timed out`)
    }
    throw error
  } finally {
    window.clearTimeout(timer)
  }
}

function readStoredIdSet(key: string | null): Set<string> {
  if (!key || typeof window === 'undefined') return new Set()
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) ?? '[]')
    return new Set(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [])
  } catch {
    return new Set()
  }
}

function readStoredRecord<T>(key: string | null): Record<string, T> {
  if (!key || typeof window === 'undefined') return {}
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) ?? '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, T> : {}
  } catch {
    return {}
  }
}

// Card drag-order map: `manual-card-order:${userId}` holds a JSON
// scope->order map. Entries are validated to be string arrays; corrupt or
// malformed entries are dropped so one bad scope can't break the rest.
function readManualOrderMap(storeKey: string | null): Record<string, string[]> {
  const raw = readStoredRecord<unknown>(storeKey)
  const map: Record<string, string[]> = {}
  for (const [scope, order] of Object.entries(raw)) {
    if (Array.isArray(order) && order.every((id) => typeof id === 'string')) map[scope] = order
  }
  return map
}

async function hydrateJobs(summaries: JobSummary[]) {
  const hydratedJobs = await Promise.all(
    summaries.map(async (summary) => {
      try {
        return await jobOrchestratorGateway.getJob(summary.id)
      } catch {
        return {
          ...summary,
          video: null
        } satisfies JobDetail
      }
    })
  )

  return hydratedJobs.sort(
    (left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
  )
}

function buildSeededJob(
  prompt: string,
  result: CreateJobResult,
  frames?: { firstFrameUrl?: string; lastFrameUrl?: string }
): JobDetail {
  return {
    id: result.jobId,
    status: result.status,
    input_prompt: prompt,
    provider_key: result.providerKey,
    model_key: result.resolvedModel,
    first_frame_url: frames?.firstFrameUrl ?? null,
    last_frame_url: frames?.lastFrameUrl ?? null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    video: null,
    requestId: result.requestId,
    status_message: result.status === 'pending' ? 'Queued — waiting for provider' : undefined,
  }
}

// Plays a project audio track from the private merged-videos bucket. The stored
// URL is a (non-working) public URL, so we resolve a short-lived signed URL on
// mount before feeding it to the <audio> element and the download button.
function ProjectAudioTrackRow({
  id,
  track,
  accent,
  Icon,
  label,
  signUrl,
  onDownload,
  downloading,
}: {
  id: string
  track: { url: string; name: string }
  accent: 'sky' | 'amber'
  Icon: typeof Music2
  label: string
  signUrl: (input: string) => Promise<string | null>
  onDownload: (id: string, url: string, name: string) => void
  downloading: boolean
}) {
  const [signed, setSigned] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    setSigned(null)
    setFailed(false)
    void signUrl(track.url).then((u) => {
      if (!active) return
      if (u) setSigned(u)
      else setFailed(true)
    })
    return () => {
      active = false
    }
  }, [track.url, signUrl])

  const accentText = accent === 'sky' ? 'text-accent-cool' : 'text-accent-warm'

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${accentText}`}>
          <Icon className="h-3 w-3" aria-hidden="true" /> {label}
        </span>
        <button
          type="button"
          disabled={downloading || !signed}
          onClick={(event) => {
            event.stopPropagation()
            if (signed) onDownload(id, signed, track.name)
          }}
          aria-label={`Download ${label.toLowerCase()}`}
          title={`Download ${label.toLowerCase()}`}
          className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-action-emerald/40 hover:bg-action-emerald/10 hover:text-action-emerald disabled:opacity-60"
        >
          {downloading ? (
            <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-3 w-3" aria-hidden="true" />
          )}
        </button>
      </div>
      <p className="truncate text-[11px] text-muted-foreground">{track.name}</p>
      {signed ? (
        <audio controls preload="metadata" src={signed} className="h-8 w-full" />
      ) : failed ? (
        <p className="text-[11px] text-action-rose">Unable to load audio.</p>
      ) : (
        <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" /> Preparing…
        </p>
      )}
    </div>
  )
}



export default function DashboardPage() {
  const { session, profile, signOut, loading: authLoading } = useAuth()
  const userId = session?.user?.id ?? null
  const [promptText, setPromptText] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null)
  const [promptViewer, setPromptViewer] = useState<string | null>(null)
  const [editPromptJob, setEditPromptJob] = useState<JobDetail | null>(null)
  const [editPromptText, setEditPromptText] = useState('')
  const [startContext] = useState('Start')
  const [endGoal] = useState('End')
  const [generatedVideos, setGeneratedVideos] = useState<JobDetail[]>([])
  // Tracks which card's download is currently being prepared (fetched +
  // transcoded to standard MP4) so we can show a spinner on that button.
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  // 0-100 percent while a card's MP4 is being prepared/transcoded; null when
  // we don't yet have a measurable stage (e.g. signing / fetching).
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null)

  // --- Copyright shield: AI review of the final video + music/voiceover ---
  type CopyrightSection = { status: string; reason?: string; risks?: string[] }
  type CopyrightResult = {
    verdict: string
    summary?: string
    video?: CopyrightSection
    music?: CopyrightSection
  }
  const [copyrightJob, setCopyrightJob] = useState<JobDetail | null>(null)
  const [copyrightLoading, setCopyrightLoading] = useState(false)
  const [copyrightResult, setCopyrightResult] = useState<CopyrightResult | null>(null)
  const [copyrightError, setCopyrightError] = useState<string | null>(null)
  // Persisted per-final-film verdicts so the Library shield icon can reflect
  // approved (green) / rejected (red) / caution (amber) across reloads.
  const [copyrightReviews, setCopyrightReviews] = useState<Record<string, CopyrightResult>>({})
  // Jobs currently being checked (manual or auto) — drives the spinner and
  // guarantees the automatic post-finalize check runs exactly once per film.
  const [copyrightChecking, setCopyrightChecking] = useState<Set<string>>(new Set())
  const copyrightAutoRunRef = useRef<Set<string>>(new Set())
  // --- Copyright dialog translation ---
  // Selected target language for the Copyright dialog ('' = original English).
  const [copyrightLang, setCopyrightLang] = useState('')
  // Cache of translated results keyed by language code.
  const [copyrightTranslations, setCopyrightTranslations] = useState<Record<string, CopyrightResult>>({})
  const [copyrightTranslating, setCopyrightTranslating] = useState(false)
  useDocumentLanguage(copyrightLang || 'en', Boolean(copyrightJob))

  const COPYRIGHT_LANGS: Array<{ value: string; label: string; rtl?: boolean }> = [
    { value: '', label: 'Original' },
    { value: 'en', label: 'English' },
    // Per Radin (2026-07-28): Persian translation for the Copyright dialog.
    // translate-text already supports `fa`; rtl flips the dialog body.
    { value: 'fa', label: 'فارسی', rtl: true },
  ]

  // Translate every human-readable string in a CopyrightResult in one batched
  // request, preserving field/bullet order via a unique separator.
  const translateCopyrightResult = useCallback(async (lang: string) => {
    if (!lang) return
    if (copyrightTranslations[lang] || !copyrightResult) return
    const SEP = '\n<<<§§§>>>\n'
    const src = copyrightResult
    const parts: string[] = []
    const pushSection = (s?: CopyrightSection) => {
      parts.push(s?.reason ?? '')
      for (const r of s?.risks ?? []) parts.push(r)
    }
    parts.push(src.summary ?? '')
    const videoRiskCount = src.video?.risks?.length ?? 0
    const musicRiskCount = src.music?.risks?.length ?? 0
    pushSection(src.video)
    pushSection(src.music)

    setCopyrightTranslating(true)
    try {
      const { data, error } = await supabase.functions.invoke('translate-text', {
        body: { text: parts.join(SEP), targetLang: lang },
      })
      if (error) throw new Error(error.message || 'Translation failed.')
      const translated = (data as { translation?: string } | null)?.translation ?? ''
      const out = translated.split(SEP)
      let i = 0
      const summary = out[i++] ?? src.summary
      const videoReason = out[i++] ?? src.video?.reason
      const videoRisks: string[] = []
      for (let k = 0; k < videoRiskCount; k++) videoRisks.push(out[i++] ?? src.video!.risks![k])
      const musicReason = out[i++] ?? src.music?.reason
      const musicRisks: string[] = []
      for (let k = 0; k < musicRiskCount; k++) musicRisks.push(out[i++] ?? src.music!.risks![k])
      const result: CopyrightResult = {
        verdict: src.verdict,
        summary,
        video: src.video ? { ...src.video, reason: videoReason, risks: videoRisks } : undefined,
        music: src.music ? { ...src.music, reason: musicReason, risks: musicRisks } : undefined,
      }
      setCopyrightTranslations((prev) => ({ ...prev, [lang]: result }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Translation failed.')
      setCopyrightLang('')
    } finally {
      setCopyrightTranslating(false)
    }
  }, [copyrightResult, copyrightTranslations])

  // Download a film as a standard, broadly-compatible MP4. Final Film output
  // is WebM (MediaRecorder), which fails in QuickTime / WMP / mobile galleries.
  // We fetch the stored file and run it through ensureMp4 (ffmpeg.wasm) so the
  // user always gets a .mp4. On any transcode failure (e.g. file too large to
  // process in-browser) we fall back to downloading the original file as-is.
  const downloadAsMp4 = async (cardId: string, url: string, namePrefix: string) => {
    if (downloadingId) return
    setDownloadingId(cardId)
    setDownloadProgress(null)
    const triggerDownload = (blob: Blob, filename: string) => {
      const blobUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(blobUrl)
    }
    // ffmpeg.wasm transcode is heavy and routinely OOMs / fails to load on
    // mobile browsers. When that happens we used to hand back a WebM file
    // renamed .mp4, which iOS / the mobile gallery cannot play. So on mobile
    // we skip the in-browser transcode entirely and download the original
    // file with its TRUE extension based on the real blob MIME type.
    const isMobile =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
    const extFromType = (type: string, fallbackUrl: string): string => {
      const t = (type || '').toLowerCase()
      if (t.includes('mp4')) return 'mp4'
      if (t.includes('webm')) return 'webm'
      if (t.includes('quicktime') || t.includes('mov')) return 'mov'
      const lower = fallbackUrl.toLowerCase().split('?')[0]
      if (lower.endsWith('.mp4')) return 'mp4'
      if (lower.endsWith('.webm')) return 'webm'
      if (lower.endsWith('.mov')) return 'mov'
      return 'mp4'
    }
    try {
      // Resolve a fetchable URL. proxiedVideoUrl re-signs our private buckets,
      // but it can only parse absolute URLs — for a raw storage path (no
      // scheme) we sign it via signStorageUrl so the fetch never silently
      // fails on a relative path.
      let fetchUrl: string
      if (/^https?:\/\//i.test(url) || url.startsWith('blob:') || url.startsWith('data:')) {
        fetchUrl = await proxiedVideoUrl(url)
      } else {
        fetchUrl = (await signStorageUrl(url)) ?? url
      }
      const response = await fetch(fetchUrl)
      if (!response.ok) throw new Error('Download failed')
      const blob = await response.blob()
      const sourceIsMp4 =
        (blob.type || '').toLowerCase().includes('mp4') ||
        url.toLowerCase().split('?')[0].endsWith('.mp4')

      // On mobile, or when the source is already a standard MP4, skip the
      // in-browser transcode and serve the file directly with its real
      // extension so it always opens in the gallery / player.
      if (isMobile || sourceIsMp4) {
        triggerDownload(blob, `${namePrefix}-${cardId.slice(0, 8)}.${extFromType(blob.type, url)}`)
        return
      }

      // Primary path: re-record the WebM into MP4 with MediaRecorder. This is
      // fast, shows real-time progress, and never depends on ffmpeg.wasm (whose
      // load/encode can hang and strand the button at 10%). Only Chromium-based
      // browsers support MP4 recording; others fall through to ffmpeg.wasm.
      setDownloadProgress(10)
      if (canRecordMp4()) {
        try {
          const mp4Blob = await recordBlobToMp4(blob, ({ ratio }) => {
            setDownloadProgress(Math.round(10 + ratio * 85))
          })
          if (mp4Blob && mp4Blob.size > 0) {
            setDownloadProgress(100)
            triggerDownload(mp4Blob, `${namePrefix}-${cardId.slice(0, 8)}.mp4`)
            return
          }
        } catch (recErr) {
          console.warn('[download] MediaRecorder MP4 path failed, trying ffmpeg:', recErr)
        }
      }

      try {
        // Fallback: ffmpeg.wasm. loading band 10-20%, encode 20-95%.
        const mp4 = await ensureMp4(blob, blob.type, ({ stage, ratio }) => {
          if (stage === 'loading') setDownloadProgress(Math.round(10 + ratio * 10))
          else if (stage === 'encode') setDownloadProgress(Math.round(20 + ratio * 75))
          else if (stage === 'readout') setDownloadProgress(100)
        })
        triggerDownload(mp4.blob, `${namePrefix}-${cardId.slice(0, 8)}.${mp4.extension}`)
        if (mp4.extension !== 'mp4') {
          // The in-browser converter was unavailable — be honest that we
          // handed back the original (WebM) format rather than an MP4.
          toast.error('Downloaded in original format (WebM) — the in-browser MP4 converter was unavailable.')
        }
      } catch (transErr) {
        // Transcode failed (too large / OOM) — hand over the original file
        // with its TRUE extension (never mislabel WebM as .mp4) so the user
        // is never left without a download.
        console.warn('[download] MP4 transcode failed, serving original:', transErr)
        triggerDownload(blob, `${namePrefix}-${cardId.slice(0, 8)}.${extFromType(blob.type, url)}`)
        toast.error('MP4 conversion failed — downloaded the original file instead.')
      }
    } catch (err) {
      console.error('Film download failed', err)
      toast.error('Download failed. Please try again.')
      window.open(url, '_blank')
    } finally {
      setDownloadingId(null)
      setDownloadProgress(null)
    }
  }
  // Fast, direct download: hands the browser a signed URL with a download
  // Content-Disposition so it streams the file natively — no in-browser fetch
  // into memory and no ffmpeg transcode. Falls back gracefully on failure.
  const downloadDirect = async (cardId: string, url: string, namePrefix: string) => {
    if (downloadingId) return
    setDownloadingId(cardId)
    try {
      const lower = url.toLowerCase().split('?')[0]
      const ext = lower.endsWith('.mp4') ? 'mp4'
        : lower.endsWith('.webm') ? 'webm'
        : lower.endsWith('.mov') ? 'mov'
        : 'mp4'
      const filename = `${namePrefix}-${cardId.slice(0, 8)}.${ext}`

      // For our own private merged-videos / user-videos objects, mint a signed
      // URL with the `download` option so the server sets Content-Disposition.
      let href: string | null = null
      try {
        // Handles BOTH the legacy full-URL form and the bucket-relative
        // "merged-videos/<path>" form persisted since #202. Without the
        // bucket-relative branch this fell through to the proxied URL, which
        // is cross-origin, so `a.download` was ignored and the file opened in
        // a tab instead of downloading with its real name.
        const ref = parseStorageRef(url)
        if (ref && (ref.bucket === MERGED_BUCKET || ref.bucket === 'user-videos')) {
          const { data, error } = await supabase.storage
            .from(ref.bucket)
            .createSignedUrl(ref.path, 60 * 60, { download: filename })
          if (!error && data?.signedUrl) href = data.signedUrl
        }
      } catch { /* fall through to proxied URL */ }

      if (!href) href = await proxiedVideoUrl(url)

      const a = document.createElement('a')
      a.href = href
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } catch (err) {
      console.error('Direct download failed', err)
      window.open(url, '_blank')
    } finally {
      setDownloadingId(null)
    }
  }

  // Resolve a fetchable, signed Supabase-storage URL from either a raw storage
  // path or a (possibly public) storage URL so the edge function can fetch
  // private merged-videos / user objects.
  const signStorageUrl = useCallback(async (input: string): Promise<string | null> => {
    if (!input) return null
    try {
      // `parseStorageRef` understands the bucket-relative
      // "merged-videos/<path>" form persisted since #202 as well as the legacy
      // full storage URL. Without it, a bucket-relative value was signed as
      // MERGED_BUCKET + the *prefixed* path, producing a double
      // "merged-videos/merged-videos/..." key that never resolves.
      const ref = parseStorageRef(input)
      let bucket = MERGED_BUCKET
      let path = input
      if (ref) {
        bucket = ref.bucket
        path = ref.path
      } else if (/^https?:\/\//i.test(input)) {
        return input // unknown URL shape; let the function try as-is
      }
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 30)
      if (!error && data?.signedUrl) return data.signedUrl
      return null
    } catch {
      return null
    }
  }, [])

  // Run a real AI copyright review of the final video + its music/voiceover.
  // `silent` runs the check in the background (no dialog) — used for the
  // one-time automatic review fired right after a Final Film is produced.
  const runCopyrightCheck = async (video: JobDetail, opts?: { silent?: boolean }) => {
    const storagePath = video.video?.storage_path
    if (!storagePath) return
    const silent = opts?.silent === true
    if (!silent) {
      setCopyrightJob(video)
      setCopyrightResult(null)
      setCopyrightLang('')
      setCopyrightTranslations({})
      setCopyrightError(null)
      setCopyrightLoading(true)
    }
    setCopyrightChecking((prev) => new Set(prev).add(video.id))
    try {
      const audio = projectAudio[video.id]
      const [videoUrl, musicUrl, voiceoverUrl] = await Promise.all([
        signStorageUrl(storagePath),
        audio?.music?.url ? signStorageUrl(audio.music.url) : Promise.resolve(null),
        audio?.voiceover?.url ? signStorageUrl(audio.voiceover.url) : Promise.resolve(null),
      ])
      if (!videoUrl) throw new Error('Could not prepare the video for analysis.')

      const { data, error } = await supabase.functions.invoke('copyright-check', {
        body: {
          videoUrl,
          musicUrl: musicUrl ?? undefined,
          voiceoverUrl: voiceoverUrl ?? undefined,
          jobId: video.id,
        },
      })
      if (error) {
        const status = (error as { context?: { status?: number } })?.context?.status
        if (status === 429) throw new Error('Rate limit reached. Please try again in a moment.')
        if (status === 402) throw new Error('AI credits exhausted. Add credits to continue.')
        throw new Error(error.message || 'Copyright analysis failed.')
      }
      const result = (data as { result?: CopyrightResult } | null)?.result
      if (!result) throw new Error('No analysis result returned.')
      setCopyrightReviews((prev) => ({ ...prev, [video.id]: result }))
      if (!silent) setCopyrightResult(result)
    } catch (err) {
      if (!silent) setCopyrightError(err instanceof Error ? err.message : 'Copyright analysis failed.')
      else console.warn('[copyright] auto-check failed', err)
    } finally {
      if (!silent) setCopyrightLoading(false)
      setCopyrightChecking((prev) => {
        const next = new Set(prev)
        next.delete(video.id)
        return next
      })
    }
  }





  const downloadImageFile = async (imageId: string, url: string) => {
    if (downloadingId) return
    setDownloadingId(imageId)
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error('Download failed')
      const blob = await response.blob()
      const t = (blob.type || '').toLowerCase()
      const ext = t.includes('png') ? 'png'
        : t.includes('webp') ? 'webp'
        : t.includes('jpeg') || t.includes('jpg') ? 'jpg'
        : (url.toLowerCase().split('?')[0].split('.').pop() || 'png')
      const blobUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = `image-${imageId.slice(0, 8)}.${ext}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(blobUrl)
    } catch (err) {
      console.error('Image download failed', err)
      window.open(url, '_blank')
    } finally {
      setDownloadingId(null)
    }
  }
  // Persist an audio item (uploaded music or generated voiceover) to the
  // private user-audio bucket and track it in generator_user_audio so it shows
  // up in Storage › Audio with download/delete support.
  const persistUserAudio = async (
    blob: Blob,
    kind: 'music' | 'voiceover',
    name: string,
    durationSeconds?: number | null,
  ) => {
    if (!userId) return
    try {
      const type = (blob.type || '').toLowerCase()
      const ext = type.includes('mpeg') || type.includes('mp3') ? 'mp3'
        : type.includes('wav') ? 'wav'
        : type.includes('ogg') ? 'ogg'
        : type.includes('webm') ? 'webm'
        : type.includes('aac') ? 'aac'
        : type.includes('m4a') || type.includes('mp4') ? 'm4a'
        : 'audio'
      const path = `${userId}/${crypto.randomUUID()}.${ext}`
      const { error: upErr } = await supabase.storage
        .from(USER_AUDIO_BUCKET)
        .upload(path, blob, { contentType: blob.type || 'audio/mpeg', upsert: false })
      if (upErr) throw upErr
      await supabase.from('generator_user_audio').insert({
        user_id: userId,
        storage_path: path,
        kind,
        name,
        duration_seconds: durationSeconds && Number.isFinite(durationSeconds) ? durationSeconds : null,
        size_bytes: blob.size,
        mime_type: blob.type || null,
      })
    } catch (err) {
      console.error('Failed to save audio to storage', err)
    }
  }
  const downloadAudioFile = async (audioId: string, url: string | null | undefined, name: string | null) => {
    if (downloadingId || !url) return
    setDownloadingId(audioId)
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error('Download failed')
      const blob = await response.blob()
      const t = (blob.type || '').toLowerCase()
      const ext = t.includes('mpeg') || t.includes('mp3') ? 'mp3'
        : t.includes('wav') ? 'wav'
        : t.includes('ogg') ? 'ogg'
        : t.includes('webm') ? 'webm'
        : t.includes('aac') ? 'aac'
        : t.includes('m4a') || t.includes('mp4') ? 'm4a'
        : (url.toLowerCase().split('?')[0].split('.').pop() || 'mp3')
      const blobUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const base = (name || `audio-${audioId.slice(0, 8)}`).replace(/\.[^.]+$/, '')
      a.href = blobUrl
      a.download = `${base}.${ext}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(blobUrl)
    } catch (err) {
      console.error('Audio download failed', err)
      window.open(url, '_blank')
    } finally {
      setDownloadingId(null)
    }
  }
  const handleDeleteUserAudio = async (item: UserAudioItem) => {
    if (!userId || refuseIfShared(item.id)) return
    setArchiveAudio((curr) => curr.filter((a) => a.id !== item.id))
    try {
      await supabase
        .from('generator_user_audio')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', item.id)
        .eq('user_id', userId)
      await supabase.storage.from(USER_AUDIO_BUCKET).remove([item.storage_path])
    } catch (err) {
      console.error('Failed to delete audio', err)
    }
  }
  // Tracks card IDs currently re-submitting a Regenerate. Used to disable the
  // per-card regenerate button while its new Job is being created so the user
  // can't queue duplicates with rapid clicks.
  const [regeneratingIds, setRegeneratingIds] = useState<Set<string>>(new Set())
  // Pending column never shows a "syncing history" state — it always
  // reflects only the in-memory active workspace.
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isEnhancingPrompt, setIsEnhancingPrompt] = useState(false)
  // Live-measured vertical budget for the preview stage. The composer is
  // position:fixed at the bottom and its height changes (textarea rows, error
  // line, ratio chips wrapping). We observe its top edge and reserve that
  // much room for the preview so the video card never slides under the chat.
  const composerRef = useRef<HTMLFormElement | null>(null)
  // Refs for the draggable central Preview: the workspace area, the fixed
  // sidebars, the composer, and the preview frame itself.
  const previewWorkspaceRef = useRef<HTMLElement | null>(null)
  const previewRightSidebarRef = useRef<HTMLElement | null>(null)
  const previewLeftSidebarRef = useRef<HTMLElement | null>(null)
  const previewFrameRef = useRef<HTMLDivElement | null>(null)
  const previewHeaderRef = useRef<HTMLDivElement | null>(null)
  const [previewMaxHeightPx, setPreviewMaxHeightPx] = useState<number>(() => {
    if (typeof window === 'undefined') return 600
    return Math.max(240, Math.round(Math.min(window.innerHeight - 320, window.innerHeight * 0.72) * 0.88))
  })
  useEffect(() => {
    const SAFE_GAP = 28 // breathing room between preview card and composer
    const TOP_RESERVE = 76 // top header strip (Start Over / Final Film / Music) + gap
    const PREVIEW_SCALE = 0.88 // ~12% smaller preview for visual balance
    const VERTICAL_MAX_VH = 0.72 // cap vertical (9:16) preview at ~72vh
    const recompute = () => {
      const el = composerRef.current
      const vh = window.innerHeight
      if (!el) {
        setPreviewMaxHeightPx(Math.max(240, Math.round(Math.min(vh - 320, vh * VERTICAL_MAX_VH) * PREVIEW_SCALE)))
        return
      }
      const top = el.getBoundingClientRect().top
      const budget = Math.max(240, top - TOP_RESERVE - SAFE_GAP)
      const capped = Math.min(budget, vh * VERTICAL_MAX_VH)
      setPreviewMaxHeightPx(Math.round(capped * PREVIEW_SCALE))
    }
    recompute()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(recompute) : null
    if (ro && composerRef.current) ro.observe(composerRef.current)
    window.addEventListener('resize', recompute)
    return () => {
      window.removeEventListener('resize', recompute)
      if (ro) ro.disconnect()
    }
  }, [])
  const [videoColumnMessage, setVideoColumnMessage] = useState<string | null>(null)
  const [userImages, setUserImages] = useState<UserImageItem[]>([])
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const imageUploadInputRef = useRef<HTMLInputElement | null>(null)
  const [isAiImageDialogOpen, setIsAiImageDialogOpen] = useState(false)
  const [isProductAdOpen, setIsProductAdOpen] = useState(false)
  const [isCharacterSheetOpen, setIsCharacterSheetOpen] = useState(false)
  // Character picked as a *descriptive reference* for the current project's film.
  type ProjectCharacter = { id: string; url: string; title: string | null }
  const [selectedCharacter, setSelectedCharacter] = useState<ProjectCharacter | null>(null)
  // Which view of the Character Sheet to bake into each scene's start frame.
  // 'auto' lets the image-edit model pick the angle that best matches the scene text.
  type CharacterView = 'auto' | 'front' | 'side' | 'back'
  const [characterView, setCharacterView] = useState<CharacterView>('auto')
  const [characterList, setCharacterList] = useState<ProjectCharacter[]>([])
  const [characterMenuOpen, setCharacterMenuOpen] = useState(false)
  const [characterListLoading, setCharacterListLoading] = useState(false)
  // Persistent project product (the item chosen in Product AD or pinned manually).
  // Its reference image is sent on EVERY card so the product/logo never drifts.
  type ProjectProduct = {
    id: string
    url: string
    urls: string[]
    category: ProductIdentityCategoryId
    title: string | null
    description?: string | null
  }
  const [selectedProduct, setSelectedProduct] = useState<ProjectProduct | null>(null)
  const [productMenuOpen, setProductMenuOpen] = useState(false)
  const [productPickerCategory, setProductPickerCategory] = useState<ProductIdentityCategoryId>('products')
  // Cache of generated character descriptions, keyed by character image id.
  const characterDescCacheRef = useRef<Record<string, string>>({})
  const [uploadTarget, setUploadTarget] = useState<UploadTarget>('Start')
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [previewVideoId, setPreviewVideoId] = useState<string | null>(null)
  const [previewDismissed, setPreviewDismissed] = useState(false)
  // Ephemeral by design: only a user-started Make Full Film batch can populate
  // this reducer. It is never hydrated or persisted, so refreshes, old clips,
  // single-clip jobs and ordinary polling cannot auto-open Preview.
  const [autoFilmPreview, dispatchAutoFilmPreview] = useReducer(
    autoFilmPreviewReducer,
    undefined,
    createAutoFilmPreviewState,
  )
  // Re-open preview whenever a card is explicitly selected.
  useEffect(() => {
    if (previewVideoId) setPreviewDismissed(false)
  }, [previewVideoId])
  const closePreview = () => {
    setPreviewVideoId(null)
    setPreviewDismissed(true)
    dispatchAutoFilmPreview({ type: 'dismiss' })
    setTranscriptOpen(false)
    setTranscriptVideoUrl(null)
  }
  // Transcript panel state for the large preview.
  const [transcriptOpen, setTranscriptOpen] = useState(false)
  const [transcriptVideoUrl, setTranscriptVideoUrl] = useState<string | null>(null)
  const [transcriptResolving, setTranscriptResolving] = useState(false)
  const openTranscript = useCallback(async (src: string) => {
    setTranscriptOpen(true)
    setTranscriptResolving(true)
    try {
      const signed = await signStorageUrl(src)
      setTranscriptVideoUrl(signed ?? src)
    } catch {
      setTranscriptVideoUrl(src)
    } finally {
      setTranscriptResolving(false)
    }
  }, [signStorageUrl])
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '1:1' | '16:9'>(() => {
    if (typeof window === 'undefined') return '16:9'
    try {
      const v = window.localStorage.getItem('generator:aspectRatio')
      if (v === '9:16' || v === '1:1' || v === '16:9') return v
    } catch { /* ignore */ }
    return '16:9'
  })
  useEffect(() => {
    try { window.localStorage.setItem('generator:aspectRatio', aspectRatio) } catch { /* ignore */ }
  }, [aspectRatio])
  const [isApprovedPanelOpen, setIsApprovedPanelOpen] = useState(false)
  const [libraryQuery, setLibraryQuery] = useState('')
  // ----- Storage archive: every film the user ever made, read live from the
  // server (independent of drafts/library local state). -----
  const [isArchiveOpen, setIsArchiveOpen] = useState(false)
  const [archiveTab, setArchiveTab] = useState<'films' | 'images' | 'audio' | 'products'>('films')
  // Sub-category within the Films tab: finalized merged films vs raw draft clips.
  const [filmsCategory, setFilmsCategory] = useState<'final' | 'drafts'>('drafts')
  const [archiveJobs, setArchiveJobs] = useState<JobSummary[]>([])
  const [archiveVideos, setArchiveVideos] = useState<VideoSummary[]>([])
  const [archiveImages, setArchiveImages] = useState<UserImageItem[]>([])
  const [archiveProductImages, setArchiveProductImages] = useState<UserImageItem[]>([])
  // Durable folder records (product_folders table). A folder created with zero
  // photos has no generator_user_images row to derive a group from, so without
  // this it would vanish on remount/reload — the draft slot below is in-memory
  // only. Merged into archiveProductGroups so an empty folder still renders as
  // a folder card and stays a valid upload target after reload.
  const [productFolders, setProductFolders] = useState<ProductFolderRecord[]>([])
  const archiveProductGroups = useMemo(
    () => mergeEmptyProductFolders(groupProductPhotos(archiveProductImages), productFolders),
    [archiveProductImages, productFolders],
  )
  const availableProductPickerCategories = useMemo(
    () => PRODUCT_IDENTITY_CATEGORIES.filter((category) =>
      filterProductIdentityGroups(archiveProductGroups, category.id).length > 0,
    ),
    [archiveProductGroups],
  )
  const visibleArchiveProductGroups = useMemo(
    () => filterProductIdentityGroups(archiveProductGroups, productPickerCategory),
    [archiveProductGroups, productPickerCategory],
  )
  useEffect(() => {
    if (
      availableProductPickerCategories.length > 0
      && !availableProductPickerCategories.some((category) => category.id === productPickerCategory)
    ) {
      setProductPickerCategory(availableProductPickerCategories[0].id)
    }
  }, [availableProductPickerCategories, productPickerCategory])
  const [activeProductFolder, setActiveProductFolder] = useState<ProductFolderTarget | null>(null)
  const [draftProductFolder, setDraftProductFolder] = useState<ProductFolderTarget | null>(null)
  // The freshly-created draft folder gives instant feedback before the first
  // reload; once archiveProductGroups also carries it (either optimistically
  // or after the persisted row loads back), stop rendering it a second time.
  const draftFolderVisible = draftProductFolder !== null
    && !archiveProductGroups.some((group) => group.id === draftProductFolder.groupId)
  const [isCreatingProductFolder, setIsCreatingProductFolder] = useState(false)
  const [productFolderName, setProductFolderName] = useState('')
  const activeProductGroup = useMemo<ProductPhotoGroup<UserImageItem> | null>(
    () => archiveProductGroups.find((group) => group.id === activeProductFolder?.groupId) ?? null,
    [archiveProductGroups, activeProductFolder],
  )
  const [archiveAudio, setArchiveAudio] = useState<UserAudioItem[]>([])
  const productPhotoInputRef = useRef<HTMLInputElement | null>(null)
  const [isUploadingProductPhoto, setIsUploadingProductPhoto] = useState(false)
  const [productUploadError, setProductUploadError] = useState<string | null>(null)
  // Bulk caption import: upload .txt files named like the images to attach descriptions.
  const captionFilesInputRef = useRef<HTMLInputElement | null>(null)
  const [isImportingCaptions, setIsImportingCaptions] = useState(false)
  const [captionImportStatus, setCaptionImportStatus] = useState<string | null>(null)
  const [renamingProductId, setRenamingProductId] = useState<string | null>(null)
  const [renameProductValue, setRenameProductValue] = useState('')
  // Per-image draft text for the "Describe for AI" field (keyed by image id).
  const [productDescDraft, setProductDescDraft] = useState<Record<string, string>>({})
  const [archiveLoading, setArchiveLoading] = useState(false)
  // Loads the durable folder records (product_folders) so an empty folder
  // survives a remount/reload — generator_user_images alone has no row to
  // derive such a folder's group from. Best-effort: a failure here must not
  // block the photo list from loading.
  const loadProductFolders = useCallback(async () => {
    if (!userId) {
      setProductFolders([])
      return
    }
    try {
      const { data, error } = await supabase
        .from('product_folders')
        .select('storage_folder_id, name')
        .order('created_at', { ascending: false })
      if (error) throw error
      setProductFolders(
        ((data ?? []) as Array<{ storage_folder_id: string; name: string }>).map((row) => ({
          storageFolderId: row.storage_folder_id,
          name: row.name,
        })),
      )
    } catch (err) {
      console.error('Could not load product folders', err)
    }
  }, [userId])
  const loadProductImages = useCallback(async (): Promise<UserImageItem[]> => {
    if (!userId) {
      setArchiveProductImages([])
      setProductFolders([])
      return []
    }
    setArchiveLoading(true)
    try {
      const [imagesResult] = await Promise.all([
        supabase
          .from('generator_user_images')
          .select(USER_IMAGE_ROW_SELECT)
          // Company-wide catalog: every signed-in user sees every product
          // (RLS allows reads); edits stay owner-only via refuseIfShared.
          .eq('category', 'product')
          .is('deleted_at', null)
          .order('created_at', { ascending: false }),
        loadProductFolders(),
      ])
      const { data, error } = imagesResult
      if (error) throw error

      const signedProducts = await signUserImageRows(((data ?? []) as UserImageItem[]))
      for (const product of signedProducts) {
        if (product.user_id && product.user_id !== userId) sharedItemIdsRef.current.add(product.id)
      }
      setArchiveProductImages((prev) => mergeUserImageRows(prev, signedProducts))
      setProductDescDraft((prev) => {
        let changed = false
        const next = { ...prev }
        for (const product of signedProducts) {
          if (next[product.id] === undefined && product.description) {
            next[product.id] = product.description
            changed = true
          }
        }
        return changed ? next : prev
      })
      setSelectedProduct((prev) => {
        if (!prev) return prev
        const fresh = signedProducts.find((product) => product.id === prev.id)
        return fresh
          ? {
              id: fresh.id,
              url: fresh.storage_path,
              urls: approvedProductViewUrls(fresh.storage_path),
              category: 'legacy',
              title: fresh.title?.trim() || prev.title,
              description: fresh.description ?? null,
            }
          : prev
      })
      return signedProducts
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not load products.'
      setProductUploadError(`Product load failed: ${msg}`)
      return []
    } finally {
      setArchiveLoading(false)
    }
  }, [userId, loadProductFolders])

  // Library sharing: owners who shared their library with this user (read-only).
  // Ids of items the viewer does not own are tracked so edit/delete is refused.
  const visibleOwnerIdsRef = useRef<{ userId: string; ids: string[] } | null>(null)
  const sharedItemIdsRef = useRef<Set<string>>(new Set())
  const loadVisibleOwnerIds = async (forceRefresh = false): Promise<string[]> => {
    if (!userId) return []
    if (!forceRefresh && visibleOwnerIdsRef.current?.userId === userId) return visibleOwnerIdsRef.current.ids
    const { data, error } = await supabase.rpc('visible_owner_ids')
    if (error) {
      // Never cache a failed lookup: pinning the self-only fallback for the
      // whole dashboard session would hide new shares until a remount. Fall
      // back to the last good result for this call only, if one exists.
      console.warn('[library-share] owner lookup failed, showing own items only', error)
      return visibleOwnerIdsRef.current?.userId === userId ? visibleOwnerIdsRef.current.ids : [userId]
    }
    const ids = new Set<string>([userId])
    if (Array.isArray(data)) for (const id of data) if (typeof id === 'string' && id) ids.add(id)
    visibleOwnerIdsRef.current = { userId, ids: [...ids] }
    return visibleOwnerIdsRef.current.ids
  }
  const refuseIfShared = (id: string): boolean => {
    if (!sharedItemIdsRef.current.has(id)) return false
    if (typeof window !== 'undefined') window.alert('This item was shared with you as read-only. Only its owner can change or delete it.')
    return true
  }

  const loadArchive = async () => {
    setArchiveLoading(true)
    try {
      const [jobs, videos, imagesRes, audioRes] = await Promise.all([
        jobOrchestratorGateway.listMyJobs(200, true).catch(() => [] as JobSummary[]),
        videoLibraryGateway.listMyVideos(200, true).catch(() => [] as VideoSummary[]),
        userId
          ? supabase
              .from('generator_user_images')
              .select(USER_IMAGE_ROW_SELECT)
              // Archive refresh re-resolves the visible owners so shares
              // granted since the last load appear without a remount; the
              // audio query below reuses this refresh's result.
              .in('user_id', await loadVisibleOwnerIds(true))
              .is('deleted_at', null)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] as UserImageItem[] }),
        userId
          ? supabase
              .from('generator_user_audio')
              .select('id, user_id, storage_path, kind, name, duration_seconds, created_at')
              .in('user_id', await loadVisibleOwnerIds())
              .is('deleted_at', null)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] as UserAudioItem[] }),
        loadProductFolders(),
      ])
      setArchiveJobs(jobs)
      setArchiveVideos(videos)
      const allImages = ((imagesRes as { data?: UserImageItem[] }).data ?? []) as UserImageItem[]
      const signedImages = await signUserImageRows(allImages)
      setArchiveImages(signedImages.filter((i) => (i.category ?? 'general') !== 'product' && (i.category ?? 'general') !== 'cover'))
      setArchiveProductImages((prev) => mergeUserImageRows(prev, signedImages.filter((i) => (i.category ?? 'general') === 'product')))
      const audioRows = ((audioRes as { data?: UserAudioItem[] }).data ?? []) as UserAudioItem[]
      // Generate short-lived signed URLs for private-bucket playback.
      const withUrls = await Promise.all(
        audioRows.map(async (a) => {
          try {
            const { data } = await supabase.storage
              .from(USER_AUDIO_BUCKET)
              .createSignedUrl(a.storage_path, 60 * 60)
            return { ...a, url: data?.signedUrl ?? null }
          } catch {
            return { ...a, url: null }
          }
        }),
      )
      setArchiveAudio(withUrls)
      const shared = new Set<string>()
      const notMine = (owner?: string) => !!owner && owner !== userId
      for (const j of jobs) if (notMine(j.user_id)) shared.add(j.id)
      for (const v of videos) if (notMine(v.user_id)) { shared.add(v.id); shared.add(v.job_id) }
      for (const i of allImages) if (notMine(i.user_id)) shared.add(i.id)
      for (const a of audioRows) if (notMine(a.user_id)) shared.add(a.id)
      for (const id of sharedItemIdsRef.current) shared.add(id)
      sharedItemIdsRef.current = shared
    } finally {
      setArchiveLoading(false)
    }
  }
  const [deletingArchiveId, setDeletingArchiveId] = useState<string | null>(null)
  const [playerFilm, setPlayerFilm] = useState<{ jobId: string; storagePath: string; poster: string | null; title: string } | null>(null)
  const handleDeleteArchiveJob = async (jobId: string) => {
    if (refuseIfShared(jobId)) return
    setDeletingArchiveId(jobId)
    try {
      await jobOrchestratorGateway.deleteJob(jobId)
      setArchiveJobs((prev) => prev.filter((j) => j.id !== jobId))
      setArchiveVideos((prev) => prev.filter((v) => v.job_id !== jobId))
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : (err as Error).message
      if (typeof window !== 'undefined') window.alert(`Delete failed: ${msg}`)
    } finally {
      setDeletingArchiveId(null)
    }
  }
  // ----- Storage bulk selection (Select All + delete selected) -----
  const [selectedArchiveIds, setSelectedArchiveIds] = useState<Set<string>>(new Set())
  const [isBulkDeleting, setIsBulkDeleting] = useState(false)
  // Clear selection whenever the tab/sub-category changes or the dialog opens/closes.
  useEffect(() => {
    setSelectedArchiveIds(new Set())
  }, [archiveTab, filmsCategory, isArchiveOpen])
  const toggleArchiveSelection = (id: string) => {
    setSelectedArchiveIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const handleBulkDeleteArchive = async () => {
    const ids = Array.from(selectedArchiveIds)
    if (ids.length === 0) return
    setIsBulkDeleting(true)
    try {
      for (const id of ids) {
        try {
          if (archiveTab === 'films') {
            // Final videos live client-side (merged-*); drafts are the
            // Library's draft projects (one count source, Audit #14).
            if (filmsCategory === 'final') await deleteCardConfirmed(id)
            else deleteCard(id)
          } else if (archiveTab === 'images' || archiveTab === 'products') {
            await handleDeleteUserImage(id)
          } else {
            const item = archiveAudio.find((a) => a.id === id)
            if (item) await handleDeleteUserAudio(item)
          }
        } catch {
          /* keep going with the rest */
        }
      }
      setSelectedArchiveIds(new Set())
    } finally {
      setIsBulkDeleting(false)
    }
  }
  const [isCalendarOpen, setIsCalendarOpen] = useState(false)
  const [upcomingOccasion, setUpcomingOccasion] = useState<{ title: string; daysAway: number } | null>(null)
  const [isBusinessOpen, setIsBusinessOpen] = useState(false)
  const [isAccountCenterOpen, setIsAccountCenterOpen] = useState(false)
  const [hasBusinessInfo, setHasBusinessInfo] = useState<boolean | null>(null)

  // Deterministic daily check: is today (or within the next 3 days) a curated
  // MAJOR occasion? No AI / network — avoids false positives from hallucinated
  // dates. Warning ahead of time gives the user room to prepare a film.
  useEffect(() => {
    const upcoming = getUpcomingMajorOccasion(new Date(), 3)
    setUpcomingOccasion(upcoming ? { title: upcoming.occasion.title, daysAway: upcoming.daysAway } : null)
  }, [])






  const [generationMode, setGenerationMode] = useState<'image-to-video' | 'text-to-video'>('image-to-video')
  const [durationSeconds, setDurationSeconds] = useState<5 | 10 | 15 | 30 | 45 | 60 | 90 | 135>(5)
  // Continuity Mode — automatic per-chain card-to-card continuity for multi-card
  // durations. State is persisted per generation chain (see continuityChainKey).
  const [continuity, setContinuity] = useState<ContinuityState>(() => loadContinuity(null))
  // Draggable preview position — must be called AFTER aspectRatio and
  // previewMaxHeightPx are declared to avoid temporal dead zone violations.
  const previewPosition = usePreviewPosition(userId, {
    workspace: previewWorkspaceRef,
    rightSidebar: previewRightSidebarRef,
    leftSidebar: previewLeftSidebarRef,
    composer: composerRef,
    frame: previewFrameRef,
    header: previewHeaderRef,
  }, [aspectRatio, previewMaxHeightPx, isApprovedPanelOpen])
  // Per-job aspect ratio map so the preview chrome matches the clip exactly,
  // even before the asset row carries `aspect_ratio`. Persisted in localStorage.
  type Ratio = '9:16' | '1:1' | '16:9'
  const [clipAspectRatios, setClipAspectRatios] = useState<Record<string, Ratio>>(() => {
    if (typeof window === 'undefined') return {}
    try {
      const raw = window.localStorage.getItem('generator:clipAspectRatios')
      if (!raw) return {}
      const parsed = JSON.parse(raw) as Record<string, Ratio>
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch { return {} }
  })
  const rememberClipRatio = (id: string, r: Ratio) => {
    setClipAspectRatios((curr) => {
      if (curr[id] === r) return curr
      const next = { ...curr, [id]: r }
      try { window.localStorage.setItem('generator:clipAspectRatios', JSON.stringify(next)) } catch { /* ignore */ }
      return next
    })
  }
  const normalizeRatio = (v: unknown): Ratio | null => {
    if (v === '9:16' || v === '1:1' || v === '16:9') return v
    if (typeof v === 'string') {
      // provider sometimes returns "720P"; ignore non-standard values
      const m = v.match(/^(\d+):(\d+)$/)
      if (m) {
        const key = `${m[1]}:${m[2]}` as Ratio
        if (key === '9:16' || key === '1:1' || key === '16:9') return key
      }
    }
    return null
  }
  const getRatioFor = (
    video:
      | {
          id: string
          requested_aspect_ratio?: string | null
          video?: { aspect_ratio?: string | null } | null
        }
      | null
      | undefined,
  ): Ratio => {
    if (!video) return aspectRatio
    // 1) Local map gives instant, in-session reactivity.
    const local = clipAspectRatios[video.id]
    if (local) return local
    // 2) Real provider aspect ratio on the asset (ignored when it's a
    //    non-ratio label like "720P" — normalizeRatio returns null).
    const fromAsset = normalizeRatio(video.video?.aspect_ratio ?? null)
    if (fromAsset) return fromAsset
    // 3) The user's chosen ratio, durably persisted in the database. This is
    //    the authoritative source that survives sign-out / localStorage clears.
    const fromRequested = normalizeRatio(video.requested_aspect_ratio ?? null)
    if (fromRequested) return fromRequested
    // 4) Last-resort fallback.
    return '16:9'
  }
  // Rehydrate the local ratio map from the database-backed source of truth.
  // `requested_aspect_ratio` (and any valid asset `aspect_ratio`) is persisted
  // server-side, so after a refresh or sign-out the local map is rebuilt and
  // each card keeps the exact ratio the user chose — never silently 16:9.
  useEffect(() => {
    for (const job of generatedVideos) {
      if (!job?.id) continue
      const fromAsset = normalizeRatio(job.video?.aspect_ratio ?? null)
      const fromRequested = normalizeRatio(job.requested_aspect_ratio ?? null)
      const r = fromAsset ?? fromRequested
      if (r) rememberClipRatio(job.id, r)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generatedVideos])
  const ratioToCss = (r: Ratio): string => (r === '9:16' ? '9 / 16' : r === '1:1' ? '1 / 1' : '16 / 9')
  // Vertical budget is live-measured from the composer's top edge (see
  // previewMaxHeightPx above). We pass it as a px value into both the height
  // and width helpers so every aspect ratio respects the same hard ceiling.
  const PREVIEW_MAX_HEIGHT = `${previewMaxHeightPx}px`
  const ratioToHeight = (r: Ratio): string => {
    if (r === '9:16') return `min(${PREVIEW_MAX_HEIGHT}, calc((100vw - 56rem) * 16 / 9))`
    if (r === '1:1') return `min(${PREVIEW_MAX_HEIGHT}, calc(100vw - 56rem))`
    return `min(${PREVIEW_MAX_HEIGHT}, calc((100vw - 56rem) * 9 / 16))`
  }
  const ratioToWidth = (r: Ratio): string => {
    if (r === '9:16') return `min(calc(100vw - 56rem), calc(${PREVIEW_MAX_HEIGHT} * 9 / 16))`
    if (r === '1:1') return `min(calc(100vw - 56rem), ${PREVIEW_MAX_HEIGHT})`
    return `min(calc(100vw - 56rem), calc(${PREVIEW_MAX_HEIGHT} * 16 / 9))`
  }
  // Project-level ratio lock: once the first clip of a project is created,
  // every subsequent clip in the same project must use the same aspect ratio.
  // Cleared by Start Over.
  const [lockedProjectRatio, setLockedProjectRatio] = useState<Ratio | null>(() => {
    if (typeof window === 'undefined') return null
    try {
      const v = window.localStorage.getItem('generator:lockedProjectRatio')
      if (v === '9:16' || v === '1:1' || v === '16:9') return v
    } catch { /* ignore */ }
    return null
  })
  const persistLockedRatio = (r: Ratio | null) => {
    try {
      if (r) window.localStorage.setItem('generator:lockedProjectRatio', r)
      else window.localStorage.removeItem('generator:lockedProjectRatio')
    } catch { /* ignore */ }
  }
  // NOTE: Aspect ratio selector is always free for the user to change.
  // `lockedProjectRatio` is kept only for Final Film merge/preview consistency,
  // not to override the user's per-clip selection.
  // Check whether the user has saved their business profile, to flag the
  // "About your business (required)" button when it's still empty.
  useEffect(() => {
    let cancelled = false
    if (!userId) {
      setHasBusinessInfo(null)
      return
    }
    supabase
      .from('generator_business_profiles')
      .select('business_info')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        setHasBusinessInfo(Boolean(data?.business_info?.trim()))
      })
    return () => {
      cancelled = true
    }
  }, [userId])


  // Load persisted copyright verdicts so Library shield icons show the right
  // color (green/red/amber) immediately, surviving reloads.
  useEffect(() => {
    if (!userId) { setCopyrightReviews({}); return }
    let cancelled = false
    void (async () => {
      try {
        const { data } = await supabase
          .from('generator_copyright_reviews')
          .select('job_id, result')
          .eq('user_id', userId)
        if (cancelled || !data) return
        const map: Record<string, CopyrightResult> = {}
        for (const row of data as Array<{ job_id: string; result: CopyrightResult }>) {
          if (row?.job_id && row.result) map[row.job_id] = row.result as CopyrightResult
        }
        setCopyrightReviews(map)
      } catch (err) {
        console.warn('[copyright] failed to load reviews', err)
      }
    })()
    return () => { cancelled = true }
  }, [userId])
  const approvedStorageKey = userId ? `approved-videos:${userId}` : null
  const [approvedIds, setApprovedIds] = useState<Set<string>>(() => new Set())
  const [showWelcome, setShowWelcome] = useState(false)

  useEffect(() => {
    if (!userId) return
    const key = `welcome_seen_${userId}`
    try {
      if (!window.localStorage.getItem(key)) setShowWelcome(true)
    } catch { /* ignore */ }
  }, [userId])

  function dismissWelcome() {
    if (userId) {
      try { window.localStorage.setItem(`welcome_seen_${userId}`, '1') } catch { /* ignore */ }
    }
    setShowWelcome(false)
  }

  useEffect(() => {
    // Library must persist across reloads — hydrate approved set from storage.
    if (!approvedStorageKey) { setApprovedIds(new Set()); return }
    try {
      const raw = window.localStorage.getItem(approvedStorageKey)
      const arr = raw ? (JSON.parse(raw) as string[]) : []
      setApprovedIds(new Set(Array.isArray(arr) ? arr : []))
    } catch { setApprovedIds(new Set()) }
  }, [approvedStorageKey])

  function toggleApproved(jobId: string, job?: JobDetail) {
    setApprovedIds((current) => {
      const next = new Set(current)
      const adding = !next.has(jobId)
      if (adding) {
        next.add(jobId)
      } else {
        next.delete(jobId)
      }
      if (approvedStorageKey) {
        try {
          window.localStorage.setItem(approvedStorageKey, JSON.stringify(Array.from(next)))
        } catch {
          /* ignore quota errors */
        }
      }
      // Snapshot durable copy of the job into librarySavedJobs so the Library
      // panel keeps showing it after reloads / Start Over.
      setLibrarySavedJobs((prevMap) => {
        if (adding) {
          if (!job) return prevMap
          // mergedEntries already persists final-film cards, so skip them here.
          if (jobId.startsWith('merged-')) return prevMap
          const nextMap = { ...prevMap, [jobId]: job }
          persistLibrarySavedJobs(nextMap)
          return nextMap
        }
        if (!(jobId in prevMap)) return prevMap
        const { [jobId]: _drop, ...rest } = prevMap
        persistLibrarySavedJobs(rest)
        return rest
      })
      return next
    })
  }

  const legacyDeletedKey = userId ? `deleted-videos:${userId}` : null
  const mergedStorageKey = userId ? `merged-videos:${userId}` : null
  // Persisted snapshot of every approved single-clip JobDetail. The Library
  // panel renders from this map (plus mergedEntries) so saved cards survive
  // page reloads, Start Over, and other workspace resets.
  const librarySavedJobsKey = userId ? `library-saved-jobs:${userId}` : null
  const [librarySavedJobs, setLibrarySavedJobs] = useState<Record<string, JobDetail>>({})

  useEffect(() => {
    if (!librarySavedJobsKey) { setLibrarySavedJobs({}); return }
    try {
      const raw = window.localStorage.getItem(librarySavedJobsKey)
      const obj = raw ? (JSON.parse(raw) as Record<string, JobDetail>) : {}
      setLibrarySavedJobs(obj && typeof obj === 'object' ? obj : {})
    } catch { setLibrarySavedJobs({}) }
  }, [librarySavedJobsKey])

  function persistLibrarySavedJobs(next: Record<string, JobDetail>) {
    if (!librarySavedJobsKey) return
    writeCompactedLibraryValue(window.localStorage, librarySavedJobsKey, next)
  }
  const pendingEndAppendsKey = userId ? `pending-end-appends:${userId}` : null
  const pendingStartPrependsKey = userId ? `pending-start-prepends:${userId}` : null
  const [manualOrder, setManualOrder] = useState<string[] | null>(null)
  const [manualOrderReadyKey, setManualOrderReadyKey] = useState<string | null>(null)
  // True once the mount-time workspace restore (generatedVideos/userImages from
  // the backend) has finished. The manual-order cleanup effect must not prune
  // the persisted order until this is true: on reload the order loads
  // synchronously from localStorage while cards hydrate asynchronously, and
  // pruning against an empty/partial clip list would erase the saved order.
  const [workspaceHydrated, setWorkspaceHydrated] = useState(false)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [trimmingJobId, setTrimmingJobId] = useState<string | null>(null)
  const [trimSrc, setTrimSrc] = useState<string | null>(null)
  const [v2vJobId, setV2vJobId] = useState<string | null>(null)
  const [v2vSrc, setV2vSrc] = useState<string | null>(null)
  const [editedClips, setEditedClips] = useState<Record<string, { url: string; duration: number }>>({})
  // Set of job ids the user has explicitly applied edits to. Persisted so that
  // Final Film can know which cards to merge after a refresh.
  const [editedJobIds, setEditedJobIds] = useState<Set<string>>(new Set())
  const editedJobIdsKey = userId ? `edited-clips:${userId}` : null

  useEffect(() => {
    // Library-related state must persist across reloads.
    if (!editedJobIdsKey) { setEditedJobIds(new Set()); return }
    try {
      const raw = window.localStorage.getItem(editedJobIdsKey)
      const arr = raw ? (JSON.parse(raw) as string[]) : []
      setEditedJobIds(new Set(Array.isArray(arr) ? arr : []))
    } catch { setEditedJobIds(new Set()) }
  }, [editedJobIdsKey])

  function persistEditedJobIds(next: Set<string>) {
    if (!editedJobIdsKey) return
    try {
      window.localStorage.setItem(editedJobIdsKey, JSON.stringify(Array.from(next)))
    } catch { /* ignore */ }
  }

  // Job ids hidden from the right-side HISTORY panel after Start Over.
  // Persisted per-user so refresh keeps the workspace clean. Library is NOT
  // affected — it reads from `visibleVideos` directly so approved/final-film
  // cards stay visible there.
  const [workspaceHiddenJobIds, setWorkspaceHiddenJobIds] = useState<Set<string>>(new Set())
  const workspaceHiddenJobIdsKey = userId ? `workspace-hidden-jobs:${userId}` : null

  useEffect(() => {
    if (!workspaceHiddenJobIdsKey) { setWorkspaceHiddenJobIds(new Set()); return }
    try {
      const raw = window.localStorage.getItem(workspaceHiddenJobIdsKey)
      const arr = raw ? (JSON.parse(raw) as string[]) : []
      setWorkspaceHiddenJobIds(new Set(Array.isArray(arr) ? arr : []))
    } catch { setWorkspaceHiddenJobIds(new Set()) }
  }, [workspaceHiddenJobIdsKey])

  function persistWorkspaceHiddenJobIds(next: Set<string>) {
    if (!workspaceHiddenJobIdsKey) return
    try {
      window.localStorage.setItem(workspaceHiddenJobIdsKey, JSON.stringify(Array.from(next)))
    } catch { /* ignore */ }
  }

  // Per-project snapshot of the source clips that produced each Final Film
  // (Library item). Lets us re-show the source cards in HISTORY when the user
  // clicks the project card in Library. Persisted per-user across refreshes.
  const [projectSourceJobs, setProjectSourceJobs] = useState<Record<string, JobDetail[]>>({})
  const projectSourceJobsKey = userId ? `project-source-jobs:${userId}` : null

  useEffect(() => {
    if (!projectSourceJobsKey) { setProjectSourceJobs({}); return }
    try {
      const raw = window.localStorage.getItem(projectSourceJobsKey)
      const obj = raw ? (JSON.parse(raw) as Record<string, JobDetail[]>) : {}
      setProjectSourceJobs(obj && typeof obj === 'object' ? obj : {})
    } catch { setProjectSourceJobs({}) }
  }, [projectSourceJobsKey])

  function persistProjectSourceJobs(next: Record<string, JobDetail[]>) {
    if (!projectSourceJobsKey) return
    writeCompactedLibraryValue(window.localStorage, projectSourceJobsKey, next)
  }

  // Per-project snapshot of the source images that were merged into each
  // Final Film. Mirrors `projectSourceJobs` so reopening a Library project
  // shows the exact images it was built from — and only those.
  const [projectSourceImages, setProjectSourceImages] = useState<Record<string, UserImageItem[]>>({})
  const projectSourceImagesKey = userId ? `project-source-images:${userId}` : null
  useEffect(() => {
    if (!projectSourceImagesKey) { setProjectSourceImages({}); return }
    try {
      const raw = window.localStorage.getItem(projectSourceImagesKey)
      const obj = raw ? (JSON.parse(raw) as Record<string, UserImageItem[]>) : {}
      setProjectSourceImages(obj && typeof obj === 'object' ? obj : {})
    } catch { setProjectSourceImages({}) }
  }, [projectSourceImagesKey])
  function persistProjectSourceImages(next: Record<string, UserImageItem[]>) {
    if (!projectSourceImagesKey) return
    writeCompactedLibraryValue(window.localStorage, projectSourceImagesKey, next)
  }

  // Contact / branding info burned as a text overlay onto the Final Film.
  // Persisted per user so it survives refresh and project switches.
  const hexToRgba = (hex: string, alpha: number) => {
    const h = (hex || '#000000').replace('#', '')
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
    const r = parseInt(full.slice(0, 2) || '00', 16)
    const g = parseInt(full.slice(2, 4) || '00', 16)
    const b = parseInt(full.slice(4, 6) || '00', 16)
    const a = Math.min(1, Math.max(0, Number.isFinite(alpha) ? alpha : 0.45))
    return `rgba(${r}, ${g}, ${b}, ${a})`
  }
  type ContactOverlay = {
    website: string
    phone: string
    address: string
    enabled: boolean
    websiteEnabled: boolean
    phoneEnabled: boolean
    addressEnabled: boolean
    position: 'top' | 'center' | 'bottom'
    /** Normalized 0–1 center position when the user has dragged the overlay.
     *  null = use the `position` preset instead. */
    offset: { x: number; y: number } | null
    /** Size multiplier for the overlay (logo + text). 1 = default. */
    scale: number
    logoUrl: string
    logoEnabled: boolean
    /** Show the translucent backdrop panel behind the logo + text. */
    panelEnabled: boolean
    /** Hex color of the backdrop panel. */
    panelColor: string
    /** Opacity of the backdrop panel (0–1). */
    panelOpacity: number
    /** Hex color of the overlay text. */
    textColor: string
    /** CSS font-family stack used for the overlay text. */
    fontFamily: string
  }
  const DEFAULT_CONTACT_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"
  const CONTACT_THEMES: {
    id: string
    label: string
    swatch: string
    textColor: string
    fontFamily: string
    panelEnabled: boolean
    panelColor: string
    panelOpacity: number
  }[] = [
    { id: 'classic', label: 'Classic', swatch: '#000000', textColor: '#ffffff', fontFamily: DEFAULT_CONTACT_FONT, panelEnabled: true, panelColor: '#000000', panelOpacity: 0.45 },
    { id: 'minimal', label: 'Minimal', swatch: '#ffffff', textColor: '#ffffff', fontFamily: "'Outfit', system-ui, sans-serif", panelEnabled: false, panelColor: '#000000', panelOpacity: 0.45 },
    { id: 'cinematic', label: 'Cinematic', swatch: '#f5e6c8', textColor: '#f5e6c8', fontFamily: "'Playfair Display', Georgia, serif", panelEnabled: true, panelColor: '#000000', panelOpacity: 0.6 },
    { id: 'neon', label: 'Neon', swatch: '#22d3ee', textColor: '#22d3ee', fontFamily: "'Space Grotesk', system-ui, sans-serif", panelEnabled: true, panelColor: '#000000', panelOpacity: 0.55 },
    { id: 'sunlight', label: 'Sunlight', swatch: '#111111', textColor: '#111111', fontFamily: "'Outfit', system-ui, sans-serif", panelEnabled: true, panelColor: '#ffffff', panelOpacity: 0.7 },
    { id: 'gold', label: 'Gold Luxe', swatch: '#e8b923', textColor: '#e8b923', fontFamily: "'Playfair Display', Georgia, serif", panelEnabled: true, panelColor: '#000000', panelOpacity: 0.5 },
  ]
  const emptyContact = (): ContactOverlay => ({
    website: '',
    phone: '',
    address: '',
    enabled: false,
    websiteEnabled: true,
    phoneEnabled: true,
    addressEnabled: true,
    position: 'bottom',
    offset: null,
    scale: 1,
    logoUrl: '',
    // Loading a logo from the business profile must not opt the user into a
    // video burn-in. A previously saved explicit preference still overrides
    // this default through the local-storage merge below.
    logoEnabled: false,
    panelEnabled: true,
    panelColor: '#000000',
    panelOpacity: 0.45,
    textColor: '#ffffff',
    fontFamily: DEFAULT_CONTACT_FONT,
  })

  const [contactOverlay, setContactOverlay] = useState<ContactOverlay>(emptyContact)
  const [contactMenuOpen, setContactMenuOpen] = useState(false)
  const contactKey = userId ? `project-contact:${userId}` : null
  useEffect(() => {
    if (!contactKey) { setContactOverlay(emptyContact()); return }
    let cancelled = false
    // Local prefs (enabled / position / logoEnabled) persist per user in localStorage.
    let base = emptyContact()
    try {
      const raw = window.localStorage.getItem(contactKey)
      if (raw) base = { ...base, ...(JSON.parse(raw) as Partial<ContactOverlay>) }
    } catch { /* ignore */ }
    setContactOverlay(base)
    // Contact text (website / phone / address) and logo are sourced from the
    // business profile saved in the Product Ad Scenario modal — single source of truth.
    if (userId) {
      supabase
        .from('generator_business_profiles')
        .select('contact_website, contact_phone, contact_address, contact_logo_url')
        .eq('user_id', userId)
        .maybeSingle()
        .then(({ data }) => {
          if (cancelled || !data) return
          setContactOverlay((prev) => ({
            ...prev,
            website: data.contact_website ?? '',
            phone: data.contact_phone ?? '',
            address: data.contact_address ?? '',
            logoUrl: (data as { contact_logo_url?: string | null }).contact_logo_url ?? '',
          }))
        })
    }
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contactKey, userId])
  const updateContact = useCallback((patch: Partial<ContactOverlay>) => {
    setContactOverlay((prev) => {
      const next = { ...prev, ...patch }
      if (contactKey) {
        try {
          // Keep the (potentially large) logo data URL out of localStorage; it
          // is persisted in the business profile instead.
          const { logoUrl: _omit, ...local } = next
          window.localStorage.setItem(contactKey, JSON.stringify(local))
        } catch { /* ignore */ }
      }
      return next
    })
  }, [contactKey])
  const [contactDragging, setContactDragging] = useState(false)
  const contactBoxRef = useRef<HTMLDivElement | null>(null)
  // Resize measurements are written directly to CSS variables on the video
  // box. They must never enter React state: Lovable's ref instrumentation can
  // detach refs during a commit, and a state dispatch from this lifecycle
  // recursively re-enters the same commit.
  const previewVideoSizeRef = useRef({ w: 0, h: 0 })
  const contactRoRef = useRef<ResizeObserver | null>(null)
  const applyPreviewVideoSize = useCallback((el: HTMLDivElement, width: number, height: number) => {
    previewVideoSizeRef.current = syncPreviewSizeCssVars(
      el.style,
      previewVideoSizeRef.current,
      width,
      height,
    )
  }, [])
  const setContactBoxRef = useCallback((el: HTMLDivElement | null) => {
    if (contactBoxRef.current === el) return
    contactBoxRef.current = el
    contactRoRef.current?.disconnect()
    contactRoRef.current = null
    if (!el) return
    applyPreviewVideoSize(el, el.clientWidth, el.clientHeight)
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver((entries) => {
      if (contactBoxRef.current !== el) return
      const r = entries[0]?.contentRect
      applyPreviewVideoSize(el, r?.width ?? el.clientWidth, r?.height ?? el.clientHeight)
    })
    ro.observe(el)
    contactRoRef.current = ro
  }, [applyPreviewVideoSize])



  // Drag the contact overlay anywhere on the preview video. Stores a normalized
  // 0–1 center position so it maps identically to the higher-res merge canvas.
  const handleContactPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    // Positioning context is the video box (contactBoxRef).
    const bounds = contactBoxRef.current?.getBoundingClientRect()
    if (!bounds || bounds.width === 0 || bounds.height === 0) return
    e.preventDefault()
    e.stopPropagation()
    const target = e.currentTarget
    try { target.setPointerCapture(e.pointerId) } catch { /* ignore */ }
    setContactDragging(true)
    const apply = (clientX: number, clientY: number) => {
      const x = Math.min(1, Math.max(0, (clientX - bounds.left) / bounds.width))
      const y = Math.min(1, Math.max(0, (clientY - bounds.top) / bounds.height))
      updateContact({ offset: { x, y } })
    }
    apply(e.clientX, e.clientY)
    const onMove = (ev: PointerEvent) => apply(ev.clientX, ev.clientY)
    const onUp = () => {
      setContactDragging(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      try { target.releasePointerCapture(e.pointerId) } catch { /* ignore */ }
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }, [updateContact])

  // Persist the logo to the business profile (single source of truth) and update state.
  const updateContactLogo = useCallback((logoUrl: string) => {
    updateContact({ logoUrl })
    if (!userId) return
    void (async () => {
      const value = logoUrl || null
      const { data: updated } = await supabase
        .from('generator_business_profiles')
        .update({ contact_logo_url: value })
        .eq('user_id', userId)
        .select('user_id')
      if (!updated || updated.length === 0) {
        await supabase
          .from('generator_business_profiles')
          .insert({ user_id: userId, business_info: '', contact_logo_url: value })
      }
    })()
  }, [updateContact, userId])
  // Read an uploaded logo, downscale it to <=256px (PNG data URL), and persist it.
  const onContactLogoFile = useCallback((file: File | null | undefined) => {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const max = 256
        const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
        const w = Math.max(1, Math.round(img.naturalWidth * scale))
        const h = Math.max(1, Math.round(img.naturalHeight * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0, w, h)
        updateContactLogo(canvas.toDataURL('image/png'))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }, [updateContactLogo])
  // Lines shown in the overlay (only non-empty fields), in display order.
  const contactLines = useMemo(
    () => [
      contactOverlay.websiteEnabled ? contactOverlay.website : '',
      contactOverlay.phoneEnabled ? contactOverlay.phone : '',
      contactOverlay.addressEnabled ? contactOverlay.address : '',
    ]
      .map((l) => l.trim())
      .filter(Boolean),
    [
      contactOverlay.website, contactOverlay.phone, contactOverlay.address,
      contactOverlay.websiteEnabled, contactOverlay.phoneEnabled, contactOverlay.addressEnabled,
    ],
  )

  const activeContactOverlay = selectActiveContactOverlay({
    textEnabled: contactOverlay.enabled,
    lines: contactLines,
    logoEnabled: contactOverlay.logoEnabled,
    logoUrl: contactOverlay.logoUrl,
    panelEnabled: contactOverlay.panelEnabled,
  })
  const contactActive = activeContactOverlay.active

  const renderContactPreviewOverlay = () => {
    if (!contactActive) return null
    // Mirror the burn-in ratios from mergeVideos.ts so the live
    // overlay matches the final film exactly (WYSIWYG). `scale`
    // is baked into the CSS metrics once, just like drawOverlay.
    const scale = Math.min(2, Math.max(0.5, contactOverlay.scale ?? 1))
    const previewHeight = 'var(--preview-video-height, 0px)'
    const previewWidth = 'var(--preview-video-width, 0px)'
    const fontSize = `max(10px, calc(${previewHeight} * ${0.032 * scale}))`
    const lineGap = `max(4.5px, calc(${previewHeight} * ${0.0144 * scale}))`
    const lineHeight = `max(14.5px, calc(${previewHeight} * ${0.0464 * scale}))`
    const padY = `max(6px, calc(${previewHeight} * ${0.0192 * scale}))`
    const padX = `calc(${previewWidth} * 0.04)`
    const radius = padY
    const logoH = `calc(${previewHeight} * ${0.12 * scale})`
    const logoMarginBottom = activeContactOverlay.lines.length
      ? `max(1.5px, calc(${previewHeight} * ${0.0048 * scale}))`
      : 0
    const content = (
      <>
        {activeContactOverlay.logoUrl ? (
          <img
            src={activeContactOverlay.logoUrl}
            alt="Company logo"
            className="w-auto object-contain"
            style={{ height: logoH, marginBottom: logoMarginBottom }}
          />
        ) : null}
        {activeContactOverlay.lines.map((line, i) => (

          <span
            key={i}
            className="truncate font-semibold drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
            style={{ fontSize, lineHeight, color: contactOverlay.textColor ?? '#ffffff', fontFamily: contactOverlay.fontFamily || undefined }}
          >
            {line}
          </span>
        ))}

      </>
    )
    const panelClass = `flex flex-col items-center cursor-move touch-none select-none ring-1 transition ${contactDragging ? 'ring-emerald-400/70' : 'ring-foreground/0 hover:ring-foreground/40'}`
    const panelBg = activeContactOverlay.panelEnabled
      ? hexToRgba(contactOverlay.panelColor ?? '#000000', contactOverlay.panelOpacity ?? 0.45)
      : 'transparent'
    const panelStyle: React.CSSProperties = {
      gap: lineGap,
      borderRadius: radius,
      backgroundColor: panelBg,
      paddingLeft: padX,
      paddingRight: padX,
      paddingTop: padY,
      paddingBottom: padY,
    }
    const presetBackdrop = activeContactOverlay.panelEnabled
      ? contactOverlay.position === 'top'
        ? 'bg-gradient-to-b from-black/65 to-transparent'
        : contactOverlay.position === 'bottom'
          ? 'bg-gradient-to-b from-transparent to-black/65'
          : ''
      : ''
    // Custom dragged position: absolutely centered at the stored point.
    if (contactOverlay.offset) {
      return (
        <div
          onPointerDown={handleContactPointerDown}
          className={`pointer-events-auto absolute z-20 ${panelClass}`}
          style={{
            ...panelStyle,
            left: `${contactOverlay.offset.x * 100}%`,
            top: `${contactOverlay.offset.y * 100}%`,
            transform: `translate(-50%, -50%)`,
          }}
        >
          {content}
        </div>
      )
    }
    // Preset position: wrapper handles layout, inner panel is draggable.
    return (
      <div
        className={`pointer-events-none absolute z-20 flex px-4 py-3 ${
          contactOverlay.position === 'top'
            ? `inset-x-0 top-0 items-start justify-start ${presetBackdrop}`
            : contactOverlay.position === 'center'
              ? 'inset-0 items-center justify-center'
              : `inset-x-0 bottom-0 items-end justify-start ${presetBackdrop}`
        }`}
      >
        <div
          onPointerDown={handleContactPointerDown}
          className={`pointer-events-auto ${panelClass}`}
          style={panelStyle}
        >
          {content}
        </div>
      </div>
    )
  }


  // Stores durable public URLs (copied into MERGED_BUCKET at finalize time) so
  // the finalized card can play + download the exact audio that project used.
  type ProjectAudioTrack = { url: string; name: string }
  /** Full audio-mix settings captured at finalization so "Reopen for editing"
   *  restores the exact Final Film sound (ranges, timelines, volumes, mix mode).
   *  Every field is optional for backward compatibility with older snapshots. */
  type ProjectAudioSettings = {
    musicRange?: [number, number]
    musicTimeline?: [number, number]
    musicVolume?: number
    musicFadeInSec?: number
    musicFadeOutSec?: number
    voiceoverRange?: [number, number]
    voiceoverTimeline?: [number, number]
    voiceoverVolume?: number
    clipVolume?: number
    voiceoverClipVolume?: number
    soundtrackMode?: 'music-only' | 'mix'
  }
  type ProjectAudio = {
    music?: ProjectAudioTrack
    voiceover?: ProjectAudioTrack
    settings?: ProjectAudioSettings
  }
  const [projectAudio, setProjectAudio] = useState<Record<string, ProjectAudio>>({})
  const projectAudioKey = userId ? `project-audio:${userId}` : null
  useEffect(() => {
    if (!projectAudioKey) { setProjectAudio({}); return }
    try {
      const raw = window.localStorage.getItem(projectAudioKey)
      const obj = raw ? (JSON.parse(raw) as Record<string, ProjectAudio>) : {}
      setProjectAudio(obj && typeof obj === 'object' ? obj : {})
    } catch { setProjectAudio({}) }
  }, [projectAudioKey])
  const persistProjectAudio = useCallback((next: Record<string, ProjectAudio>) => {
    if (!projectAudioKey) return
    writeCompactedLibraryValue(window.localStorage, projectAudioKey, next)
  }, [projectAudioKey])

  // Persist a music/voiceover source into the public MERGED_BUCKET so it
  // survives refresh and project switches. Returns a durable public URL, or
  // null on failure. Reused by both Final Film finalize and Draft snapshots.
  const persistAudioToStorage = useCallback(
    async (src: string, kind: 'music' | 'voice', id: string): Promise<string | null> => {
      if (!userId) return null
      const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
        Promise.race([
          p,
          new Promise<T>((_, reject) =>
            setTimeout(() => reject(new Error('audio snapshot timed out')), ms),
          ),
        ])
      try {
        const resp = await withTimeout(fetch(src), 60_000)
        if (!resp.ok) throw new Error(`fetch ${resp.status}`)
        const blob = await withTimeout(resp.blob(), 60_000)
        const ct = (blob.type || 'audio/mpeg').toLowerCase()
        const ext = ct.includes('mpeg') || ct.includes('mp3') ? 'mp3'
          : ct.includes('wav') ? 'wav'
          : ct.includes('ogg') ? 'ogg'
          : ct.includes('webm') ? 'webm'
          : ct.includes('aac') ? 'aac'
          : ct.includes('m4a') || ct.includes('mp4') ? 'm4a'
          : 'mp3'
        const path = `${userId}/project-${kind}-${id}.${ext}`
        const up = await withTimeout(
          supabase.storage
            .from(MERGED_BUCKET)
            .upload(path, blob, { contentType: blob.type || 'audio/mpeg', upsert: true }),
          90_000,
        )
        if (up.error) throw new Error(up.error.message)
        return supabase.storage.from(MERGED_BUCKET).getPublicUrl(path).data.publicUrl ?? null
      } catch (err) {
        console.warn(`[audio-snapshot] ${kind} persist failed`, err)
        return null
      }
    },
    [userId],
  )


  // The in-progress workspace (clips + images that haven't been merged into a
  // Final Film yet) is auto-snapshotted into a Draft project so it survives
  // refresh / Start Over. One active draft id per user session; closes (is
  // cleared) when Final Film succeeds.
  const [draftEntries, setDraftEntries] = useState<JobDetail[]>([])
  const [draftSourceJobs, setDraftSourceJobs] = useState<Record<string, JobDetail[]>>({})
  const [draftSourceImages, setDraftSourceImages] = useState<Record<string, UserImageItem[]>>({})
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null)
  const draftEntriesKey = userId ? `draft-entries:${userId}` : null
  const draftSourceJobsKey = userId ? `draft-source-jobs:${userId}` : null
  const draftSourceImagesKey = userId ? `draft-source-images:${userId}` : null
  const activeDraftIdKey = userId ? `active-draft-id:${userId}` : null
  useEffect(() => {
    if (!draftEntriesKey) { setDraftEntries([]); return }
    try {
      const raw = window.localStorage.getItem(draftEntriesKey)
      const arr = raw ? (JSON.parse(raw) as JobDetail[]) : []
      setDraftEntries(Array.isArray(arr) ? arr : [])
    } catch { setDraftEntries([]) }
  }, [draftEntriesKey])
  useEffect(() => {
    if (!draftSourceJobsKey) { setDraftSourceJobs({}); return }
    try {
      const raw = window.localStorage.getItem(draftSourceJobsKey)
      const obj = raw ? (JSON.parse(raw) as Record<string, JobDetail[]>) : {}
      setDraftSourceJobs(obj && typeof obj === 'object' ? obj : {})
    } catch { setDraftSourceJobs({}) }
  }, [draftSourceJobsKey])
  useEffect(() => {
    if (!draftSourceImagesKey) { setDraftSourceImages({}); return }
    try {
      const raw = window.localStorage.getItem(draftSourceImagesKey)
      const obj = raw ? (JSON.parse(raw) as Record<string, UserImageItem[]>) : {}
      setDraftSourceImages(obj && typeof obj === 'object' ? obj : {})
    } catch { setDraftSourceImages({}) }
  }, [draftSourceImagesKey])
  useEffect(() => {
    if (!activeDraftIdKey) { setActiveDraftId(null); return }
    try {
      const raw = window.localStorage.getItem(activeDraftIdKey)
      setActiveDraftId(raw && typeof raw === 'string' ? raw : null)
    } catch { setActiveDraftId(null) }
  }, [activeDraftIdKey])
  function persistDraftEntries(next: JobDetail[]) {
    if (!draftEntriesKey) return
    writeCompactedLibraryValue(window.localStorage, draftEntriesKey, next)
  }
  function persistDraftSourceJobs(next: Record<string, JobDetail[]>) {
    if (!draftSourceJobsKey) return
    writeCompactedLibraryValue(window.localStorage, draftSourceJobsKey, next)
  }
  function persistDraftSourceImages(next: Record<string, UserImageItem[]>) {
    if (!draftSourceImagesKey) return
    writeCompactedLibraryValue(window.localStorage, draftSourceImagesKey, next)
  }
  function persistActiveDraftId(next: string | null) {
    if (!activeDraftIdKey) return
    try {
      if (next) window.localStorage.setItem(activeDraftIdKey, next)
      else window.localStorage.removeItem(activeDraftIdKey)
    } catch { /* ignore */ }
  }

  const recoveringImageDimensionsRef = useRef(new Set<string>())
  const recoverLegacyImageDimensions = useCallback(async (
    image: UserImageItem,
    measured: ImageDimensions,
  ) => {
    const dimensions = recoverableImageDimensions(
      image.width,
      image.height,
      measured.width,
      measured.height,
    )
    if (!dimensions || !userId || recoveringImageDimensionsRef.current.has(image.id)) return
    recoveringImageDimensionsRef.current.add(image.id)

    const { error } = await supabase
      .from('generator_user_images')
      .update(dimensions)
      .eq('id', image.id)
      .eq('user_id', userId)
    if (error) {
      recoveringImageDimensionsRef.current.delete(image.id)
      console.warn('[image-dimensions] legacy recovery failed', error)
      return
    }

    const updateItems = (items: UserImageItem[]): UserImageItem[] => {
      let changed = false
      const next = items.map((item) => {
        if (item.id !== image.id || validImageDimensions(item.width, item.height)) return item
        changed = true
        return { ...item, ...dimensions }
      })
      return changed ? next : items
    }
    const updateGroups = (
      groups: Record<string, UserImageItem[]>,
    ): Record<string, UserImageItem[]> => {
      let changed = false
      const next: Record<string, UserImageItem[]> = {}
      for (const [id, items] of Object.entries(groups)) {
        const updated = updateItems(items)
        if (updated !== items) changed = true
        next[id] = updated
      }
      return changed ? next : groups
    }

    setUserImages(updateItems)
    setProjectSourceImages((previous) => {
      const next = updateGroups(previous)
      if (next !== previous && projectSourceImagesKey) {
        writeCompactedLibraryValue(window.localStorage, projectSourceImagesKey, next)
      }
      return next
    })
    setDraftSourceImages((previous) => {
      const next = updateGroups(previous)
      if (next !== previous && draftSourceImagesKey) {
        writeCompactedLibraryValue(window.localStorage, draftSourceImagesKey, next)
      }
      return next
    })
  }, [draftSourceImagesKey, projectSourceImagesKey, userId])

  // Permanent ownership maps: every generated clip / uploaded image belongs to
  // EXACTLY one draft, stamped at creation time. Draft snapshots are derived
  // from these maps (not from "is it live in the workspace"), which is what
  // guarantees a clip can never leak into another draft project.
  const [jobDraftMap, setJobDraftMap] = useState<Record<string, string>>({})
  const [imageDraftMap, setImageDraftMap] = useState<Record<string, string>>({})
  const jobDraftMapKey = userId ? `job-draft-map:${userId}` : null
  const imageDraftMapKey = userId ? `image-draft-map:${userId}` : null
  useEffect(() => {
    if (!jobDraftMapKey) { setJobDraftMap({}); return }
    try {
      const raw = window.localStorage.getItem(jobDraftMapKey)
      const obj = raw ? (JSON.parse(raw) as Record<string, string>) : {}
      setJobDraftMap(obj && typeof obj === 'object' ? obj : {})
    } catch { setJobDraftMap({}) }
  }, [jobDraftMapKey])
  useEffect(() => {
    if (!imageDraftMapKey) { setImageDraftMap({}); return }
    try {
      const raw = window.localStorage.getItem(imageDraftMapKey)
      const obj = raw ? (JSON.parse(raw) as Record<string, string>) : {}
      setImageDraftMap(obj && typeof obj === 'object' ? obj : {})
    } catch { setImageDraftMap({}) }
  }, [imageDraftMapKey])
  function persistJobDraftMap(next: Record<string, string>) {
    if (!jobDraftMapKey) return
    try { window.localStorage.setItem(jobDraftMapKey, JSON.stringify(next)) } catch { /* ignore */ }
  }
  function persistImageDraftMap(next: Record<string, string>) {
    if (!imageDraftMapKey) return
    try { window.localStorage.setItem(imageDraftMapKey, JSON.stringify(next)) } catch { /* ignore */ }
  }

  // Ensure there is an active draft id; create + persist one if needed.
  // Returns the id to stamp newly-created clips/images with.
  const ensureActiveDraftIdRef = useRef<string | null>(null)
  ensureActiveDraftIdRef.current = activeDraftId
  function ensureActiveDraftId(): string {
    let did = ensureActiveDraftIdRef.current
    if (!did) {
      did = `draft-${secureRandomId()}`
      ensureActiveDraftIdRef.current = did
      setActiveDraftId(did)
      persistActiveDraftId(did)
    }
    return did
  }
  // The durable server-side group id is the bare uuid embedded in a
  // `draft-<uuid>` draft id. New sessions always use that format, so every
  // clip/image created together is stamped with the same uuid server-side and
  // regroups into ONE draft project after refresh / on any device.
  function draftGroupUuid(draftId: string | null | undefined): string | undefined {
    if (!draftId) return undefined
    const m = draftId.match(
      /^draft-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i,
    )
    return m ? m[1] : undefined
  }
  // Returns the active session's server group id (uuid), creating the active
  // draft if needed. Call right before createJob so the new clip is owned by
  // the same project as its siblings.
  function ensureActiveDraftGroupId(): string | undefined {
    return draftGroupUuid(ensureActiveDraftId())
  }
  // Canonical draft id form for a server group uuid. Equals the activeDraftId
  // that originally created the clips, so server + local grouping never clash.
  function draftIdForGroupUuid(uuid: string): string {
    return `draft-${uuid}`
  }
  function stampJobDraft(jobId: string, draftId: string) {
    setJobDraftMap((prev) => {
      if (prev[jobId] === draftId) return prev
      const next = { ...prev, [jobId]: draftId }
      persistJobDraftMap(next)
      return next
    })
  }
  function stampImageDraft(imageId: string, draftId: string) {
    setImageDraftMap((prev) => {
      if (prev[imageId] === draftId) return prev
      const next = { ...prev, [imageId]: draftId }
      persistImageDraftMap(next)
      return next
    })
  }


  // Film covers — one AI-generated cover image per draft/project scope.
  // Keyed by activeDraftId (or selectedProjectId for finalized projects).
  // Persisted to localStorage so covers survive refresh.
  const [coverImages, setCoverImages] = useState<Record<string, UserImageItem>>({})
  const coverImagesKey = userId ? `project-cover-images:${userId}` : null
  useEffect(() => {
    if (!coverImagesKey) { setCoverImages({}); return }
    try {
      const raw = window.localStorage.getItem(coverImagesKey)
      const obj = raw ? (JSON.parse(raw) as Record<string, UserImageItem>) : {}
      const safe = obj && typeof obj === 'object' ? { ...obj } : {}
      // Drop any legacy workspace-wide cover so it can't leak across projects.
      if ('__workspace__' in safe) {
        delete (safe as Record<string, UserImageItem>)['__workspace__']
        writeCompactedLibraryValue(window.localStorage, coverImagesKey, safe)
      }
      setCoverImages(safe)
    } catch { setCoverImages({}) }
  }, [coverImagesKey])
  function persistCoverImages(next: Record<string, UserImageItem>) {
    if (!coverImagesKey) return
    writeCompactedLibraryValue(window.localStorage, coverImagesKey, next)
  }
  // Per-project cover duration (seconds) — how long the cover is held at the
  // start of the Final Film. Persisted alongside coverImages.
  const DEFAULT_COVER_DURATION = 3
  const [coverDurations, setCoverDurations] = useState<Record<string, number>>({})
  const coverDurationsKey = userId ? `project-cover-durations:${userId}` : null
  useEffect(() => {
    if (!coverDurationsKey) { setCoverDurations({}); return }
    try {
      const raw = window.localStorage.getItem(coverDurationsKey)
      const obj = raw ? (JSON.parse(raw) as Record<string, number>) : {}
      setCoverDurations(obj && typeof obj === 'object' ? obj : {})
    } catch { setCoverDurations({}) }
  }, [coverDurationsKey])
  function persistCoverDurations(next: Record<string, number>) {
    if (!coverDurationsKey) return
    try { window.localStorage.setItem(coverDurationsKey, JSON.stringify(next)) } catch { /* ignore */ }
  }

  // Dialog mode: 'frame' stages the AI image as a Start frame for image-to-video;
  // 'cover' pins it as the film cover at the top of Pending.
  const [aiDialogMode, setAiDialogMode] = useState<'frame' | 'cover'>('frame')


  // Tombstone set: draft ids (and the underlying clip/image ids they wrap)
  // that the user explicitly deleted. The backfill effect skips anything in
  // this set so deletion survives refresh.
  const [deletedDraftIds, setDeletedDraftIds] = useState<Set<string>>(new Set())
  const deletedDraftIdsKey = userId ? `deleted-draft-ids:${userId}` : null
  useEffect(() => {
    if (!deletedDraftIdsKey) { setDeletedDraftIds(new Set()); return }
    try {
      const raw = window.localStorage.getItem(deletedDraftIdsKey)
      const arr = raw ? (JSON.parse(raw) as string[]) : []
      setDeletedDraftIds(new Set(Array.isArray(arr) ? arr : []))
    } catch { setDeletedDraftIds(new Set()) }
  }, [deletedDraftIdsKey])
  function persistDeletedDraftIds(next: Set<string>) {
    if (!deletedDraftIdsKey) return
    try { window.localStorage.setItem(deletedDraftIdsKey, JSON.stringify(Array.from(next))) } catch { /* ignore */ }
  }


  // Image ids hidden from the default workspace HISTORY/clip strip after
  // Final Film / Start Over. Parallels `workspaceHiddenJobIds` for images.
  const [workspaceHiddenImageIds, setWorkspaceHiddenImageIds] = useState<Set<string>>(new Set())
  const workspaceHiddenImageIdsKey = userId ? `workspace-hidden-images:${userId}` : null
  useEffect(() => {
    if (!workspaceHiddenImageIdsKey) { setWorkspaceHiddenImageIds(new Set()); return }
    try {
      const raw = window.localStorage.getItem(workspaceHiddenImageIdsKey)
      const arr = raw ? (JSON.parse(raw) as string[]) : []
      setWorkspaceHiddenImageIds(new Set(Array.isArray(arr) ? arr : []))
    } catch { setWorkspaceHiddenImageIds(new Set()) }
  }, [workspaceHiddenImageIdsKey])
  function persistWorkspaceHiddenImageIds(next: Set<string>) {
    if (!workspaceHiddenImageIdsKey) return
    try {
      window.localStorage.setItem(workspaceHiddenImageIdsKey, JSON.stringify(Array.from(next)))
    } catch { /* ignore */ }
  }

  // ---- Active workspace manifest ----
  // The single source of truth for what belongs in the *current* loose
  // workspace. Any job/image NOT in this manifest and NOT claimed by a
  // Library project snapshot is considered orphan and gets permanently
  // deleted server-side on hydrate. This is the rule the user explicitly
  // mandated: nothing is ever stored in the workspace unless it belongs to
  // the active project, and Final Film moves things into Library snapshots.
  const activeJobIdsKey = userId ? `workspace-active-jobs:${userId}` : null
  const activeImageIdsKey = userId ? `workspace-active-images:${userId}` : null
  const [activeJobIds, setActiveJobIds] = useState<Set<string>>(new Set())
  const [activeImageIds, setActiveImageIds] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (!activeJobIdsKey) { setActiveJobIds(new Set()); return }
    try {
      const raw = window.localStorage.getItem(activeJobIdsKey)
      const arr = raw ? (JSON.parse(raw) as string[]) : []
      setActiveJobIds(new Set(Array.isArray(arr) ? arr : []))
    } catch { setActiveJobIds(new Set()) }
  }, [activeJobIdsKey])
  useEffect(() => {
    if (!activeImageIdsKey) { setActiveImageIds(new Set()); return }
    try {
      const raw = window.localStorage.getItem(activeImageIdsKey)
      const arr = raw ? (JSON.parse(raw) as string[]) : []
      setActiveImageIds(new Set(Array.isArray(arr) ? arr : []))
    } catch { setActiveImageIds(new Set()) }
  }, [activeImageIdsKey])
  const persistActiveJobIds = useCallback((next: Set<string>) => {
    if (!activeJobIdsKey) return
    try { window.localStorage.setItem(activeJobIdsKey, JSON.stringify(Array.from(next))) } catch { /* ignore */ }
  }, [activeJobIdsKey])
  function persistActiveImageIds(next: Set<string>) {
    if (!activeImageIdsKey) return
    try { window.localStorage.setItem(activeImageIdsKey, JSON.stringify(Array.from(next))) } catch { /* ignore */ }
  }
  function markActiveJob(id: string) {
    setActiveJobIds((curr) => {
      if (curr.has(id)) return curr
      const next = new Set(curr); next.add(id); persistActiveJobIds(next); return next
    })
  }
  const unmarkActiveJobs = useCallback((ids: Iterable<string>) => {
    setActiveJobIds((curr) => {
      const next = new Set(curr); let changed = false
      for (const id of ids) { if (next.delete(id)) changed = true }
      if (!changed) return curr
      persistActiveJobIds(next); return next
    })
  }, [persistActiveJobIds])
  function markActiveImage(id: string) {
    setActiveImageIds((curr) => {
      if (curr.has(id)) return curr
      const next = new Set(curr); next.add(id); persistActiveImageIds(next); return next
    })
  }
  function unmarkActiveImages(ids: Iterable<string>) {
    setActiveImageIds((curr) => {
      const next = new Set(curr); let changed = false
      for (const id of ids) { if (next.delete(id)) changed = true }
      if (!changed) return curr
      persistActiveImageIds(next); return next
    })
  }

  // Creation-site helpers: stamp a brand-new clip / image to the current
  // active draft (creating one if needed) AND mark it active. Use these at
  // generation sites so each new film's clips are permanently owned by one
  // draft. Do NOT use for hydration/restore of existing jobs.
  function markNewClip(id: string) {
    const did = ensureActiveDraftId()
    stampJobDraft(id, did)
    markActiveJob(id)
  }
  // Synchronous local models (Wan 2.1 / LTX) return status "completed" straight
  // from createJob, but the seeded card has video: null. Fetch the full detail
  // immediately so the preview shows the rendered clip without waiting for the
  // polling loop (or a page reload). Failures are harmless — polling will retry.
  function hydrateIfComplete(result: CreateJobResult) {
    if (result.status !== 'completed') return
    void jobOrchestratorGateway
      .getJob(result.jobId)
      .then((detail) => {
        setGeneratedVideos((curr) => mergeJob(curr, detail))
      })
      .catch(() => {})
  }
  function markNewImage(id: string) {
    const did = ensureActiveDraftId()
    stampImageDraft(id, did)
    markActiveImage(id)
  }
  // A derived clip (regenerate / video-to-video) belongs to the SAME draft as
  // its source clip, so it stays inside the same film instead of leaking into
  // the current active draft. Falls back to the active draft when the source
  // has no mapping yet.
  function markDerivedClip(sourceId: string, newId: string) {
    const did = jobDraftMap[sourceId] ?? ensureActiveDraftId()
    stampJobDraft(newId, did)
    markActiveJob(newId)
  }



  // When set, HISTORY is filtered to show only the source clips of this
  // Library project. Cleared by Start Over or by the inline "Clear" button.
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)

  // One product identity per project/draft. Keeping the full approved view set
  // here prevents both cross-project leakage and the old single-angle collapse.
  const [projectProductIdentities, setProjectProductIdentities] = useState<Record<string, ProjectProduct>>({})
  const projectProductIdentitiesKey = userId ? `project-product-identities:${userId}` : null
  const productIdentityScopeId = selectedProjectId ?? activeDraftId
  const touchedProductScopes = useRef(new Set<string>())
  const editedProductDescriptions = useRef(new Map<string, string | null>())
  const currentProductIdentitiesKey = useRef(projectProductIdentitiesKey)
  currentProductIdentitiesKey.current = projectProductIdentitiesKey
  useEffect(() => {
    let cancelled = false
    touchedProductScopes.current = new Set()
    editedProductDescriptions.current = new Map()
    setProjectProductIdentities({})
    if (!projectProductIdentitiesKey) return
    void (async () => {
      try {
        const raw = window.localStorage.getItem(projectProductIdentitiesKey)
        const parsed = raw ? JSON.parse(raw) as Record<string, ProjectProduct> : {}
        const entries = await Promise.all(Object.entries(parsed && typeof parsed === 'object' ? parsed : {})
          .map(async ([id, product]) => {
            if (!product || typeof product.url !== 'string') return null
            const restored = await refreshProductIdentity({
              ...product,
              category: product.category ?? 'legacy',
              urls: Array.isArray(product.urls) ? product.urls.filter((url) => typeof url === 'string') : [],
            }, signStorageUrl)
            return restored ? [id, restored] as const : null
          }))
        if (!cancelled) setProjectProductIdentities((current) => mergeRestoredProductIdentities(
          applyProductDescriptionUpdates(
            Object.fromEntries(entries.filter((entry) => entry !== null)), editedProductDescriptions.current,
          ), current, touchedProductScopes.current,
        ))
      } catch {
        if (!cancelled) setProjectProductIdentities({})
      }
    })()
    return () => { cancelled = true }
  }, [projectProductIdentitiesKey, signStorageUrl])
  function assignProductToCurrentProject(product: ProjectProduct) {
    const scopeId = productIdentityScopeId ?? ensureActiveDraftId()
    const normalized: ProjectProduct = {
      ...product,
      urls: approvedProductViewUrls(product.url, product.urls),
    }
    touchedProductScopes.current.add(scopeId)
    if (projectProductIdentitiesKey) {
      try { persistProjectProductIdentity(window.localStorage, projectProductIdentitiesKey, scopeId, normalized) } catch { /* Storage may be unavailable. */ }
    }
    setSelectedProduct(normalized)
    setProjectProductIdentities((current) => ({ ...current, [scopeId]: normalized }))
  }
  function clearProductFromCurrentProject() {
    setSelectedProduct(null)
    if (!productIdentityScopeId) return
    touchedProductScopes.current.add(productIdentityScopeId)
    if (projectProductIdentitiesKey) {
      try { persistProjectProductIdentity(window.localStorage, projectProductIdentitiesKey, productIdentityScopeId, null) } catch { /* Storage may be unavailable. */ }
    }
    setProjectProductIdentities((current) => {
      const { [productIdentityScopeId]: _removed, ...next } = current
      return next
    })
  }
  useEffect(() => {
    setSelectedProduct(activeProjectProductIdentity(projectProductIdentities, productIdentityScopeId))
  }, [projectProductIdentities, productIdentityScopeId])

  // A finalized "Final video" project is open when a project is selected and
  // its id is NOT a draft. Such projects are READ-ONLY: the user may watch,
  // download, and delete them, but cannot edit/resume/extend them.
  const isReadOnlyProject = !!selectedProjectId && !selectedProjectId.startsWith('draft-')

  // Keep each workspace/project/draft order isolated. Persisting by scope
  // prevents a project reorder from scrambling the bare workspace while still
  // making drag-and-drop survive a reload.
  const manualOrderScope = selectedProjectId ?? activeDraftId ?? 'workspace'
  // All scopes live inside ONE per-user map key (`manual-card-order:${userId}`)
  // so the library sync layer — which only snapshots exact `${prefix}:${userId}`
  // keys (see libraryState.ts TRACKED_PREFIXES) — hydrates and pushes card
  // ordering across browsers/devices. Per-scope keys
  // (`manual-card-order:${userId}:${scope}`) were never tracked and silently
  // lost ordering on other devices; they are lazily migrated on first read.
  const manualOrderStoreKey = userId ? `manual-card-order:${userId}` : null
  // Opaque token identifying the loaded (store key, scope) pair; used only for
  // the ready-guard below, never as a storage key.
  const manualOrderScopeToken = manualOrderStoreKey ? `${manualOrderStoreKey}::${manualOrderScope}` : null
  useEffect(() => {
    setManualOrderReadyKey(null)
    if (!manualOrderStoreKey || !userId) {
      setManualOrder(null)
      return
    }
    const map = readManualOrderMap(manualOrderStoreKey)
    let order: string[] | null = map[manualOrderScope] ?? null
    if (order == null) {
      // One-time lazy migration from the legacy per-scope key format which the
      // sync layer never tracked.
      try {
        const legacyRaw = window.localStorage.getItem(`${manualOrderStoreKey}:${manualOrderScope}`)
        if (legacyRaw != null) {
          const legacy = JSON.parse(legacyRaw) as unknown
          if (Array.isArray(legacy) && legacy.every((id) => typeof id === 'string')) {
            order = legacy
            map[manualOrderScope] = legacy
            window.localStorage.setItem(manualOrderStoreKey, JSON.stringify(map))
          }
          window.localStorage.removeItem(`${manualOrderStoreKey}:${manualOrderScope}`)
        }
      } catch { /* Migration best-effort only. */ }
    }
    setManualOrder(order)
    setManualOrderReadyKey(`${manualOrderStoreKey}::${manualOrderScope}`)
  }, [manualOrderStoreKey, manualOrderScope, userId])
  useEffect(() => {
    if (!manualOrderStoreKey || manualOrderScopeToken == null || manualOrderReadyKey !== manualOrderScopeToken) return
    try {
      const map = readManualOrderMap(manualOrderStoreKey)
      if (manualOrder) map[manualOrderScope] = manualOrder
      else delete map[manualOrderScope]
      window.localStorage.setItem(manualOrderStoreKey, JSON.stringify(map))
    } catch { /* Storage may be unavailable. */ }
  }, [manualOrder, manualOrderStoreKey, manualOrderScope, manualOrderScopeToken, manualOrderReadyKey])
  const effectiveManualOrder = manualOrderReadyKey != null && manualOrderReadyKey === manualOrderScopeToken ? manualOrder : null

  // Stable key for the current generation chain — used to persist/restore the
  // Continuity Mode state and scene memory per project chain.
  const continuityChainKey = selectedProjectId ?? activeDraftId ?? 'pending'
  // Reload continuity state whenever the active chain changes. Character usage
  // is intentionally NOT re-hydrated from continuity: the visible Add/Character
  // button is the only authority for whether character identity is applied.
  useEffect(() => {
    const loaded = loadContinuity(continuityChainKey)
    if (loaded.characterRef) {
      const cleaned = { ...loaded, characterRef: null }
      setContinuity(cleaned)
      saveContinuity(continuityChainKey, cleaned)
    } else {
      setContinuity(loaded)
    }
    setSelectedCharacter(null)
  }, [continuityChainKey])
  // Persist + update helper.
  const updateContinuity = useCallback(
    (patch: Partial<ContinuityState>) => {
      setContinuity((prev) => {
        const next = { ...prev, ...patch, memory: { ...prev.memory, ...(patch.memory ?? {}) } }
        saveContinuity(continuityChainKey, next)
        return next
      })
    },
    [continuityChainKey],
  )

  // Persist selectedProjectId + preview state per-user across refreshes so
  // a hard reload re-opens the same Final Film the user was viewing.
  const selectedProjectKey = userId ? `selected-project:${userId}` : null
  const previewStateKey = userId ? `preview-state:${userId}` : null
  useEffect(() => {
    if (!selectedProjectKey) return
    try {
      const raw = window.localStorage.getItem(selectedProjectKey)
      if (raw) setSelectedProjectId(raw)
    } catch { /* ignore */ }
  }, [selectedProjectKey])
  useEffect(() => {
    if (!selectedProjectKey) return
    try {
      if (selectedProjectId) window.localStorage.setItem(selectedProjectKey, selectedProjectId)
      else window.localStorage.removeItem(selectedProjectKey)
    } catch { /* ignore */ }
  }, [selectedProjectKey, selectedProjectId])
  useEffect(() => {
    if (!previewStateKey) return
    try {
      const raw = window.localStorage.getItem(previewStateKey)
      if (!raw) return
      const parsed = JSON.parse(raw) as { id?: string | null; dismissed?: boolean }
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.id === 'string') setPreviewVideoId(parsed.id)
        if (typeof parsed.dismissed === 'boolean') setPreviewDismissed(parsed.dismissed)
      }
    } catch { /* ignore */ }
  }, [previewStateKey])
  useEffect(() => {
    if (!previewStateKey) return
    try {
      window.localStorage.setItem(
        previewStateKey,
        JSON.stringify({ id: previewVideoId, dismissed: previewDismissed }),
      )
    } catch { /* ignore */ }
  }, [previewStateKey, previewVideoId, previewDismissed])

  // Revoke object URLs on unmount.
  useEffect(() => {
    return () => {
      for (const e of Object.values(editedClips)) {
        try { URL.revokeObjectURL(e.url) } catch { /* noop */ }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const getCardVideoSrc = (id: string, fallback: string | null | undefined): string | undefined => {
    const edited = editedClips[id]?.url
    return edited ?? fallback ?? undefined
  }

  // Capture a single still frame from a video Blob and return it as a compact
  // JPEG data URL. Used to persist a durable poster for Final Film library
  // cards so the preview keeps showing even if the heavy merged video file
  // later becomes unavailable in storage. Resolves to null on any failure.
  const captureVideoPoster = (blob: Blob): Promise<string | null> => {
    return new Promise((resolve) => {
      let url: string | null = null
      let settled = false
      const finish = (val: string | null) => {
        if (settled) return
        settled = true
        try { if (url) URL.revokeObjectURL(url) } catch { /* ignore */ }
        resolve(val)
      }
      try {
        url = URL.createObjectURL(blob)
        const video = document.createElement('video')
        video.muted = true
        video.preload = 'metadata'
        video.crossOrigin = 'anonymous'
        video.src = url
        const draw = () => {
          try {
            const w = video.videoWidth
            const h = video.videoHeight
            if (!w || !h) { finish(null); return }
            const maxW = 640
            const scale = Math.min(1, maxW / w)
            const canvas = document.createElement('canvas')
            canvas.width = Math.round(w * scale)
            canvas.height = Math.round(h * scale)
            const ctx = canvas.getContext('2d')
            if (!ctx) { finish(null); return }
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
            finish(canvas.toDataURL('image/jpeg', 0.7))
          } catch {
            finish(null)
          }
        }
        video.onloadedmetadata = () => {
          const dur = Number.isFinite(video.duration) ? video.duration : 0
          const target = dur > 0 ? Math.min(1, Math.max(0, dur - 0.05)) : 0.05
          try { video.currentTime = target } catch { /* ignore */ }
        }
        video.onseeked = () => { draw() }
        video.onerror = () => finish(null)
        // Safety timeout so we never block the finalize flow.
        setTimeout(() => finish(null), 8000)
      } catch {
        finish(null)
      }
    })
  }


  // Resolve a CORS-safe URL for the trim dialog whenever it opens.
  useEffect(() => {
    let cancelled = false
    if (!trimmingJobId) {
      setTrimSrc(null)
      return
    }
    const edited = editedClips[trimmingJobId]?.url
    if (edited) {
      setTrimSrc(edited)
      return
    }
    // Look across every snapshot source we render cards from, not just
    // visibleVideos, so Trim works on project/draft snapshot cards too.
    const findById = (id: string): JobDetail | undefined => {
      const live = generatedVideos.find((v) => v.id === id)
      if (live) return live
      const merged = mergedEntries.find((v) => v.id === id)
      if (merged) return merged
      for (const arr of Object.values(projectSourceJobs)) {
        const hit = arr.find((v) => v.id === id)
        if (hit) return hit
      }
      for (const arr of Object.values(draftSourceJobs)) {
        const hit = arr.find((v) => v.id === id)
        if (hit) return hit
      }
      return librarySavedJobs[id]
    }
    const job = findById(trimmingJobId)
    const raw = job?.video?.storage_path
    if (!raw) {
      setTrimSrc(null)
      return
    }
    setTrimSrc(null)
    proxiedVideoUrl(raw)
      .then((u) => { if (!cancelled) setTrimSrc(u) })
      .catch(() => { if (!cancelled) setTrimSrc(raw) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimmingJobId])

  // Resolve a CORS-safe URL for the Video-to-Video dialog. Same lookup as Trim.
  useEffect(() => {
    let cancelled = false
    if (!v2vJobId) {
      setV2vSrc(null)
      return
    }
    const edited = editedClips[v2vJobId]?.url
    if (edited) {
      setV2vSrc(edited)
      return
    }
    const findById = (id: string): JobDetail | undefined => {
      const live = generatedVideos.find((v) => v.id === id)
      if (live) return live
      const merged = mergedEntries.find((v) => v.id === id)
      if (merged) return merged
      for (const arr of Object.values(projectSourceJobs)) {
        const hit = arr.find((v) => v.id === id)
        if (hit) return hit
      }
      for (const arr of Object.values(draftSourceJobs)) {
        const hit = arr.find((v) => v.id === id)
        if (hit) return hit
      }
      return librarySavedJobs[id]
    }
    const job = findById(v2vJobId)
    const raw = job?.video?.storage_path
    if (!raw) {
      setV2vSrc(null)
      return
    }
    setV2vSrc(null)
    proxiedVideoUrl(raw)
      .then((u) => { if (!cancelled) setV2vSrc(u) })
      .catch(() => { if (!cancelled) setV2vSrc(raw) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v2vJobId])

  const applyTrimToCard = (jobId: string) => async (
    blob: Blob,
    newDuration: number,
    ext: 'mp4' | 'webm' = 'mp4',
  ) => {
    // 1) Show the trimmed result instantly via a local blob URL.
    const localUrl = URL.createObjectURL(blob)
    setEditedClips((prev) => {
      const old = prev[jobId]
      if (old) {
        try { URL.revokeObjectURL(old.url) } catch { /* noop */ }
      }
      return { ...prev, [jobId]: { url: localUrl, duration: newDuration } }
    })

    // 2) Persist the trimmed file AND make it the card's real asset
    //    server-side so Final Film stitches the edited file, not the original.
    if (!userId) return
    // Hard timeout so a hung upload / edge call can never leave the dialog
    // stuck on "Saving…" forever. The user will see a real error instead.
    const withTimeout = async <T,>(p: Promise<T>, ms: number, label: string): Promise<T> => {
      let timer: ReturnType<typeof setTimeout> | null = null
      try {
        return await Promise.race([
          p,
          new Promise<T>((_, reject) => {
            timer = setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`)), ms)
          }),
        ])
      } finally {
        if (timer) clearTimeout(timer)
      }
    }
    try {
      const contentType = ext === 'webm' ? 'video/webm' : 'video/mp4'
      const path = `${userId}/edited-${jobId}-${Date.now()}.${ext}`
      const up = await withTimeout(
        supabase.storage.from(MERGED_BUCKET).upload(path, blob, { contentType, upsert: false }),
        90_000,
        'Upload',
      )
      if (up.error) throw new Error(up.error.message)
      const { data } = supabase.storage.from(MERGED_BUCKET).getPublicUrl(path)
      const publicUrl = data.publicUrl

      // Replace the asset row in the backend. Look the job up across every
      // snapshot source so this works for project/draft cards too.
      const job =
        generatedVideos.find((j) => j.id === jobId) ??
        mergedEntries.find((j) => j.id === jobId) ??
        Object.values(projectSourceJobs).flat().find((j) => j.id === jobId) ??
        Object.values(draftSourceJobs).flat().find((j) => j.id === jobId) ??
        librarySavedJobs[jobId]
      const aspect = job?.video?.aspect_ratio ?? undefined
      const updated = await withTimeout(
        jobOrchestratorGateway.updateEditedVideo({
          jobId,
          storagePath: publicUrl,
          durationSeconds: Math.round(newDuration),
          aspectRatio: aspect,
        }),
        60_000,
        'Save',
      )
      setGeneratedVideos((current) => mergeJob(current, updated))

      // Mark this card as "applied" so Final Film uses it.
      setEditedJobIds((prev) => {
        if (prev.has(jobId)) return prev
        const next = new Set(prev)
        next.add(jobId)
        persistEditedJobIds(next)
        return next
      })
    } catch (err) {
      console.error('[applyTrimToCard] persist failed', err)
      const msg = err instanceof Error ? err.message : 'Apply changes failed'
      setVideoColumnMessage(`Could not apply changes: ${msg}`)
      // Re-throw so the dialog leaves its busy state and shows the error
      // instead of appearing to hang on 100%.
      throw err instanceof Error ? err : new Error(msg)
    }
  }
  const [transitions, setTransitions] = useState<Record<string, TransitionSpec>>({})
  const [mergedEntries, setMergedEntries] = useState<JobDetail[]>([])
  const [isMerging, setIsMerging] = useState(false)
  const [mergeProgress, setMergeProgress] = useState<number>(0)
  const [mergeStage, setMergeStage] = useState<
    'recording' | 'encoding' | 'uploading' | 'finalizing' | null
  >(null)
  const mergeAbortRef = useRef<AbortController | null>(null)
  // One-button "prompt + duration → auto multi-scene film" is running. Blocks a
  // second run and disables the composer's Make Full Film button while active.
  const [isAutoFilming, setIsAutoFilming] = useState(false)
  // Gated "Make Full Film" review wizard: prompt → scenario review → per-scene
  // preview images (each regenerable) → explicit approval → render. Nothing
  // renders until the user approves in this flow.
  const [isMakeFilmWizardOpen, setIsMakeFilmWizardOpen] = useState(false)
  // Transient preview of the latest Final Film output. Lives only in memory:
  // never added to Pending, Library, or History. Cleared on Start Over.
  const [lastMergedPreview, setLastMergedPreview] = useState<
    { url: string; ratio: Ratio; clipCount: number } | null
  >(null)
  // --- Background music for the Final Film ---
  const [musicName, setMusicName] = useState<string | null>(null)
  const [musicUrl, setMusicUrl] = useState<string | null>(null)
  const [musicDuration, setMusicDuration] = useState<number>(0)
  const [musicRange, setMusicRange] = useState<[number, number]>([0, 0])
  // Placement of the music on the video timeline [start, end] in seconds.
  const [musicTimeline, setMusicTimeline] = useState<[number, number]>([0, 0])
  const [soundtrackMode, setSoundtrackMode] = useState<'music-only' | 'mix'>('mix')
  const [clipVolume, setClipVolume] = useState<number>(1)
  const [musicVolume, setMusicVolume] = useState<number>(1)
  const [musicFadeInSec, setMusicFadeInSec] = useState<number>(0)
  const [musicFadeOutSec, setMusicFadeOutSec] = useState<number>(0)
  const [isMusicDialogOpen, setIsMusicDialogOpen] = useState(false)
  const [isMusicSourceOpen, setIsMusicSourceOpen] = useState(false)
  const [isVoiceoverOpen, setIsVoiceoverOpen] = useState(false)
  // Bumped on Start Over / workspace reset to clear VoiceoverDialog's transient
  // state (text, generated audio, translation) without touching durable data.
  const [voiceoverResetKey, setVoiceoverResetKey] = useState(0)
  // Saved products live in `archiveProductImages`, which is normally filled when
  // the Archive dialog opens. Users often open Voiceover → Product narration
  // directly, so load them on demand when the Voiceover dialog opens.
  useEffect(() => {
    if (isVoiceoverOpen) {
      void loadProductImages()
    }
  }, [isVoiceoverOpen, loadProductImages])

  useEffect(() => {
    if (isAiImageDialogOpen) {
      void loadProductImages()
    }
  }, [isAiImageDialogOpen, loadProductImages])


  
  const [isReframeOpen, setIsReframeOpen] = useState(false)
  const [voiceoverUrl, setVoiceoverUrl] = useState<string | null>(null)
  const [voiceoverName, setVoiceoverName] = useState<string | null>(null)
  const [voiceoverVolume, setVoiceoverVolume] = useState<number>(1)
  const [voiceoverClipVolume, setVoiceoverClipVolume] = useState<number>(0.3)
  const [voiceoverDuration, setVoiceoverDuration] = useState<number>(0)
  // Source window inside the voiceover file [start, end] in seconds.
  const [voiceoverRange, setVoiceoverRange] = useState<[number, number]>([0, 0])
  // Placement of the voiceover on the video timeline [start, end] in seconds.
  const [voiceoverTimeline, setVoiceoverTimeline] = useState<[number, number]>([0, 0])
  const voiceoverWaveformRef = useRef<SoundtrackWaveformHandle | null>(null)
  const musicFileInputRef = useRef<HTMLInputElement | null>(null)
  const musicPreviewAudioRef = useRef<HTMLAudioElement | null>(null)
  const musicWaveformRef = useRef<SoundtrackWaveformHandle | null>(null)
  const uploadVideoInputRef = useRef<HTMLInputElement | null>(null)
  const [isUploadingVideo, setIsUploadingVideo] = useState(false)
  const [pendingEndAppends, setPendingEndAppends] = useState<Record<string, string>>({})
  const [pendingStartPrepends, setPendingStartPrepends] = useState<Record<string, string>>({})
  const processingEndAppendRef = useRef<Set<string>>(new Set())
  const processingStartPrependRef = useRef<Set<string>>(new Set())

  // Per-draft snapshot of the music/voiceover currently applied. Persists the
  // active draft's audio into durable storage (and projectAudio) so it is NOT
  // lost on refresh, when switching to another draft, or on Start Over.
  const draftAudioSnapshotRef = useRef<Record<string, { music?: string; voice?: string }>>({})
  useEffect(() => {
    if (!userId || !activeDraftId) return
    const draftId = activeDraftId
    if (!musicUrl && !voiceoverUrl) return
    const seen = draftAudioSnapshotRef.current[draftId] ?? {}
    const needMusic = Boolean(musicUrl) && seen.music !== musicUrl
    const needVoice = Boolean(voiceoverUrl) && seen.voice !== voiceoverUrl
    if (!needMusic && !needVoice) return
    let cancelled = false
    const timer = setTimeout(async () => {
      const musicSnap = needMusic && musicUrl
        ? await persistAudioToStorage(musicUrl, 'music', draftId)
        : null
      const voiceSnap = needVoice && voiceoverUrl
        ? await persistAudioToStorage(voiceoverUrl, 'voice', draftId)
        : null
      if (cancelled) return
      draftAudioSnapshotRef.current[draftId] = {
        music: musicUrl ?? seen.music,
        voice: voiceoverUrl ?? seen.voice,
      }
      if (!musicSnap && !voiceSnap) return
      setProjectAudio((prev) => {
        const entry: ProjectAudio = { ...(prev[draftId] ?? {}) }
        if (musicSnap) entry.music = { url: musicSnap, name: musicName ?? 'Music' }
        if (voiceSnap) entry.voiceover = { url: voiceSnap, name: voiceoverName ?? 'Voiceover' }
        const next = { ...prev, [draftId]: entry }
        persistProjectAudio(next)
        return next
      })
    }, 1200)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [userId, activeDraftId, musicUrl, voiceoverUrl, musicName, voiceoverName, persistAudioToStorage, persistProjectAudio])

  useEffect(() => {
    setPendingEndAppends({})
  }, [pendingEndAppendsKey])

  const persistPendingEndAppends = useCallback((next: Record<string, string>) => {
    if (!pendingEndAppendsKey) return
    try {
      writeCompactedLibraryValue(window.localStorage, pendingEndAppendsKey, next)
    } catch { /* ignore */ }
  }, [pendingEndAppendsKey])

  useEffect(() => {
    setPendingStartPrepends({})
  }, [pendingStartPrependsKey])

  const persistPendingStartPrepends = useCallback((next: Record<string, string>) => {
    if (!pendingStartPrependsKey) return
    try {
      writeCompactedLibraryValue(window.localStorage, pendingStartPrependsKey, next)
    } catch { /* ignore */ }
  }, [pendingStartPrependsKey])

  // Legacy local "hide" set is no longer used — deletes are now real and
  // server-authoritative. Purge any leftover key from previous versions.
  useEffect(() => {
    if (!legacyDeletedKey) return
    try { window.localStorage.removeItem(legacyDeletedKey) } catch { /* ignore */ }
  }, [legacyDeletedKey])

  useEffect(() => {
    // Library Final Film entries must persist across reloads.
    if (!mergedStorageKey) { setMergedEntries([]); return }
    try {
      const raw = window.localStorage.getItem(mergedStorageKey)
      const arr = raw ? (JSON.parse(raw) as JobDetail[]) : []
      setMergedEntries(Array.isArray(arr) ? arr : [])
    } catch { setMergedEntries([]) }
  }, [mergedStorageKey])

  function persistMerged(next: JobDetail[]) {
    if (!mergedStorageKey) return
    writeCompactedLibraryValue(window.localStorage, mergedStorageKey, next)
  }

  // Prune dangling ids in approvedIds that have no backing entry in either
  // mergedEntries or librarySavedJobs. Keeps the Library badge truthful and
  // prevents ghost cards across releases.
  useEffect(() => {
    if (!approvedStorageKey) return
    if (approvedIds.size === 0) return
    const known = new Set<string>()
    for (const j of mergedEntries) known.add(j.id)
    for (const id of Object.keys(librarySavedJobs)) known.add(id)
    let changed = false
    const next = new Set<string>()
    for (const id of approvedIds) {
      if (known.has(id)) {
        next.add(id)
      } else {
        changed = true
      }
    }
    if (!changed) return
    setApprovedIds(next)
    try {
      window.localStorage.setItem(approvedStorageKey, JSON.stringify(Array.from(next)))
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [approvedStorageKey, mergedEntries, librarySavedJobs])

  // ---- Library bulk selection (Drafts / Final videos) ----
  const [draftSelectMode, setDraftSelectMode] = useState(false)
  const [selectedDraftIds, setSelectedDraftIds] = useState<Set<string>>(new Set())
  const [finalSelectMode, setFinalSelectMode] = useState(false)
  const [selectedFinalIds, setSelectedFinalIds] = useState<Set<string>>(new Set())

  function toggleSelectId(variant: 'final' | 'draft', id: string) {
    const setIds = variant === 'final' ? setSelectedFinalIds : setSelectedDraftIds
    setIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function bulkDeleteSelected(variant: 'final' | 'draft') {
    const ids = Array.from(variant === 'final' ? selectedFinalIds : selectedDraftIds)
    if (ids.length === 0) return
    const label = variant === 'final' ? 'final video' : 'draft'
    const confirmMsg = `Delete ${ids.length} selected ${label}${ids.length === 1 ? '' : 's'} permanently?`
    if (typeof window !== 'undefined' && !window.confirm(confirmMsg)) return
    for (const id of ids) {
      await deleteCardConfirmed(id)
    }
    if (variant === 'final') {
      setSelectedFinalIds(new Set())
      setFinalSelectMode(false)
    } else {
      setSelectedDraftIds(new Set())
      setDraftSelectMode(false)
    }
  }

  async function deleteCard(jobId: string) {
    const confirmMsg = jobId.startsWith('draft-')
      ? 'Delete this draft and all its clips permanently?'
      : 'Delete this video card permanently?'
    if (typeof window !== 'undefined' && !window.confirm(confirmMsg)) return
    await deleteCardConfirmed(jobId)
  }

  async function deleteCardConfirmed(jobId: string) {
    if (refuseIfShared(jobId)) return

    // Draft project card: permanently delete the underlying clips/images
    // server-side, then drop the local snapshot, and tombstone the ids so
    // the backfill effect doesn't bring them back on refresh.
    if (jobId.startsWith('draft-')) {
      const clipIds = (draftSourceJobs[jobId] ?? []).map((c) => c.id)
      const imageIds = (draftSourceImages[jobId] ?? []).map((i) => i.id)

      // Tombstone first so the backfill never re-creates these while we
      // wait for the server deletes to finish.
      setDeletedDraftIds((prev) => {
        const next = new Set(prev)
        next.add(jobId)
        for (const id of clipIds) next.add(id)
        for (const id of imageIds) next.add(id)
        persistDeletedDraftIds(next)
        return next
      })

      // Drop local snapshots immediately.
      setDraftEntries((prev) => {
        if (!prev.some((d) => d.id === jobId)) return prev
        const next = prev.filter((d) => d.id !== jobId)
        persistDraftEntries(next)
        return next
      })
      setDraftSourceJobs((prev) => {
        if (!(jobId in prev)) return prev
        const { [jobId]: _drop, ...rest } = prev
        persistDraftSourceJobs(rest)
        return rest
      })
      setDraftSourceImages((prev) => {
        if (!(jobId in prev)) return prev
        const { [jobId]: _drop, ...rest } = prev
        persistDraftSourceImages(rest)
        return rest
      })
      if (activeDraftId === jobId) {
        setActiveDraftId(null)
        persistActiveDraftId(null)
      }
      if (selectedProjectId === jobId) setSelectedProjectId(null)
      if (previewVideoId === jobId) setPreviewVideoId(null)

      // Optimistic in-memory removal of the underlying clips/images so they
      // disappear from every other view too.
      if (clipIds.length > 0) {
        const drop = new Set(clipIds)
        setGeneratedVideos((curr) => curr.filter((v) => !drop.has(v.id)))
        unmarkActiveJobs(clipIds)
      }
      if (imageIds.length > 0) {
        const drop = new Set(imageIds)
        setUserImages((curr) => curr.filter((i) => !drop.has(i.id)))
        unmarkActiveImages(imageIds)
      }

      // Drop draft ownership mappings for the removed clips/images so the
      // grouping effect can never rebuild this draft from stale entries.
      if (clipIds.length > 0) {
        setJobDraftMap((prev) => {
          let changed = false
          const next = { ...prev }
          for (const id of clipIds) { if (id in next) { delete next[id]; changed = true } }
          if (!changed) return prev
          persistJobDraftMap(next)
          return next
        })
      }
      if (imageIds.length > 0) {
        setImageDraftMap((prev) => {
          let changed = false
          const next = { ...prev }
          for (const id of imageIds) { if (id in next) { delete next[id]; changed = true } }
          if (!changed) return prev
          persistImageDraftMap(next)
          return next
        })
      }


      // Permanently purge the underlying clips and images from Storage. Each
      // clip id is a real server job id, so deleteJob removes the DB row AND
      // the video file; deleteUserImage does the same for image assets.
      const results = await Promise.allSettled([
        ...clipIds.map((id) => jobOrchestratorGateway.deleteJob(id)),
        ...imageIds.map((id) => generatorUiGateway.deleteUserImage(id)),
      ])
      const firstError = results.find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined
      if (firstError) {
        const reason = firstError.reason
        const msg = reason instanceof ApiError ? reason.message : (reason as Error)?.message ?? 'Unknown error'
        if (typeof window !== 'undefined') window.alert(`Some files could not be deleted: ${msg}`)
      }
      return
    }




    const isMerged = jobId.startsWith('merged-')
    const mergedEntry = isMerged ? mergedEntries.find((e) => e.id === jobId) : null
    const prevGenerated = generatedVideos
    const prevMerged = mergedEntries
    const prevProjectSourceJobs = projectSourceJobs

    // Prune projectSourceJobs snapshots so HISTORY in selected-project mode
    // also drops the deleted clip / project.
    {
      const nextMap: Record<string, JobDetail[]> = {}
      for (const [mid, clips] of Object.entries(projectSourceJobs)) {
        if (isMerged && mid === jobId) continue
        nextMap[mid] = clips.filter((c) => c.id !== jobId)
      }
      setProjectSourceJobs(nextMap)
      persistProjectSourceJobs(nextMap)
    }
    // Same prune for image snapshots: drop the deleted merged project entry.
    if (isMerged) {
      const nextImgMap: Record<string, UserImageItem[]> = {}
      for (const [mid, imgs] of Object.entries(projectSourceImages)) {
        if (mid === jobId) continue
        nextImgMap[mid] = imgs
      }
      if (Object.keys(nextImgMap).length !== Object.keys(projectSourceImages).length) {
        setProjectSourceImages(nextImgMap)
        persistProjectSourceImages(nextImgMap)
      }
    }
    // Drop the per-project audio snapshot for a deleted final film.
    if (isMerged && jobId in projectAudio) {
      const { [jobId]: _dropAudio, ...rest } = projectAudio
      setProjectAudio(rest)
      persistProjectAudio(rest)
    }



    // Also prune draft snapshots so deleted clips/images cannot be revived
    // when a draft project is currently selected (the right-side Working
    // clips list reads from draftSourceJobs / draftSourceImages in that mode).
    {
      const nextDraftJobs: Record<string, JobDetail[]> = {}
      let jobsChanged = false
      for (const [did, clips] of Object.entries(draftSourceJobs)) {
        const filtered = clips.filter((c) => c.id !== jobId)
        if (filtered.length !== clips.length) jobsChanged = true
        nextDraftJobs[did] = filtered
      }
      if (jobsChanged) {
        setDraftSourceJobs(nextDraftJobs)
        persistDraftSourceJobs(nextDraftJobs)
      }

      if (isMerged) {
        const nextDraftImgs: Record<string, UserImageItem[]> = {}
        for (const [did, imgs] of Object.entries(draftSourceImages)) {
          if (did === jobId) continue
          nextDraftImgs[did] = imgs
        }
        if (Object.keys(nextDraftImgs).length !== Object.keys(draftSourceImages).length) {
          setDraftSourceImages(nextDraftImgs)
          persistDraftSourceImages(nextDraftImgs)
        }
      }

      // Drop any draft entry that is now empty (no clips and no images).
      const emptyDraftIds = new Set<string>()
      for (const did of new Set([...Object.keys(nextDraftJobs), ...Object.keys(draftSourceImages)])) {
        const clipsLeft = (nextDraftJobs[did] ?? draftSourceJobs[did] ?? []).length
        const imgsLeft = (draftSourceImages[did] ?? []).length
        if (clipsLeft === 0 && imgsLeft === 0) emptyDraftIds.add(did)
      }
      if (emptyDraftIds.size > 0) {
        setDraftEntries((prev) => {
          const next = prev.filter((d) => !emptyDraftIds.has(d.id))
          if (next.length === prev.length) return prev
          persistDraftEntries(next)
          return next
        })
      }
    }
    if (isMerged && selectedProjectId === jobId) setSelectedProjectId(null)

    // Optimistic UI removal — remove from in-memory list immediately.
    setGeneratedVideos((current) => current.filter((v) => v.id !== jobId))
    unmarkActiveJobs([jobId])
    // Drop this clip's draft ownership so its draft can't be rebuilt from it.
    setJobDraftMap((prev) => {
      if (!(jobId in prev)) return prev
      const { [jobId]: _drop, ...rest } = prev
      persistJobDraftMap(rest)
      return rest
    })

    setApprovedIds((current) => {
      if (!current.has(jobId)) return current
      const next = new Set(current)
      next.delete(jobId)
      if (approvedStorageKey) {
        try { window.localStorage.setItem(approvedStorageKey, JSON.stringify(Array.from(next))) } catch { /* ignore */ }
      }
      return next
    })
    setMergedEntries((current) => {
      if (!current.some((e) => e.id === jobId)) return current
      const next = current.filter((e) => e.id !== jobId)
      persistMerged(next)
      return next
    })
    setEditedJobIds((current) => {
      if (!current.has(jobId)) return current
      const next = new Set(current)
      next.delete(jobId)
      persistEditedJobIds(next)
      return next
    })
    setEditedClips((prev) => {
      if (!prev[jobId]) return prev
      try { URL.revokeObjectURL(prev[jobId].url) } catch { /* noop */ }
      const { [jobId]: _, ...rest } = prev
      return rest
    })
    setLibrarySavedJobs((prev) => {
      if (!(jobId in prev)) return prev
      const { [jobId]: _drop, ...rest } = prev
      persistLibrarySavedJobs(rest)
      return rest
    })
    if (previewVideoId === jobId) setPreviewVideoId(null)

    try {
      if (isMerged) {
        // Local-only entry: purge its video file (if owned by us) and its
        // Final Film poster from the merged-videos bucket. Storage reports
        // failures in the returned error, so the helper rethrows them and
        // the rollback below restores the card instead of orphaning objects.
        await purgeMergedFilmStorage(
          {
            video: userId ? mergedEntry?.video?.storage_path : null,
            poster: mergedEntry?.video?.thumbnail_url,
          },
          MERGED_BUCKET,
          (paths) => supabase.storage.from(MERGED_BUCKET).remove(paths),
        )
      } else {
        // Real job: permanently delete it on the server, which also removes
        // the video file(s) from Storage.
        await jobOrchestratorGateway.deleteJob(jobId)
      }
    } catch (err) {
      // Roll back the optimistic removal on failure.
      setGeneratedVideos(prevGenerated)
      if (isMerged) setMergedEntries(prevMerged)
      setProjectSourceJobs(prevProjectSourceJobs)
      persistProjectSourceJobs(prevProjectSourceJobs)
      const msg = err instanceof ApiError ? err.message : (err as Error).message
      if (typeof window !== 'undefined') window.alert(`Delete failed: ${msg}`)
    }
  }

  const pollTimerRef = useRef<number | null>(null)
  const pollFailureCountRef = useRef(0)
  const promptInputRef = useRef<HTMLTextAreaElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const isTextToVideo = generationMode === 'text-to-video'
  // A previous completed clip is required for Continuity Mode to be meaningful.
  const previousClip = useMemo(
    () =>
      generatedVideos.find(
        (v) => normalizeStatus(v.status) === 'completed' && v.video?.storage_path,
      ) ?? null,
    [generatedVideos],
  )
  const hasPreviousClip = !!previousClip
  // Long durations are auto-split into multiple sequential cards; Continuity Mode
  // is forced ON for them so the cards stay narratively/content related.
  const isMultiCardDuration =
    durationSeconds === 30 || durationSeconds === 45 || durationSeconds === 135
  // Effective continuity state used across UI + generation paths.
  const continuityActive = continuity.enabled || isMultiCardDuration
  // Project-wide character anchor: only the character visibly chosen in the UI
  // may affect generation. Do not fall back to continuity.characterRef; it can
  // be stale and would inject a character while the UI says "Add character".
  const projectCharacter = explicitCharacterAnchor(selectedCharacter)
  // Combined identity anchor for every card: character + product reference images.
  // Veo accepts up to 3 reference images; cap defensively. Sent on EVERY card so
  // both the character (logo on body) and the selected product stay identical.
  const projectReferenceUrls: string[] | undefined = buildReferenceImageUrls([
    projectCharacter?.url,
    ...productViewsForScene(selectedProduct, 0),
  ])
  // Auto-disable continuity if the chain no longer has a previous clip — but keep
  // it on for multi-card durations (their continuity is intra-batch, no prior clip needed).
  useEffect(() => {
    if (continuity.enabled && !hasPreviousClip && !isMultiCardDuration) {
      updateContinuity({ enabled: false })
    }
  }, [continuity.enabled, hasPreviousClip, isMultiCardDuration, updateContinuity])
  const hasComposerInput = promptText.trim().length > 0 || uploadedFiles.length > 0
  const readyStartFrame = uploadedFiles.find((file) => file.target === 'Start' && file.status === 'ready' && file.url)
  const readyEndFrame = uploadedFiles.find((file) => file.target === 'End' && file.status === 'ready' && file.url)
  const hasUploadingFiles = uploadedFiles.some((file) => file.status === 'uploading')
  const hasAnyReadyFrame = Boolean(readyStartFrame?.url || readyEndFrame?.url)
  const framesSatisfied = isTextToVideo ? true : hasAnyReadyFrame
  const isPlanningPrompt = false
  const canSubmit = promptText.trim().length > 0 && framesSatisfied && !hasUploadingFiles && !isSubmitting && !isPlanningPrompt
  const blockedReason = useMemo(() => {
    if (isSubmitting || isPlanningPrompt) return null
    if (hasUploadingFiles) return 'Waiting for frame uploads to finish…'
    if (!promptText.trim()) {
      return isTextToVideo
        ? 'Describe the video you want to generate.'
        : 'Describe the motion for the frame(s).'
    }
    if (!isTextToVideo && !readyStartFrame && !readyEndFrame) {
      return 'Add a Start or End frame image (use the Start/End buttons on the left).'
    }
    return null
  }, [isSubmitting, isPlanningPrompt, hasUploadingFiles, readyStartFrame, readyEndFrame, promptText, isTextToVideo])
  const [composerError, setComposerError] = useState<string | null>(null)
  const [isPromptMenuOpen, setIsPromptMenuOpen] = useState(false)
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false)
  const [selectedModelId, setSelectedModelId] = useState<string>(DEFAULT_MODEL_ID)
  const [localPlannerModel, setLocalPlannerModel] = useState<string>(() => {
    if (typeof window === 'undefined') return 'gpt-oss:20b'
    try {
      const raw = window.localStorage.getItem('ui:local-video-planner-model')?.trim()
      return LOCAL_PLANNER_MODEL_CHOICES.some((choice) => choice.id === raw) ? raw! : 'gpt-oss:20b'
    } catch {
      return 'gpt-oss:20b'
    }
  })
  // Must be declared before pickerModels: the dep array [localStatus?.status] is evaluated
  // eagerly by useMemo(); reading a const in TDZ crashes the minified production bundle.
  const [localStatus, setLocalStatus] = useState<LocalVideoStatusResult | null>(null)
  const [localStatusLoading, setLocalStatusLoading] = useState(false)

  const pickerModels = useMemo(
    () => getAvailableModels({ localRouterReachable: localStatus?.status === 'configured' }),
    [localStatus?.status],
  )

  const selectedModel = useMemo<ModelMeta>(() => {
    const needed: 't2v' | 'i2v' = isTextToVideo ? 't2v' : 'i2v'
    const chosen = pickerModels.find((m) => m.id === selectedModelId)
    if (chosen && chosen.supports.includes(needed)) return chosen
    // Requested model unavailable — use registry fallback
    const fb = getFallbackModel(selectedModelId, { mode: needed })
    return fb?.model ?? pickerModels.find((m) => m.supports.includes(needed)) ?? pickerModels[0]
  }, [selectedModelId, isTextToVideo, pickerModels])

  // When the user switches between Text-to-Video and Image-to-Video, keep
  // the selected provider family (Wan / local / Flow) by swapping to the
  // counterpart model that supports the new mode.
  useEffect(() => {
    const current = pickerModels.find((m) => m.id === selectedModelId)
    if (!current) return
    if (generationMode === 'text-to-video' && !current.supports.includes('t2v')) {
      setSelectedModelId(toTextToVideoModel(current, pickerModels).id)
    }
    if (generationMode === 'image-to-video' && !current.supports.includes('i2v')) {
      setSelectedModelId(toImageToVideoModel(current, pickerModels).id)
    }
  }, [generationMode, pickerModels, selectedModelId])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem('ui:local-video-planner-model', localPlannerModel)
    } catch {
      /* ignore */
    }
  }, [localPlannerModel])



  // Local video router config/health status — only checked while a local model
  // is selected, so cloud-only users never trigger the probe.
  useEffect(() => {
    if (selectedModel?.providerKey !== 'local') {
      setLocalStatus(null)
      return
    }
    let cancelled = false
    setLocalStatusLoading(true)
    externalApiAdapterGateway
      .localVideoStatus(true)
      .then((res) => { if (!cancelled) setLocalStatus(res) })
      .catch(() => { if (!cancelled) setLocalStatus(null) })
      .finally(() => { if (!cancelled) setLocalStatusLoading(false) })
    return () => { cancelled = true }
  }, [selectedModel?.providerKey, selectedModel?.model])

  async function rewriteVideoPrompt(params: {
    prompt: string
    imageUrls: string[]
    duration: number
    mode: 'silent' | 'narrated'
    narratorScript?: string
    styleHints?: string
  }): Promise<string> {
    // Source text for planning: fall back to narrator script / style hints when
    // the prompt box is empty so the local planner never gets an empty prompt.
    const effectivePrompt = (
      params.prompt?.trim() ||
      params.narratorScript?.trim() ||
      params.styleHints?.trim() ||
      ''
    )
    const body = {
      prompt: effectivePrompt,
      imageUrls: params.imageUrls,
      duration: params.duration,
      mode: params.mode,
      ...(params.mode === 'narrated' ? { narratorScript: params.narratorScript ?? '' } : {}),
      styleHints: params.styleHints ?? '',
    }

    if (selectedModel?.providerKey === 'local') {
      if (effectivePrompt.length < 3) {
        throw new Error('Add a prompt, narration, or style before planning the local video.')
      }
      const { data, error } = await supabase.functions.invoke('local-llm-plan-video', {
        body: {
          ...body,
          model: localPlannerModel,
          videoModel: selectedModel.model,
          durationSeconds: params.duration,
          aspectRatio,
        },
      })
      if (error) throw error
      const planned = (data as { plannedPrompt?: string } | null)?.plannedPrompt?.trim()
      if (!planned) throw new Error('Could not plan the local video prompt.')
      return planned
    }

    const { data, error } = await supabase.functions.invoke('enhance-prompt', { body })
    if (error) throw error
    const enhanced = (data as { enhancedPrompt?: string } | null)?.enhancedPrompt?.trim()
    if (!enhanced) throw new Error('Could not enhance the prompt.')
    return enhanced
  }


  // Cost preview / confirm dialog state. The cost confirm is the only spend
  // guard on video generation, so it is shown for EVERY generation — there is
  // no "don't ask again" bypass (Audit #15).
  const [confirmCostOpen, setConfirmCostOpen] = useState(false)
  const submitConfirmedRef = useRef(false)
  const costEstimate = useMemo(
    () => estimateGenerationCost(selectedModel, durationSeconds, {
      hasLastFrame: Boolean(readyEndFrame?.url),
      hasReferenceImages: Boolean(projectReferenceUrls && projectReferenceUrls.length > 0),
    }),
    [selectedModel, durationSeconds, readyEndFrame?.url, projectReferenceUrls],
  )

  // Local RTX models only support 5/10/15s clips — clamp if a longer duration
  // was selected before switching to a local model.
  useEffect(() => {
    if (selectedModel?.providerKey === 'local' && durationSeconds > 15) {
      setDurationSeconds(15)
    }
  }, [selectedModel?.providerKey, durationSeconds])





  const runEnhancePrompt = async (request: PromptOptimizationRequest) => {
    if (isEnhancingPrompt || isSubmitting) return
    const current = request.prompt.trim()
    if (!current) {
      setComposerError('Type a short idea first, then optimize the prompt.')
      return
    }
    if (request.withNarration && !(request.narratorScript ?? '').trim()) {
      setComposerError('Please write the narration text.')
      return
    }
    setIsEnhancingPrompt(true)
    setComposerError(null)
    try {
      const imageUrls = [readyStartFrame?.url, readyEndFrame?.url].filter(
        (u): u is string => typeof u === 'string' && u.length > 0,
      )
      const enhanced = await rewriteVideoPrompt({
        prompt: current,
        imageUrls,
        duration: request.duration,
        mode: request.withNarration ? 'narrated' : 'silent',
        narratorScript: request.withNarration ? request.narratorScript : undefined,
        styleHints: request.styleHints,
      })
      setPromptText(enhanced)
      setIsPromptMenuOpen(false)
    } catch (e) {
      const status = (e as unknown as { context?: { status?: number } })?.context?.status
      if (status === 429) setComposerError('Rate limit reached. Try again in a moment.')
      else if (status === 402) setComposerError('AI credits exhausted. Add credits to continue.')
      else setComposerError('Could not enhance prompt. Please try again.')
    } finally {
      setIsEnhancingPrompt(false)
    }
  }

  const startUploadCount = uploadedFiles.filter((file) => file.target === 'Start').length
  const endUploadCount = uploadedFiles.filter((file) => file.target === 'End').length
  const visibleVideos = useMemo(() => {
    return [...mergedEntries, ...generatedVideos]
  }, [generatedVideos, mergedEntries])

  // Library items: union of merged final-film entries and the persisted
  // single-clip snapshots, filtered by the approved set. Independent of
  // workspace lifecycle so reload / Start Over / Regenerate don't shrink it.
  const { libraryItems, finalizedItems, draftItems } = useMemo<{
    libraryItems: JobDetail[]
    finalizedItems: JobDetail[]
    draftItems: JobDetail[]
  }>(() => {
    const liveById = new Map<string, JobDetail>()
    for (const j of generatedVideos) liveById.set(j.id, j)

    const sortDesc = (a: JobDetail, b: JobDetail) => {
      const ta = new Date(a.updated_at ?? a.created_at ?? 0).getTime()
      const tb = new Date(b.updated_at ?? b.created_at ?? 0).getTime()
      return tb - ta
    }

    const finals: JobDetail[] = mergedEntries
      .filter((j) => approvedIds.has(j.id))
      .map((j) => liveById.get(j.id) ?? j)
      .sort(sortDesc)

    const drafts = [...draftEntries].sort(sortDesc)

    return {
      libraryItems: [...finals, ...drafts],
      finalizedItems: finals,
      draftItems: drafts,
    }
  }, [mergedEntries, draftEntries, generatedVideos, approvedIds])

  // ----- Auto-snapshot the active workspace into a Draft project -----
  // Any time the workspace has at least one live clip/image, mirror it to a
  // Draft entry + per-draft snapshot so the chain survives refresh & Start
  // Over. Final Film success clears the draft (it becomes a Final video).
  //
  // Ownership model: each clip / image is permanently stamped to exactly one
  // draft via jobDraftMap / imageDraftMap at creation time. We rebuild every
  // draft's snapshot by GROUPING clips by their owning draft id — never by
  // "is it currently live in the workspace". This is what guarantees a clip
  // can never leak into a different draft project.
  useEffect(() => {
    if (!userId) return
    // Clips/images already claimed by a finalized Final Film project must not
    // also live inside a draft (the draft graduated into a Final video).
    const finalClaimedJobs = new Set<string>()
    for (const clips of Object.values(projectSourceJobs)) {
      for (const c of clips) finalClaimedJobs.add(c.id)
    }
    const finalClaimedImages = new Set<string>()
    for (const imgs of Object.values(projectSourceImages)) {
      for (const i of imgs) finalClaimedImages.add(i.id)
    }

    // Group every mapped clip / image by its owning draft id. The DURABLE
    // server `draft_group_id` wins: it survives refresh / cross-device, so all
    // clips made in one session always regroup into ONE draft. The local
    // jobDraftMap is only a fallback for legacy rows that predate the column.
    const clipsByDraft = new Map<string, JobDetail[]>()
    for (const v of generatedVideos) {
      if (v.id.startsWith('merged-')) continue
      if (finalClaimedJobs.has(v.id)) continue
      const did = v.draft_group_id ? draftIdForGroupUuid(v.draft_group_id) : jobDraftMap[v.id]
      if (!did || deletedDraftIds.has(did)) continue
      const arr = clipsByDraft.get(did) ?? []
      arr.push(v)
      clipsByDraft.set(did, arr)
    }
    // Film covers are owned by a project scope (coverImages), NEVER by a
    // draft. They must never be grouped into a draft snapshot.
    const coverImageIds = new Set<string>()
    for (const ci of Object.values(coverImages)) coverImageIds.add(ci.id)
    const imagesByDraft = new Map<string, UserImageItem[]>()
    for (const img of userImages) {
      // Reframe images (Product Ad "Choose from products") never become drafts.
      if ((img.category ?? 'general') === 'reframe') continue
      // Film covers are project-scoped, never a standalone draft.
      if ((img.category ?? 'general') === 'cover') continue
      if (finalClaimedImages.has(img.id)) continue
      if (coverImageIds.has(img.id)) continue
      const did = img.draft_group_id ? draftIdForGroupUuid(img.draft_group_id) : imageDraftMap[img.id]
      if (!did || deletedDraftIds.has(did)) continue
      const arr = imagesByDraft.get(did) ?? []
      arr.push(img)
      imagesByDraft.set(did, arr)
    }


    const involvedDraftIds = new Set<string>([...clipsByDraft.keys(), ...imagesByDraft.keys()])
    if (involvedDraftIds.size === 0) return

    // Rebuild draft clip snapshots. We MERGE with the prior snapshot only
    // within the SAME draft: a clip that momentarily lost its storage_path
    // (provider hiccup / transient poll error) keeps its last-known-good copy
    // so a draft never silently loses its video content.
    setDraftSourceJobs((prev) => {
      let changed = false
      const next = { ...prev }
      for (const did of involvedDraftIds) {
        const live = clipsByDraft.get(did) ?? []
        const cur = prev[did] ?? []
        const byId = new Map(cur.map((c) => [c.id, c] as const))
        const finalList = live.map((c) => {
          const hasPath = !!c.video?.storage_path
          const existing = byId.get(c.id)
          if (!hasPath && existing?.video?.storage_path) return existing
          return c
        })
        const sameLen = cur.length === finalList.length
        const sameIds = sameLen && cur.every((c, i) => c.id === finalList[i].id && (c.video?.storage_path ?? null) === (finalList[i].video?.storage_path ?? null))
        if (!sameIds) { next[did] = finalList; changed = true }
      }
      if (!changed) return prev
      persistDraftSourceJobs(next)
      return next
    })
    setDraftSourceImages((prev) => {
      let changed = false
      const next = { ...prev }
      for (const did of involvedDraftIds) {
        const live = imagesByDraft.get(did) ?? []
        const cur = prev[did] ?? []
        const sameLen = cur.length === live.length
        const sameIds = sameLen && cur.every((c, i) => c.id === live[i].id)
        if (!sameIds) { next[did] = live; changed = true }
      }
      if (!changed) return prev
      persistDraftSourceImages(next)
      return next
    })

    // Upsert one Library card per involved draft.
    setDraftEntries((prev) => {
      const nowIso = new Date().toISOString()
      let changed = false
      const byId = new Map(prev.map((d) => [d.id, d] as const))
      for (const did of involvedDraftIds) {
        const liveClips = clipsByDraft.get(did) ?? []
        const liveImages = imagesByDraft.get(did) ?? []
        if (liveClips.length === 0 && liveImages.length === 0) {
          // Draft became empty — drop its card.
          if (byId.has(did)) { byId.delete(did); changed = true }
          continue
        }
        const firstClip = liveClips[liveClips.length - 1] // oldest = chain start
        const firstImg = liveImages[liveImages.length - 1]
        const prompt = firstClip?.input_prompt ?? 'Draft project'
        const ratio = normalizeRatio(firstClip?.video?.aspect_ratio ?? null)
          ?? normalizeRatio(firstClip?.requested_aspect_ratio ?? null)
          ?? null
        const thumb = firstClip?.video?.thumbnail_url ?? firstImg?.storage_path ?? null
        const stubVideo: JobDetail['video'] = firstClip?.video
          ? { ...firstClip.video }
          : { id: did, storage_path: firstImg?.storage_path ?? '', thumbnail_url: thumb, aspect_ratio: ratio, duration: null }
        const existing = byId.get(did)
        const entry: JobDetail = {
          id: did,
          input_prompt: prompt,
          status: 'draft',
          provider_key: existing?.provider_key ?? null,
          model_key: existing?.model_key ?? null,
          first_frame_url: null,
          last_frame_url: null,
          requested_duration: null,
          requested_aspect_ratio: ratio,
          created_at: existing?.created_at ?? nowIso,
          updated_at: nowIso,
          video: stubVideo,
        }
        byId.set(did, entry)
        changed = true
      }
      if (!changed) return prev
      // Preserve previous relative order; new drafts go to the front.
      const seen = new Set<string>()
      const ordered: JobDetail[] = []
      for (const d of prev) {
        const cur = byId.get(d.id)
        if (cur && !seen.has(d.id)) { ordered.push(cur); seen.add(d.id) }
      }
      for (const did of involvedDraftIds) {
        const cur = byId.get(did)
        if (cur && !seen.has(did)) { ordered.unshift(cur); seen.add(did) }
      }
      persistDraftEntries(ordered)
      return ordered
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, generatedVideos, userImages, jobDraftMap, imageDraftMap, projectSourceJobs, projectSourceImages, deletedDraftIds, coverImages])




  // ----- Backfill historical drafts -----
  // Any completed clip / uploaded image that has no draft ownership yet AND is
  // not part of a Final Film becomes its OWN isolated draft: we stamp it into
  // jobDraftMap / imageDraftMap with a deterministic per-item draft id. The
  // grouping effect above then builds the snapshot + Library card from that
  // mapping. Deterministic ids keep reruns idempotent; the `deletedDraftIds`
  // tombstone prevents user-deleted drafts from coming back.
  useEffect(() => {
    if (!userId) return
    if (generatedVideos.length === 0 && userImages.length === 0) return

    const claimedJobIds = new Set<string>()
    for (const clips of Object.values(projectSourceJobs)) {
      for (const c of clips) claimedJobIds.add(c.id)
    }
    for (const id of Object.keys(librarySavedJobs)) claimedJobIds.add(id)
    for (const e of mergedEntries) claimedJobIds.add(e.id)

    const claimedImageIds = new Set<string>()
    for (const imgs of Object.values(projectSourceImages)) {
      for (const i of imgs) claimedImageIds.add(i.id)
    }

    const jobStamps: Record<string, string> = {}
    for (const job of generatedVideos) {
      if (job.draft_group_id) continue // durably owned by a server draft group
      if (jobDraftMap[job.id]) continue // already owned by a draft
      if (claimedJobIds.has(job.id)) continue
      if (job.id.startsWith('merged-')) continue
      if (deletedDraftIds.has(job.id)) continue
      if (normalizeStatus(job.status) !== 'completed') continue
      if (!job.video?.storage_path) continue
      const draftId = `draft-orphan-${job.id}`
      if (deletedDraftIds.has(draftId)) continue
      jobStamps[job.id] = draftId
    }

    // Film covers belong to a project scope, not a draft — never give a
    // cover its own orphan draft.
    const coverImageIds = new Set<string>()
    for (const ci of Object.values(coverImages)) coverImageIds.add(ci.id)
    const imageStamps: Record<string, string> = {}
    for (const img of userImages) {
      // Reframe images (Product Ad "Choose from products") never become drafts.
      if ((img.category ?? 'general') === 'reframe') continue
      // Film covers are project-scoped, never a standalone draft.
      if ((img.category ?? 'general') === 'cover') continue
      if (img.draft_group_id) continue // durably owned by a server draft group
      if (imageDraftMap[img.id]) continue
      if (claimedImageIds.has(img.id)) continue
      if (coverImageIds.has(img.id)) continue
      if (deletedDraftIds.has(img.id)) continue
      const draftId = `draft-orphan-img-${img.id}`
      if (deletedDraftIds.has(draftId)) continue
      imageStamps[img.id] = draftId
    }

    if (Object.keys(jobStamps).length > 0) {
      setJobDraftMap((prev) => {
        let changed = false
        const next = { ...prev }
        for (const [id, did] of Object.entries(jobStamps)) {
          if (next[id] !== did) { next[id] = did; changed = true }
        }
        if (!changed) return prev
        persistJobDraftMap(next)
        return next
      })
    }
    if (Object.keys(imageStamps).length > 0) {
      setImageDraftMap((prev) => {
        let changed = false
        const next = { ...prev }
        for (const [id, did] of Object.entries(imageStamps)) {
          if (next[id] !== did) { next[id] = did; changed = true }
        }
        if (!changed) return prev
        persistImageDraftMap(next)
        return next
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, generatedVideos, userImages, mergedEntries, librarySavedJobs, projectSourceJobs, projectSourceImages, jobDraftMap, imageDraftMap, deletedDraftIds, coverImages])


  // ----- One-time legacy regroup -----
  // Older clips/images grouped only in localStorage (jobDraftMap as
  // `draft-<uuid>`) but with no durable server `draft_group_id` get stamped
  // server-side once, so the grouping that exists now becomes permanent and
  // never fragments on future refreshes / other devices.
  const legacyRegroupedRef = useRef(false)
  useEffect(() => {
    if (!userId) return
    if (legacyRegroupedRef.current) return
    if (generatedVideos.length === 0 && userImages.length === 0) return
    legacyRegroupedRef.current = true

    const groups = new Map<string, { jobs: string[]; images: string[] }>()
    const ensure = (uuid: string) => {
      let g = groups.get(uuid)
      if (!g) { g = { jobs: [], images: [] }; groups.set(uuid, g) }
      return g
    }
    for (const v of generatedVideos) {
      if (v.draft_group_id) continue
      const uuid = draftGroupUuid(jobDraftMap[v.id])
      if (uuid) ensure(uuid).jobs.push(v.id)
    }
    for (const img of userImages) {
      if (img.draft_group_id) continue
      const uuid = draftGroupUuid(imageDraftMap[img.id])
      if (uuid) ensure(uuid).images.push(img.id)
    }
    if (groups.size === 0) return

    void (async () => {
      for (const [uuid, g] of groups) {
        if (g.jobs.length === 0 && g.images.length === 0) continue
        try {
          await supabase.rpc('generator_set_draft_group', {
            _user_id: userId,
            _group_id: uuid,
            _job_ids: g.jobs,
            _image_ids: g.images,
          })
        } catch (err) {
          console.warn('[legacy regroup] failed for group', uuid, err)
        }
      }
    })()
  }, [userId, generatedVideos, userImages, jobDraftMap, imageDraftMap])




  // One-time dedupe: older builds could create both an active `draft-<uuid>`
  // and a `draft-orphan-<jobId>` entry for the same underlying clip/image.
  // On mount, drop any orphan twin whose source id is already owned by
  // another draft, and tombstone it so the backfill effect never resurrects
  // it.
  const dedupedDraftsRef = useRef(false)
  useEffect(() => {
    if (!userId) return
    if (dedupedDraftsRef.current) return
    if (draftEntries.length === 0) return
    dedupedDraftsRef.current = true

    const sourceOwners = new Map<string, string>()
    for (const [draftId, clips] of Object.entries(draftSourceJobs)) {
      if (draftId.startsWith('draft-orphan-')) continue
      for (const c of clips) {
        if (!sourceOwners.has(c.id)) sourceOwners.set(c.id, draftId)
      }
    }
    for (const [draftId, imgs] of Object.entries(draftSourceImages)) {
      if (draftId.startsWith('draft-orphan-')) continue
      for (const i of imgs) {
        if (!sourceOwners.has(i.id)) sourceOwners.set(i.id, draftId)
      }
    }

    const toRemove = new Set<string>()
    for (const [draftId, clips] of Object.entries(draftSourceJobs)) {
      if (!draftId.startsWith('draft-orphan-')) continue
      if (clips.some((c) => sourceOwners.has(c.id))) toRemove.add(draftId)
    }
    for (const [draftId, imgs] of Object.entries(draftSourceImages)) {
      if (!draftId.startsWith('draft-orphan-')) continue
      if (imgs.some((i) => sourceOwners.has(i.id))) toRemove.add(draftId)
    }
    // Per user requirement: drafts are never auto-removed. Duplicate
    // detection is preserved for diagnostics but no draft is deleted here.
    if (toRemove.size === 0) return
  }, [userId, draftEntries, draftSourceJobs, draftSourceImages])

  // Cleanup of legacy pollution: earlier builds could turn a Film Cover image
  // into its own `draft-orphan-img-*` draft. Such a draft has a single image
  // whose id is a known cover. Remove those ghost drafts, strip their ownership
  // stamp, and tombstone them so they never come back.
  //
  // The set of covers is derived from BOTH the local `coverImages` map AND the
  // durable DB flag (`category === 'cover'`) carried on `userImages`. The DB
  // flag is the cross-device source of truth, so this runs whenever `userImages`
  // changes — it does not depend on the async localStorage cover map being
  // populated first.
  useEffect(() => {
    if (!userId) return

    const coverIds = new Set<string>()
    for (const ci of Object.values(coverImages)) coverIds.add(ci.id)
    for (const img of userImages) {
      if ((img.category ?? 'general') === 'cover') coverIds.add(img.id)
    }
    if (coverIds.size === 0) return

    // Self-heal: durably tag every known cover in the DB so it can never be
    // rebuilt into a standalone draft after a refresh. Only patch rows that are
    // not already tagged 'cover' to avoid redundant writes.
    const untagged = Object.values(coverImages)
      .filter((ci) => (ci.category ?? 'general') !== 'cover')
      .map((ci) => ci.id)
    if (untagged.length > 0) {
      void supabase
        .from('generator_user_images')
        .update({ category: 'cover' })
        .in('id', untagged)
    }

    const ghostDraftIds = new Set<string>()
    for (const [draftId, imgs] of Object.entries(draftSourceImages)) {
      const onlyCovers = imgs.length > 0 && imgs.every((i) => coverIds.has(i.id))
      const noClips = (draftSourceJobs[draftId] ?? []).length === 0
      if (onlyCovers && noClips) ghostDraftIds.add(draftId)
    }
    // Also catch deterministic orphan ids built from cover image ids even if
    // the snapshot wasn't written yet.
    for (const id of coverIds) ghostDraftIds.add(`draft-orphan-img-${id}`)

    if (ghostDraftIds.size === 0) return

    setDraftEntries((prev) => {
      const next = prev.filter((d) => !ghostDraftIds.has(d.id))
      if (next.length === prev.length) return prev
      persistDraftEntries(next)
      return next
    })
    setDraftSourceImages((prev) => {
      const next = { ...prev }
      let changed = false
      for (const id of ghostDraftIds) { if (id in next) { delete next[id]; changed = true } }
      if (!changed) return prev
      persistDraftSourceImages(next)
      return next
    })
    setImageDraftMap((prev) => {
      const next = { ...prev }
      let changed = false
      for (const [imgId, did] of Object.entries(prev)) {
        if (coverIds.has(imgId) || ghostDraftIds.has(did)) { delete next[imgId]; changed = true }
      }
      if (!changed) return prev
      persistImageDraftMap(next)
      return next
    })
    setDeletedDraftIds((prev) => {
      const next = new Set(prev)
      let changed = false
      for (const id of ghostDraftIds) { if (!next.has(id)) { next.add(id); changed = true } }
      if (!changed) return prev
      persistDeletedDraftIds(next)
      return next
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, coverImages, userImages, draftSourceImages, draftSourceJobs])




  // Backfill `projectSourceJobs` / `projectSourceImages` for legacy Final
  // Films that were merged before the snapshot system existed. Without this,
  // opening such a project shows a blank "0:00" card (the merged film itself)
  // instead of its real source clips. Runs once per project id and writes
  // `[]` when no traceable sources exist so the heuristic doesn't loop.
  useEffect(() => {
    if (!userId) return
    const projects: Array<{ id: string; created_at: string }> = []
    for (const m of mergedEntries) projects.push({ id: m.id, created_at: m.created_at })
    for (const j of Object.values(librarySavedJobs)) projects.push({ id: j.id, created_at: j.created_at })
    if (projects.length === 0) return

    const missing = projects.filter((p) => !(p.id in projectSourceJobs))
    if (missing.length === 0) return

    const claimedJobs = new Set<string>()
    for (const clips of Object.values(projectSourceJobs)) {
      for (const c of clips) claimedJobs.add(c.id)
    }

    const nextJobs = { ...projectSourceJobs }
    const nextImgs = { ...projectSourceImages }
    let jobsChanged = false
    let imgsChanged = false

    // Preserve the existing legacy VIDEO behavior while excluding clips owned
    // by any draft. Images are handled separately below and never use this
    // timestamp heuristic because chronology cannot prove image ownership.
    const draftOwnedJobIds = new Set<string>(Object.keys(jobDraftMap))
    for (const clips of Object.values(draftSourceJobs)) {
      for (const c of clips) draftOwnedJobIds.add(c.id)
    }

    for (const p of missing) {
      const cutoff = new Date(p.created_at).getTime()
      const sourceClips = [...generatedVideos]
        .filter(
          (v) =>
            v.id !== p.id &&
            !v.id.startsWith('merged-') &&
            !claimedJobs.has(v.id) &&
            !draftOwnedJobIds.has(v.id) &&
            normalizeStatus(v.status) === 'completed' &&
            !!v.video?.storage_path &&
            new Date(v.created_at).getTime() <= cutoff,
        )
        .sort((l, r) => new Date(l.created_at).getTime() - new Date(r.created_at).getTime())
      nextJobs[p.id] = sourceClips
      jobsChanged = true
      for (const c of sourceClips) claimedJobs.add(c.id)

      if (!(p.id in projectSourceImages)) {
        // A creation-time cutoff cannot prove which Final Film owns an image.
        // No deterministic final-project ownership map exists for these legacy
        // rows, so persist an explicit empty snapshot rather than guessing.
        nextImgs[p.id] = selectLegacyProjectImagesByOwnerId(userImages, p.id, {})
        imgsChanged = true
      }
    }

    if (jobsChanged) {
      setProjectSourceJobs(nextJobs)
      persistProjectSourceJobs(nextJobs)
    }
    if (imgsChanged) {
      setProjectSourceImages(nextImgs)
      persistProjectSourceImages(nextImgs)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, mergedEntries, librarySavedJobs, generatedVideos, userImages, jobDraftMap, draftSourceJobs])




  const completedSourceVideos = useMemo(
    () => generatedVideos.filter(
      (v) => normalizeStatus(v.status) === 'completed' && v.video?.storage_path
    ),
    [generatedVideos]
  )

  // Aspect-ratio chain lock: once the user has any clip in the current chain,
  // every subsequent clip must match the FIRST clip's aspect ratio. The lock
  // releases automatically when the chain is empty (e.g. after Start Over).
  const lockedRatio = useMemo<Ratio | null>(() => {
    // Viewing a saved Library project: lock to that project's ratio.
    if (selectedProjectId) {
      const proj = [...mergedEntries, ...generatedVideos, ...draftEntries, ...Object.values(librarySavedJobs)]
        .find((v) => v.id === selectedProjectId)
      if (proj) return getRatioFor(proj)
    }
    // Project ratio is locked the moment the user submits the first job —
    // honor it immediately even before the clip materializes in workspace.
    if (lockedProjectRatio) return lockedProjectRatio
    // Active working chain only: ignore clips already snapshotted into a
    // Library project and clips/images hidden from the workspace.
    const claimedJobIds = new Set<string>()
    for (const clips of Object.values(projectSourceJobs)) {
      for (const c of clips) claimedJobIds.add(c.id)
    }
    const liveVideos = generatedVideos.filter(
      (v) => activeJobIds.has(v.id) && !claimedJobIds.has(v.id) && !workspaceHiddenJobIds.has(v.id),
    )
    if (liveVideos.length > 0) {
      // newest-first; the oldest (first in chain) is last.
      const first = liveVideos[liveVideos.length - 1]
      return getRatioFor(first)
    }
    const claimedImageIds = new Set<string>()
    for (const imgs of Object.values(projectSourceImages)) {
      for (const i of imgs) claimedImageIds.add(i.id)
    }
    // Film covers are not generation sources and must not drive the chain ratio.
    for (const ci of Object.values(coverImages)) claimedImageIds.add(ci.id)
    const liveImages = userImages.filter(
      (i) => activeImageIds.has(i.id) && !claimedImageIds.has(i.id) && !workspaceHiddenImageIds.has(i.id),
    )
    if (liveImages.length > 0) {
      const firstImg = liveImages[liveImages.length - 1]
      const w = firstImg.width ?? 0
      const h = firstImg.height ?? 0
      if (w > 0 && h > 0) {
        const r = w / h
        return r > 1.2 ? '16:9' : r < 0.85 ? '9:16' : '1:1'
      }
    }
    return null
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generatedVideos, userImages, selectedProjectId, projectSourceJobs, projectSourceImages, workspaceHiddenJobIds, workspaceHiddenImageIds, mergedEntries, draftEntries, librarySavedJobs, lockedProjectRatio, activeJobIds, activeImageIds, coverImages])

  useEffect(() => {
    if (lockedRatio && aspectRatio !== lockedRatio) {
      setAspectRatio(lockedRatio)
    }
  }, [lockedRatio, aspectRatio])

  // Right-panel display order: oldest first (chronological ASC), with manual drag-and-drop overrides.
  const displayedVideos = useMemo(() => {
    // Selected-project mode: HISTORY shows the snapshot of source clips that
    // produced that Final Film, regardless of workspace-hidden state. The
    // snapshot is stored in EXACT film order — preserve it (do NOT re-sort).
    if (selectedProjectId) {
      const isDraft = selectedProjectId.startsWith('draft-')
      const snapshot = projectSourceJobs[selectedProjectId] ?? draftSourceJobs[selectedProjectId] ?? []
      const liveById = new Map(generatedVideos.map((v) => [v.id, v]))
      // Hard guard: the merged film itself must never appear inside its own
      // Working-clips list. For finalized projects we also drop clips without a
      // playable storage_path (blank 0:00 cards). For DRAFTS we keep every
      // source card even if its video isn't ready yet — the user must always be
      // able to open a draft and see the cards it's composed of; the card UI
      // shows a quiet placeholder for not-yet-playable clips.
      const sanitize = (jobs: JobDetail[]): JobDetail[] =>
        jobs.filter(
          (j) =>
            j.id !== selectedProjectId &&
            !j.id.startsWith('merged-') &&
            (isDraft || !!j.video?.storage_path),
        )
      if (snapshot.length > 0) {
        return sanitize(snapshot.map((s) => liveById.get(s.id) ?? s))
      }
      // Single-clip Library entry: the selected id is the original job id
      // (no "merged-" prefix and no snapshot). Show only that one clip.
      if (!selectedProjectId.startsWith('merged-') && !selectedProjectId.startsWith('draft-')) {
        const savedJob = librarySavedJobs[selectedProjectId]
        const live = liveById.get(selectedProjectId)
        const pick = live ?? savedJob
        return pick && pick.video?.storage_path ? [pick] : []
      }

      // Legacy fallback: this Library project was created before snapshots
      // were tracked. Best-effort: show non-merged completed clips that were
      // created at or before the merged entry, and that are not already
      // claimed by another project's snapshot. Ordered by created_at ASC.
      const mergedEntry = [...mergedEntries, ...generatedVideos].find((v) => v.id === selectedProjectId)
      if (!mergedEntry) return []
      const cutoff = new Date(mergedEntry.created_at).getTime()
      const claimed = new Set<string>()
      for (const [pid, clips] of Object.entries(projectSourceJobs)) {
        if (pid === selectedProjectId) continue
        for (const c of clips) claimed.add(c.id)
      }
      return [...generatedVideos]
        .filter((v) =>
          v.id !== selectedProjectId &&
          !v.id.startsWith('merged-') &&
          !claimed.has(v.id) &&
          !!v.video?.storage_path &&
          new Date(v.created_at).getTime() <= cutoff,
        )
        .sort((l, r) => new Date(l.created_at).getTime() - new Date(r.created_at).getTime())
    }
    // Backstop: any clip already snapshotted into a Library project OR into
    // another (non-active) draft must never appear loose in the default
    // workspace — that was the root cause of cross-draft clips leaking into
    // Final Film. The active draft's own snapshot mirrors the live workspace,
    // so it must NOT be treated as "claimed by another project".
    const claimedByProjects = new Set<string>()
    for (const clips of Object.values(projectSourceJobs)) {
      for (const c of clips) claimedByProjects.add(c.id)
    }
    for (const [did, clips] of Object.entries(draftSourceJobs)) {
      if (did === activeDraftId) continue
      for (const c of clips) claimedByProjects.add(c.id)
    }
    const chronoAsc = [...generatedVideos]
      .filter((v) => activeJobIds.has(v.id) && !workspaceHiddenJobIds.has(v.id) && !claimedByProjects.has(v.id))
      .sort(
        (l, r) => new Date(l.created_at).getTime() - new Date(r.created_at).getTime()
      )
    if (!effectiveManualOrder) return chronoAsc
    const byId = new Map(chronoAsc.map((v) => [v.id, v]))
    const ordered: typeof chronoAsc = []
    for (const id of effectiveManualOrder) {
      const v = byId.get(id)
      if (v) {
        ordered.push(v)
        byId.delete(id)
      }
    }
    for (const v of chronoAsc) {
      if (byId.has(v.id)) ordered.push(v)
    }
    return ordered
  }, [generatedVideos, effectiveManualOrder, workspaceHiddenJobIds, selectedProjectId, projectSourceJobs, draftSourceJobs, activeDraftId, mergedEntries, librarySavedJobs, activeJobIds])

  const handleCardDragStart = (id: string) => (event: React.DragEvent) => {
    const target = event.target
    if (!(target instanceof Element) || !target.closest('[data-card-drag-handle="true"]')) {
      event.preventDefault()
      return
    }
    setDraggingId(id)
    setDragOverId(null)
    event.dataTransfer.effectAllowed = 'move'
    try { event.dataTransfer.setData('text/plain', id) } catch { /* noop */ }
  }
  const handleCardDragOver = (targetId: string) => (event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (draggingId && draggingId !== targetId) setDragOverId(targetId)
  }
  const handleCardDrop = (targetId: string) => (event: React.DragEvent) => {
    event.preventDefault()
    const sourceId = draggingId || event.dataTransfer.getData('text/plain')
    setDraggingId(null)
    setDragOverId(null)
    if (!sourceId || sourceId === targetId) return
    const currentIds = displayedClips.map((c) => c.id)
    const from = currentIds.indexOf(sourceId)
    const to = currentIds.indexOf(targetId)
    if (from === -1 || to === -1) return
    const next = [...currentIds]
    next.splice(from, 1)
    next.splice(to, 0, sourceId)
    setManualOrder(next)
  }
  const handleCardDragEnd = () => {
    setDraggingId(null)
    setDragOverId(null)
  }


  // Unified clip list (videos + uploaded images), ordered by created_at ASC,
  // with manual drag-and-drop overrides. Both kinds share the same numbering,
  // ordering, drag handlers, and Final Film merge sequence.
  // Active scope for the film cover: a finalized project takes priority, then
  // the active draft, otherwise the bare workspace.
  const coverScopeKey: string | null = selectedProjectId ?? activeDraftId ?? null
  const currentCover: UserImageItem | null = coverScopeKey ? (coverImages[coverScopeKey] ?? null) : null
  const currentCoverDuration: number = coverScopeKey
    ? Math.max(1, Math.min(10, coverDurations[coverScopeKey] ?? DEFAULT_COVER_DURATION))
    : DEFAULT_COVER_DURATION
  // All cover image ids across every scope — used to hide them from the normal
  // clip list so a cover never double-renders as a generation source.
  const allCoverImageIds = useMemo(() => {
    const s = new Set<string>()
    for (const img of Object.values(coverImages)) s.add(img.id)
    return s
  }, [coverImages])

  const visibleUserImages = useMemo<UserImageItem[]>(() => resolveVisibleProjectImages({
    userImages,
    selectedProjectId,
    projectSourceImages,
    draftSourceImages,
    activeDraftId,
    workspaceHiddenImageIds,
    coverImageIds: allCoverImageIds,
    activeImageIds,
  }), [userImages, selectedProjectId, projectSourceImages, draftSourceImages, activeDraftId, workspaceHiddenImageIds, allCoverImageIds, activeImageIds])



  const displayedClips = useMemo<UnifiedClip[]>(() => {
    const items: UnifiedClip[] = [
      ...displayedVideos.map((job) => ({
        kind: 'video' as const,
        id: job.id,
        createdAt: job.created_at,
        job,
      })),
      ...visibleUserImages.map((image) => ({
        kind: 'image' as const,
        id: image.id,
        createdAt: image.created_at,
        image,
      })),
    ]

    const chronoAsc = items.sort(
      (l, r) => new Date(l.createdAt).getTime() - new Date(r.createdAt).getTime(),
    )
    if (!effectiveManualOrder) return chronoAsc
    const byId = new Map(chronoAsc.map((c) => [c.id, c]))
    const ordered: UnifiedClip[] = []
    for (const id of effectiveManualOrder) {
      const c = byId.get(id)
      if (c) {
        ordered.push(c)
        byId.delete(id)
      }
    }
    for (const c of chronoAsc) {
      if (byId.has(c.id)) ordered.push(c)
    }
    return ordered
  }, [displayedVideos, visibleUserImages, effectiveManualOrder])

  // A persisted custom order owns known IDs; brand-new uploads/generations are
  // appended in chronological order and then persisted at the very end.
  // Pruning/appending is gated on workspace hydration: the persisted order
  // loads synchronously from localStorage on mount while generatedVideos and
  // userImages hydrate asynchronously. Filtering the saved order against an
  // empty/partial clip list would erase it, so not-yet-loaded IDs are retained
  // until hydration finishes.
  useEffect(() => {
    if (!effectiveManualOrder || manualOrderReadyKey !== manualOrderScopeToken) return
    if (!workspaceHydrated) return
    const currentIds = displayedClips.map((clip) => clip.id)
    const currentIdSet = new Set(currentIds)
    const seen = new Set<string>()
    const next = effectiveManualOrder.filter((id) => {
      if (!currentIdSet.has(id) || seen.has(id)) return false
      seen.add(id)
      return true
    })
    for (const id of currentIds) {
      if (!seen.has(id)) {
        seen.add(id)
        next.push(id)
      }
    }
    if (
      next.length !== effectiveManualOrder.length ||
      next.some((id, index) => id !== effectiveManualOrder[index])
    ) {
      setManualOrder(next)
    }
  }, [displayedClips, effectiveManualOrder, manualOrderScopeToken, manualOrderReadyKey, workspaceHydrated])

  // Opening clip of the current film — its first frame seeds a cover. Use the
  // exact ordering rule the Final Film render uses (displayedClips: oldest
  // first, then the user's manual drag order), not raw displayedVideos order
  // (a draft's saved snapshot can be newest-first) and not created_at alone
  // (that ignores manual reordering).
  const coverFilmFrameUrl: string | null = useMemo(() => {
    for (const clip of displayedClips) {
      if (clip.kind === 'video' && clip.job.video?.storage_path) return clip.job.video.storage_path
    }
    return null
  }, [displayedClips])

  type PreviewItem =
    | { kind: 'video'; job: JobDetail }
    | { kind: 'image'; image: UserImageItem }
    | { kind: 'sequence'; clips: UnifiedClip[]; autoPlayAttemptId?: string }

  // A clip is "playable" in the live sequential preview if it's a ready video
  // (completed + has a storage_path) or an uploaded image.
  const playableSequenceClips = useMemo<UnifiedClip[]>(() => {
    return displayedClips.filter((c) => {
      if (c.kind === 'image') return true
      const status = normalizeStatus(c.job.status)
      return status === 'completed' && !!c.job.video?.storage_path
    })
  }, [displayedClips])

  // Approximate total length of the Final Film, used to place music / voiceover
  // on the video timeline. Falls back to sensible per-clip defaults when a
  // clip's exact duration isn't known yet.
  const mergedDurationSec = useMemo(() => {
    let total = 0
    for (const c of playableSequenceClips) {
      if (c.kind === 'image') {
        total += Math.max(1, Math.min(15, c.image.still_duration_seconds || 3))
      } else {
        const d = c.job.video?.duration ?? c.job.requested_duration ?? null
        total += d && Number.isFinite(d) && d > 0 ? d : 8
      }
    }
    return Math.max(1, Math.round(total))
  }, [playableSequenceClips])

  const musicTimelineDurationSec = Math.max(
    0,
    (musicTimeline[1] > musicTimeline[0] ? musicTimeline[1] : mergedDurationSec) - musicTimeline[0],
  )
  // Each fade may use at most half of the active placement, preventing the two
  // controls from crossing. Ten seconds is ample for a smooth editorial fade
  // without making the compact soundtrack dialog unwieldy.
  const musicFadeLimitSec = Math.min(10, musicTimelineDurationSec / 2)
  useEffect(() => {
    setMusicFadeInSec((value) => Math.min(value, musicFadeLimitSec))
    setMusicFadeOutSec((value) => Math.min(value, musicFadeLimitSec))
  }, [musicFadeLimitSec])

  // Track the previous film length so we can detect when a new clip extends
  // the project and auto-extend a full-length music timeline to match.
  const prevMergedDurationRef = useRef(mergedDurationSec)

  // When the project grows (a new clip is added), a music track that was
  // previously covering the full film should auto-extend to the new end so the
  // new clip isn't silent. A manually-shortened timeline is left untouched.
  useEffect(() => {
    const prev = prevMergedDurationRef.current
    const next = mergedDurationSec
    prevMergedDurationRef.current = next
    const newEnd = resolveMusicTimelineEnd({
      prevDurationSec: prev,
      nextDurationSec: next,
      hasMusic: Boolean(musicUrl),
      hasMusicRange: musicRange[1] > musicRange[0],
      timeline: musicTimeline,
    })
    if (newEnd !== null) {
      setMusicTimeline(([start]) => [start, newEnd])
    }
  }, [mergedDurationSec, musicUrl, musicRange, musicTimeline])



  const previewItem = useMemo<PreviewItem | null>(() => {
    // While a Make Full Film batch is generating, keep the central preview
    // empty (only per-card loading/progress shows) until the whole batch
    // settles and auto-opens.
    if (isAutoFilming) return null
    // Highest priority: the transient Final Film output (not a card).
    if (lastMergedPreview) {
      const synthetic: JobDetail = {
        id: '__final_film_preview__',
        status: 'completed',
        input_prompt: lastMergedPreview.clipCount === 1
          ? 'Final clip — soundtrack applied'
          : `Final merged video — ${lastMergedPreview.clipCount} clips`,
        provider_key: 'merged',
        model_key: 'browser-canvas',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        video: {
          id: '__final_film_preview__',
          storage_path: lastMergedPreview.url,
          thumbnail_url: null,
          aspect_ratio: lastMergedPreview.ratio,
          duration: null,
        },
      }
      return { kind: 'video', job: synthetic }
    }
    if (previewVideoId) {
      const found = displayedClips.find((c) => c.id === previewVideoId)
      if (found) {
        return found.kind === 'video'
          ? { kind: 'video', job: found.job }
          : { kind: 'image', image: found.image }
      }
    }
    if (previewDismissed) return null
    // A completed Make Full Film batch auto-opens its full sequence exactly
    // once. It is placed after manual selection + dismissal so the user can
    // still click a card or close it, and before the Library/sequence fallback
    // so it wins over the generic "2+ playable clips" auto-stitch.
    if (autoFilmPreview.active) {
      return {
        kind: 'sequence',
        autoPlayAttemptId: autoFilmPreview.active.batchId,
        clips: autoFilmPreview.active.clips.map((job) => ({
          kind: 'video' as const,
          id: job.id,
          createdAt: job.created_at,
          job,
        })),
      }
    }
    // When the user is viewing a Library project, lock the preview to that
    // exact merged project. Never substitute another Library entry.
    if (selectedProjectId) {
      const proj = visibleVideos.find((v) => v.id === selectedProjectId)
      if (proj && proj.video?.storage_path) return { kind: 'video', job: proj }
      // Fall through: if the project's merged asset isn't ready, prefer the
      // sequence of its source clips below — but only those, not the Library.
    }
    // When 2+ playable clips exist in the current workspace, default to the
    // live auto-stitched sequential preview so the user always sees the full
    // project — not just the most-recent clip — without paying to render
    // Final Film.
    if (playableSequenceClips.length >= 2) {
      return { kind: 'sequence', clips: playableSequenceClips }
    }
    // Restrict the single-clip fallback to clips actually present in the
    // current workspace (displayedClips). This prevents the newest Library
    // Final Film from leaking into the preview when the workspace is empty
    // or has only one clip.
    const videoClipsInWorkspace = displayedClips.filter((c) => c.kind === 'video')
    if (videoClipsInWorkspace.length > 0) {
      const playable = videoClipsInWorkspace.find(
        (c) => c.kind === 'video' && c.job.video?.storage_path,
      )
      const pick = (playable ?? videoClipsInWorkspace[0])
      if (pick.kind === 'video') return { kind: 'video', job: pick.job }
    }
    const firstImage = displayedClips.find((c) => c.kind === 'image')
    if (firstImage && firstImage.kind === 'image') return { kind: 'image', image: firstImage.image }
    return null
  }, [lastMergedPreview, displayedClips, previewVideoId, previewDismissed, autoFilmPreview.active, isAutoFilming, selectedProjectId, visibleVideos, playableSequenceClips])

  // Backwards-compat alias used by existing card highlight + start-frame code paths
  const previewVideo = previewItem?.kind === 'video' ? previewItem.job : null
  const previewImageDimensions = previewItem?.kind === 'image'
    ? validImageDimensions(previewItem.image.width, previewItem.image.height)
    : null
  const previewImageAspect = previewItem?.kind === 'image'
    ? imageAspectCss(previewItem.image.width, previewItem.image.height, ratioToCss(aspectRatio))
    : ratioToCss(aspectRatio)
  const previewImageWidth = previewImageDimensions
    ? `min(calc(100vw - 56rem), ${previewMaxHeightPx * previewImageDimensions.width / previewImageDimensions.height}px)`
    : ratioToWidth(aspectRatio)

  // True when the previewed video is an already-merged Final Film / Library
  // project. These have the contact overlay permanently burned in during merge,
  // so the live editable overlay layer must NOT be drawn on top (avoids dupes).
  const isMergedFinalPreview =
    previewItem?.kind === 'video' &&
    (previewItem.job.id === '__final_film_preview__' ||
      previewItem.job.provider_key === 'merged' ||
      (!!selectedProjectId && previewItem.job.id === selectedProjectId))

  // Live progress tick is handled by the global setProgressTick effect below
  // (re-renders once per second while any job is active), so the preview's
  // time-based pct advances naturally between API polls.

  const emptyStateLabel = useMemo(() => {
    if (isDragging) {
      return 'Drop context into the forge'
    }

    return hasComposerInput ? 'Shape the next version' : 'Start forging a prompt'
  }, [hasComposerInput, isDragging])

  // Non-destructive restore: on mount, re-hydrate `generatedVideos` and
  // `userImages` from the backend so the Pending column and source images
  // survive a page refresh. Items only ever leave memory when the user
  // explicitly deletes them via the Trash buttons.
  const hydrationRanRef = useRef<string | null>(null)
  useEffect(() => {
    if (!userId) return
    if (hydrationRanRef.current === userId) return
    hydrationRanRef.current = userId
    let cancelled = false
    setVideoColumnMessage(null)

    ;(async () => {
      try {
        const [summaries, imgRowsRes] = await Promise.all([
          jobOrchestratorGateway.listMyJobs().catch(() => [] as JobSummary[]),
          supabase
            .from('generator_user_images')
            .select('id, storage_path, created_at, still_duration_seconds, width, height, category')
            .eq('user_id', userId)
            .is('deleted_at', null)
            // Product photos live only in the Storage > Product Photos tab,
            // character images live only in the Character Sheet dialog,
            // reframe images (Product Ad > "Choose from products") live only in
            // "Previously made images" + Storage, and film covers are
            // project-scoped (coverImages). None must ever leak into the
            // workspace/drafts/library.
            .or('category.is.null,and(category.neq.product,category.neq.character,category.neq.reframe,category.neq.cover)'),
        ])
        if (cancelled) return

        const hiddenJobs = workspaceHiddenJobIds
        const visibleSummaries = summaries.filter((s) => !hiddenJobs.has(s.id))
        const hydrated = await hydrateJobs(visibleSummaries)
        if (cancelled) return
        if (hydrated.length > 0) {
          setGeneratedVideos((current) => hydrated.reduce((acc, j) => mergeJob(acc, j), current))
        }

        const imgRows = (imgRowsRes.data ?? []) as UserImageItem[]
        const visibleImages = await signUserImageRows(
          imgRows.filter(
            (r) =>
              !workspaceHiddenImageIds.has(r.id) &&
              (r.category ?? 'general') !== 'product' &&
              (r.category ?? 'general') !== 'character' &&
              (r.category ?? 'general') !== 'reframe' &&
              (r.category ?? 'general') !== 'cover',
          ),
        )
        if (cancelled) return
        if (visibleImages.length > 0) {
          setUserImages((current) => {
            const known = new Set(current.map((i) => i.id))
            const merged = [...current]
            for (const img of visibleImages) if (!known.has(img.id)) merged.push(img)
            return merged.sort(
              (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
            )
          })
        }
      } catch (err) {
        console.error('Workspace restore failed', err)
      } finally {
        // Mark hydration complete whether it succeeded or failed: the
        // manual-order cleanup effect waits on this flag before pruning the
        // persisted order against the clip list. On failure the clip list is
        // whatever is already in memory, and pruning proceeds against that
        // rather than hanging forever.
        if (!cancelled) setWorkspaceHydrated(true)
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  const handlePickImage = () => {
    if (isUploadingImage) return
    imageUploadInputRef.current?.click()
  }

  const handleImageSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !userId) return
    if (!file.type.startsWith('image/')) {
      setVideoColumnMessage('Please choose an image file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setVideoColumnMessage('Image must be smaller than 10 MB.')
      return
    }
    setIsUploadingImage(true)
    setVideoColumnMessage(null)
    resumeSelectedProject()
    try {
      const intrinsicDimensions = await readImageFileDimensions(file)
      const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png'
      const path = `${userId}/${crypto.randomUUID()}.${ext}`
      const up = await supabase.storage
        .from(USER_IMAGES_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false })
      if (up.error) throw up.error
      if (!up.data?.path) throw new Error('upload did not persist')
      const { data: pub } = supabase.storage.from(USER_IMAGES_BUCKET).getPublicUrl(path)
      const publicUrl = pub.publicUrl
      const imageGroupId = ensureActiveDraftGroupId() ?? null
      const { data: row, error: insErr } = await supabase
        .from('generator_user_images')
        .insert({
          user_id: userId,
          storage_path: publicUrl,
          size_bytes: file.size,
          mime_type: file.type,
          width: intrinsicDimensions?.width ?? null,
          height: intrinsicDimensions?.height ?? null,
          draft_group_id: imageGroupId,
        })
        .select('id, storage_path, created_at, still_duration_seconds, width, height, draft_group_id')
        .single()
      if (insErr) throw insErr
      const signedRow = { ...(row as UserImageItem), storage_path: await signUserImageUrl((row as UserImageItem).storage_path) }
      setUserImages((prev) => [signedRow, ...prev])
      markNewImage(signedRow.id)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.'
      setVideoColumnMessage(`Image upload failed: ${msg}`)
    } finally {
      setIsUploadingImage(false)
    }
  }

  const createProductFolder = () => {
    const name = normalizeProductFolderName(productFolderName)
    if (!name) {
      setProductUploadError('Enter a product folder name first.')
      return
    }
    const duplicate = archiveProductGroups.some(
      (group) => productFolderNameKey(group.name) === productFolderNameKey(name),
    ) || (draftProductFolder !== null && productFolderNameKey(draftProductFolder.name) === productFolderNameKey(name))
    if (duplicate) {
      setProductUploadError('A product folder with this name already exists. Open it to add more angles.')
      return
    }
    const storageFolderId = crypto.randomUUID()
    const folder = { groupId: `folder:${storageFolderId}`, name, storageFolderId }
    setDraftProductFolder(folder)
    setActiveProductFolder(folder)
    // Selection is scoped to what is on screen, but the state is not — ids
    // ticked in another folder survive the switch and stay armed for bulk
    // delete while the UI shows a folder they do not belong to. Closing a
    // folder already clears it; entering one has to as well, or the delete
    // button acts on photos the user can no longer see.
    setSelectedArchiveIds(new Set())
    setProductFolderName('')
    setProductUploadError(null)
    setIsCreatingProductFolder(false)
    // Persist the folder immediately — without this an empty folder (no
    // photos uploaded yet) has no row anywhere and disappears on reload; the
    // draft slot above is in-memory only. Optimistically add it to
    // productFolders too so archiveProductGroups already carries it before
    // the round-trip completes.
    setProductFolders((prev) => [{ storageFolderId, name }, ...prev])
    if (userId) {
      void supabase
        .from('product_folders')
        .insert({ user_id: userId, storage_folder_id: storageFolderId, name })
        .then(({ error }) => {
          if (error) setProductUploadError(`Folder was not saved: ${error.message}`)
        })
    }
  }

  const openProductFolder = (group: ProductPhotoGroup<UserImageItem>) => {
    // storedProductFolderId needs a photo row to read the folder id from; an
    // empty folder (a persisted row with no photos uploaded yet) has none, so
    // fall back to the persisted product_folders record. Resolved ONCE, before
    // activating, rather than activating with an undefined id and correcting
    // it afterwards.
    const hasPhotos = group.photos.length > 0
    const storageFolderId = hasPhotos
      ? storedProductFolderId(group.photos[0])
      : productFolderStorageId(group, productFolders)

    // A null id is CORRECT for a legacy title-grouped folder — its photos live
    // at the flat path and handleProductPhotoSelected's fallback puts new ones
    // there too, which is where the rest of that group already is. So only the
    // EMPTY case is guarded: an empty group exists solely because a
    // product_folders row produced it, so an unresolvable id there means the
    // record has not arrived, and activating anyway would send uploads to the
    // flat path — outside the folder on screen. They would then reappear as a
    // second, title-grouped folder of the same name, since the rows still carry
    // the folder name as their title.
    if (!hasPhotos && !storageFolderId) {
      setProductUploadError('This folder is still loading. Try again in a moment.')
      return
    }

    setActiveProductFolder({ groupId: group.id, name: group.name, storageFolderId })
    setSelectedArchiveIds(new Set())
    setProductUploadError(null)
  }

  const handlePickProductPhoto = () => {
    if (isUploadingProductPhoto || !activeProductFolder) return
    productPhotoInputRef.current?.click()
  }

  const handleProductPhotoSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0 || !userId || !activeProductFolder) return
    setProductUploadError(null)
    setIsUploadingProductPhoto(true)
    const errors: string[] = []
    let uploadedCount = 0
    try {
      const folder = activeProductFolder
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          errors.push(`${file.name}: not an image`)
          continue
        }
        if (file.size > 10 * 1024 * 1024) {
          errors.push(`${file.name}: must be smaller than 10 MB`)
          continue
        }
        try {
          const objectId = crypto.randomUUID()
          const path = folder.storageFolderId
            ? productPhotoStoragePath(userId, folder.storageFolderId, objectId, file.name)
            : `${userId}/${objectId}.${(file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png'}`
          const up = await supabase.storage
            .from(USER_IMAGES_BUCKET)
            .upload(path, file, { contentType: file.type, upsert: false })
          if (up.error) throw up.error
          if (!up.data?.path) throw new Error('upload did not persist')
          const { data: row, error: insErr } = await supabase
            .from('generator_user_images')
            .insert({
              user_id: userId,
              storage_path: path,
              size_bytes: file.size,
              mime_type: file.type,
              category: 'product',
              title: folder.name,
            })
            .select('id, storage_path, created_at, still_duration_seconds, width, height, category, title, description')
            .single()
          if (insErr) throw insErr
          const signedRow = { ...(row as UserImageItem), storage_path: await signUserImageUrl((row as UserImageItem).storage_path) }
          setArchiveProductImages((prev) => mergeUserImageRows(prev, [signedRow]))
          uploadedCount += 1
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'upload failed'
          errors.push(`${file.name}: ${msg}`)
        }
      }
      if (uploadedCount > 0 && draftProductFolder?.groupId === folder.groupId) {
        setDraftProductFolder(null)
      }
      if (errors.length > 0) {
        setProductUploadError(
          `${uploadedCount} uploaded, ${errors.length} failed: ${errors.join('; ')}`,
        )
      }
    } finally {
      setIsUploadingProductPhoto(false)
    }
  }

  const handlePickCaptionFiles = () => {
    if (isImportingCaptions) return
    captionFilesInputRef.current?.click()
  }

  // Bulk-attach descriptions from .txt files. Each text file is matched to the
  // product photo whose base name (title or original file name) equals the text
  // file's base name (e.g. circular_tie_001.txt → circular_tie_001.jpg). The
  // file's contents become that image's "Describe for AI" description.
  const handleCaptionFilesSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0 || !userId) return
    setCaptionImportStatus(null)
    setIsImportingCaptions(true)
    const norm = (s: string) =>
      s.replace(/\.[^/.]+$/, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
    // Build a lookup of current product images by normalized base name.
    //
    // Folders changed what a title means. Every angle uploaded into a folder is
    // written with `title: folder.name`, so a title-keyed map collapses a whole
    // folder to one entry and `!byName.has(key)` silently keeps whichever angle
    // came back first — a caption file would land on an arbitrary angle and the
    // rest would be unreachable.
    //
    // Not fixed by keying off the storage basename, which is the obvious
    // suggestion: new uploads are stored as `{uuid}.{ext}`, so no caption file a
    // person would ever name can match one. The name that exists on disk and on
    // screen is the FOLDER name, so a caption now applies to the folder — every
    // angle in it — which is coherent under the new model instead of arbitrary.
    // Legacy title-grouped rows keep matching one image each, as before.
    const byName = new Map<string, UserImageItem[]>()
    for (const group of archiveProductGroups) {
      const key = norm(group.name)
      if (!key) continue
      const existing = byName.get(key)
      if (existing) existing.push(...group.photos)
      else byName.set(key, [...group.photos])
    }
    let matched = 0
    const unmatched: string[] = []
    const errors: string[] = []
    try {
      for (const file of files) {
        const isText = file.type.startsWith('text/') || /\.(txt|md|csv)$/i.test(file.name)
        if (!isText) {
          errors.push(`${file.name}: not a text file`)
          continue
        }
        if (file.size > 1024 * 1024) {
          errors.push(`${file.name}: must be smaller than 1 MB`)
          continue
        }
        const key = norm(file.name)
        const targets = byName.get(key)
        // Captions are an owner action: shared (read-only) photos must never
        // be caption targets. The owner-filtered DB update below would change
        // no shared rows, but the local sync would still rewrite their
        // descriptions and report success — filter to owned photos first.
        const ownedTargets = (targets ?? []).filter((t) => !t.user_id || t.user_id === userId)
        if (ownedTargets.length === 0) {
          unmatched.push(file.name)
          continue
        }
        let text = ''
        try {
          text = (await file.text()).trim().slice(0, 2000)
        } catch {
          errors.push(`${file.name}: could not read`)
          continue
        }
        if (!text) {
          errors.push(`${file.name}: empty`)
          continue
        }
        try {
          const targetIds = ownedTargets.map((t) => t.id)
          const { error } = await supabase
            .from('generator_user_images')
            .update({ description: text })
            .in('id', targetIds)
            .eq('user_id', userId)
          if (error) throw error
          const idSet = new Set(targetIds)
          setArchiveProductImages((prev) =>
            prev.map((i) => (idSet.has(i.id) ? { ...i, description: text } : i)),
          )
          setProductDescDraft((prev) => {
            const next = { ...prev }
            for (const id of targetIds) next[id] = text
            return next
          })
          syncProductDescriptions(targetIds, text)
          matched += 1
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'update failed'
          errors.push(`${file.name}: ${msg}`)
        }
      }
      const parts: string[] = [`${matched} caption${matched === 1 ? '' : 's'} attached`]
      if (unmatched.length > 0) parts.push(`${unmatched.length} unmatched (no image with that name): ${unmatched.slice(0, 5).join(', ')}${unmatched.length > 5 ? '…' : ''}`)
      if (errors.length > 0) parts.push(`${errors.length} failed: ${errors.slice(0, 5).join('; ')}`)
      setCaptionImportStatus(parts.join(' • '))
    } finally {
      setIsImportingCaptions(false)
    }
  }





  const startRenameProduct = (img: UserImageItem) => {
    setRenamingProductId(img.id)
    setRenameProductValue(img.title ?? '')
  }

  const cancelRenameProduct = () => {
    setRenamingProductId(null)
    setRenameProductValue('')
  }

  const renameProductPhoto = async (imageId: string) => {
    if (!userId || refuseIfShared(imageId)) return
    const nextTitle = renameProductValue.trim().slice(0, 100) || null
    try {
      const { error } = await supabase
        .from('generator_user_images')
        .update({ title: nextTitle })
        .eq('id', imageId)
        .eq('user_id', userId)
      if (error) throw error
      setArchiveProductImages((prev) =>
        prev.map((i) => (i.id === imageId ? { ...i, title: nextTitle } : i)),
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not rename.'
      setProductUploadError(`Rename failed: ${msg}`)
    } finally {
      cancelRenameProduct()
    }
  }

  function syncProductDescriptions(imageIds: string[], description: string | null) {
    if (currentProductIdentitiesKey.current !== projectProductIdentitiesKey) return
    const updates = productDescriptionUpdates(archiveProductGroups, imageIds, description)
    for (const [id, value] of updates) editedProductDescriptions.current.set(id, value)
    setProjectProductIdentities((current) => applyProductDescriptionUpdates(current, updates))
    if (projectProductIdentitiesKey) {
      try {
        persistProductDescriptionUpdates(window.localStorage, projectProductIdentitiesKey, updates)
      } catch { /* Storage may be unavailable; the saved database description remains valid. */ }
    }
  }

  // Persist the per-image AI description. Called on blur so typing stays smooth.
  const saveProductDescription = async (imageId: string) => {
    if (!userId || refuseIfShared(imageId)) return
    const draft = productDescDraft[imageId]
    if (draft === undefined) return
    const current = archiveProductImages.find((i) => i.id === imageId)?.description ?? ''
    const next = draft.trim().slice(0, 2000)
    if (next === (current ?? '')) return
    const value = next || null
    try {
      const { error } = await supabase
        .from('generator_user_images')
        .update({ description: value })
        .eq('id', imageId)
        .eq('user_id', userId)
      if (error) throw error
      setArchiveProductImages((prev) =>
        prev.map((i) => (i.id === imageId ? { ...i, description: value } : i)),
      )
      // Keep a pinned/selected product's description in sync with edits.
      syncProductDescriptions([imageId], value)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save description.'
      setProductUploadError(`Description save failed: ${msg}`)
    }
  }

  const handleDeleteUserImage = async (imageId: string) => {
    if (refuseIfShared(imageId)) return
    unmarkActiveImages([imageId])
    if (!userId) return
    const prev = userImages
    setUserImages((curr) => curr.filter((i) => i.id !== imageId))
    setArchiveImages((curr) => curr.filter((i) => i.id !== imageId))
    setArchiveProductImages((curr) => curr.filter((i) => i.id !== imageId))
    // Also drop it from any per-project image snapshot it belonged to.
    {
      const nextMap: Record<string, UserImageItem[]> = {}
      let changed = false
      for (const [mid, imgs] of Object.entries(projectSourceImages)) {
        const filtered = imgs.filter((i) => i.id !== imageId)
        if (filtered.length !== imgs.length) changed = true
        nextMap[mid] = filtered
      }
      if (changed) {
        setProjectSourceImages(nextMap)
        persistProjectSourceImages(nextMap)
      }
    }
    // Mirror the job-delete cleanup for drafts: prune image from every draft
    // snapshot, drop any draft entry that becomes empty, and tombstone it so
    // the orphan-backfill effect cannot resurrect a ghost "1 clip" card.
    {
      const nextDraftImgs: Record<string, UserImageItem[]> = {}
      let imgsChanged = false
      for (const [did, imgs] of Object.entries(draftSourceImages)) {
        const filtered = imgs.filter((i) => i.id !== imageId)
        if (filtered.length !== imgs.length) imgsChanged = true
        nextDraftImgs[did] = filtered
      }
      if (imgsChanged) {
        setDraftSourceImages(nextDraftImgs)
        persistDraftSourceImages(nextDraftImgs)
      }

      const emptyDraftIds = new Set<string>()
      for (const did of new Set([
        ...Object.keys(nextDraftImgs),
        ...Object.keys(draftSourceJobs),
      ])) {
        const clipsLeft = (draftSourceJobs[did] ?? []).length
        const imgsLeft = (nextDraftImgs[did] ?? draftSourceImages[did] ?? []).length
        if (clipsLeft === 0 && imgsLeft === 0) emptyDraftIds.add(did)
      }
      if (emptyDraftIds.size > 0) {
        setDraftEntries((p) => {
          const next = p.filter((d) => !emptyDraftIds.has(d.id))
          if (next.length === p.length) return p
          persistDraftEntries(next)
          return next
        })
        // Tombstone so the backfill effect doesn't recreate the same draft.
        const tombstones = new Set<string>([...deletedDraftIds, ...emptyDraftIds])
        // Also tombstone the inferred orphan-image id form so a re-uploaded
        // image with a new id is the only thing that can produce a new card.
        tombstones.add(`draft-orphan-img-${imageId}`)
        setDeletedDraftIds(tombstones)
        if (deletedDraftIdsKey) {
          try { window.localStorage.setItem(deletedDraftIdsKey, JSON.stringify(Array.from(tombstones))) } catch { /* ignore */ }
        }
        if (activeDraftId && emptyDraftIds.has(activeDraftId)) {
          setActiveDraftId(null)
          persistActiveDraftId(null)
        }
        if (selectedProjectId && emptyDraftIds.has(selectedProjectId)) {
          setSelectedProjectId(null)
        }
      }
    }
    try {
      // Server-side, permanent delete (DB row + storage file).
      await generatorUiGateway.deleteUserImage(imageId)
    } catch (err) {
      setUserImages(prev)
      const msg = err instanceof ApiError ? err.message : (err as Error).message
      setVideoColumnMessage(`Could not delete image: ${msg}`)
    }
  }

  const updateImageDuration = (imageId: string, secondsRaw: number) => {
    const seconds = Math.max(1, Math.min(15, Math.round(secondsRaw) || 1))
    setUserImages((curr) => curr.map((i) => (i.id === imageId ? { ...i, still_duration_seconds: seconds } : i)))
    void supabase
      .from('generator_user_images')
      .update({ still_duration_seconds: seconds })
      .eq('id', imageId)
  }

  // ----- Upload an existing video file as a real History card -----
  // Mirrors the Generated-video pipeline so the resulting card supports
  // every existing feature (trim/Apply, delete, drag, transitions, Final
  // Film, persistence across refresh).
  async function handleUploadVideoFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!userId) {
      setVideoColumnMessage('Sign in to upload a video.')
      return
    }
    if (!file.type.startsWith('video/')) {
      setVideoColumnMessage('Please choose a video file (mp4, webm, mov…).')
      return
    }
    const MAX_BYTES = 1024 * 1024 * 1024
    if (file.size > MAX_BYTES) {
      setVideoColumnMessage('Video is larger than 1GB. Please choose a smaller file.')
      return
    }

    setIsUploadingVideo(true)
    setVideoColumnMessage(null)
    resumeSelectedProject()

    // Probe duration + intrinsic size from the file in-browser.
    const probe = await new Promise<{ duration: number; width: number; height: number } | null>((resolve) => {
      const url = URL.createObjectURL(file)
      const v = document.createElement('video')
      v.preload = 'metadata'
      v.muted = true
      v.onloadedmetadata = () => {
        const result = {
          duration: Number.isFinite(v.duration) ? v.duration : 0,
          width: v.videoWidth || 0,
          height: v.videoHeight || 0,
        }
        URL.revokeObjectURL(url)
        resolve(result)
      }
      v.onerror = () => { URL.revokeObjectURL(url); resolve(null) }
      v.src = safeMediaUrl(url) ?? ''
    })

    let pickedRatio: '16:9' | '1:1' | '9:16' | undefined
    if (probe && probe.width > 0 && probe.height > 0) {
      const r = probe.width / probe.height
      pickedRatio = r > 1.2 ? '16:9' : r < 0.85 ? '9:16' : '1:1'
    }
    const durationSeconds = probe && probe.duration > 0 ? Math.round(probe.duration) : undefined

    // Upload to the user-videos bucket inside the user's own folder.
    const extGuess = (file.name.split('.').pop() || 'mp4').toLowerCase()
    const ext = /^[a-z0-9]{2,5}$/.test(extGuess) ? extGuess : 'mp4'
    const path = `${userId}/upload-${Date.now()}-${crypto.randomUUID()}.${ext}`
    let uploadedPath: string | null = null
    try {
      const up = await supabase.storage
        .from('user-videos')
        .upload(path, file, { contentType: file.type || 'video/mp4', upsert: false })
      if (up.error) throw new Error(up.error.message)
      uploadedPath = path
      const { data } = supabase.storage.from('user-videos').getPublicUrl(path)
      const publicUrl = data.publicUrl

      // Persist a real job + asset row server-side so the card shows up
      // through the same listMyJobs/getJob pipeline as generated videos.
      const detail = await jobOrchestratorGateway.createUploadedVideoJob({
        storagePath: publicUrl,
        durationSeconds,
        aspectRatio: pickedRatio,
        prompt: file.name,
      })

      // Drop into state immediately so the card appears without a refresh.
      // Stamp it into the active draft (like generated clips) so it shows as a
      // working-clip card instead of being filtered out as an orphan draft.
      setGeneratedVideos((current) => mergeJob(current, detail))
      markNewClip(detail.id)
    } catch (err) {
      // Roll back the storage upload if the DB step failed.
      if (uploadedPath) {
        try { await supabase.storage.from('user-videos').remove([uploadedPath]) } catch { /* ignore */ }
      }
      const msg = err instanceof Error ? err.message : 'Upload failed'
      setVideoColumnMessage(`Could not upload video: ${msg}`)
    } finally {
      setIsUploadingVideo(false)
    }
  }

  useEffect(() => {
    // Read-only projects (e.g. a finalized Film opened inside the Rebar OS
    // iframe) are already terminal — never poll. A finalized/merged clip can
    // report a non-standard status or a "completed" status without a
    // storage_path, which would otherwise keep getJob() firing forever and
    // freeze the page.
    if (isReadOnlyProject) {
      if (pollTimerRef.current) {
        window.clearTimeout(pollTimerRef.current)
        pollTimerRef.current = null
      }
      pollFailureCountRef.current = 0
      return
    }

    const timedOutCompletedJobs = generatedVideos.filter(completedWithoutVideoTimedOut)
    if (timedOutCompletedJobs.length > 0) {
      setGeneratedVideos((currentJobs) =>
        currentJobs.map((job) => completedWithoutVideoTimedOut(job) ? failCompletedWithoutVideo(job) : job),
      )
      setVideoColumnMessage('Render finished without a playable video. Please try again.')
      return
    }

    const activeJobs = generatedVideos.filter((job) => isJobAwaitingResolution(job))

    if (activeJobs.length === 0) {
      if (pollTimerRef.current) {
        window.clearTimeout(pollTimerRef.current)
        pollTimerRef.current = null
      }
      pollFailureCountRef.current = 0
      return
    }

    // Adaptive backoff: longer-running jobs poll less frequently to reduce load
    // and transient-failure surface. 4s baseline, +2s per 30s elapsed, max 20s.
    const oldestStartMs = Math.min(
      ...activeJobs.map((j) => {
        const t = Date.parse(j.created_at)
        return Number.isFinite(t) ? t : Date.now()
      }),
    )
    const elapsedMs = Math.max(0, Date.now() - oldestStartMs)
    const interval = Math.min(20_000, 4_000 + Math.floor(elapsedMs / 30_000) * 2_000)

    const POLL_ERROR_MSG = 'Could not refresh render status.'
    const FAILURE_THRESHOLD = 3

    pollTimerRef.current = window.setTimeout(async () => {
      // Independent per-job requests: one transient failure must not poison the
      // whole batch. Surface a banner only after several consecutive total-failures.
      const settled = await Promise.allSettled(
        activeJobs.map(async (job) => ({ jobId: job.id, detail: await jobOrchestratorGateway.getJob(job.id) })),
      )
      // Protect drafts: any job referenced by an active draft snapshot must
      // never be silently dropped on a transient "missing" poll error, only
      // when the user explicitly deletes the draft or finalizes it.
      const draftProtectedIds = new Set<string>()
      for (const arr of Object.values(draftSourceJobs)) {
        for (const c of arr) draftProtectedIds.add(c.id)
      }
      const missingJobIds = settled
        .filter((r): r is PromiseRejectedResult => r.status === 'rejected' && isMissingJobError(r.reason))
        .map((r) => activeJobs[settled.indexOf(r)]?.id)
        .filter((id): id is string => Boolean(id) && !draftProtectedIds.has(id))
      const fulfilled = settled
        .filter((r): r is PromiseFulfilledResult<{ jobId: string; detail: JobDetail }> => r.status === 'fulfilled')
        .map((r) => failCompletedWithoutVideo(r.value.detail))
      const allFailed = fulfilled.length === 0 && settled.length > 0

      if (missingJobIds.length > 0) {
        setGeneratedVideos((currentJobs) => currentJobs.filter((job) => !missingJobIds.includes(job.id)))
        unmarkActiveJobs(missingJobIds)
      }

      if (fulfilled.length > 0) {
        setGeneratedVideos((currentJobs) =>
          fulfilled.reduce((jobs, refreshedJob) => mergeJob(jobs, refreshedJob), currentJobs),
        )
      }

      if (allFailed && missingJobIds.length !== activeJobs.length) {
        pollFailureCountRef.current += 1
        if (pollFailureCountRef.current >= FAILURE_THRESHOLD) {
          const lastErr = settled.find(
            (r) => r.status === 'rejected' && !isMissingJobError(r.reason),
          ) as PromiseRejectedResult | undefined
          const reason = lastErr?.reason
          setVideoColumnMessage(
            reason instanceof ApiError ? `${reason.code}: ${reason.message}` : POLL_ERROR_MSG,
          )
        }
      } else if (missingJobIds.length > 0) {
        pollFailureCountRef.current = 0
      } else {
        pollFailureCountRef.current = 0
        // Auto-clear stale poll-error banner once we recover.
        setVideoColumnMessage((current) => {
          if (!current) return current
          if (current === POLL_ERROR_MSG || current.endsWith(POLL_ERROR_MSG)) return null
          return current
        })
      }
    }, interval)

    return () => {
      if (pollTimerRef.current) {
        window.clearTimeout(pollTimerRef.current)
        pollTimerRef.current = null
      }
    }
  }, [generatedVideos, isReadOnlyProject, draftSourceJobs, unmarkActiveJobs])

  // When a job that has a pending end-frame append completes, merge a 2s
  // still clip of the End image to the end of the video and replace the
  // job's video with the merged output.
  useEffect(() => {
    if (!userId) return
    const pendingIds = Object.keys(pendingEndAppends)
    if (pendingIds.length === 0) return

    pendingIds.forEach((jobId) => {
      if (processingEndAppendRef.current.has(jobId)) return
      const job = generatedVideos.find((j) => j.id === jobId)
      if (!job) return
      if (normalizeStatus(job.status) !== 'completed') return
      if (!job.video?.storage_path) return

      const endImageUrl = pendingEndAppends[jobId]
      processingEndAppendRef.current.add(jobId)

      ;(async () => {
        try {
          const proxiedSrc = await proxiedVideoUrl(job.video!.storage_path)
          const stillClipBlob = await imageUrlToClip(endImageUrl, 2)

          // Upload the still clip to storage so mergeVideoUrls can fetch it.
          const stillPath = `${userId}/end-still-${Date.now()}-${crypto.randomUUID()}.webm`
          const { error: stillErr } = await supabase.storage
            .from(MERGED_BUCKET)
            .upload(stillPath, stillClipBlob, { contentType: 'video/webm', upsert: false })
          if (stillErr) throw new Error(stillErr.message)
          const stillPublic = supabase.storage.from(MERGED_BUCKET).getPublicUrl(stillPath).data.publicUrl
          const stillPlayable = await proxiedVideoUrl(stillPublic)

          const mergeRes = await mergeVideoUrls([proxiedSrc, stillPlayable])
          const mergedPath = `${userId}/with-end-${Date.now()}-${crypto.randomUUID()}.${mergeRes.extension}`
          const { error: upErr } = await supabase.storage
            .from(MERGED_BUCKET)
            .upload(mergedPath, mergeRes.blob, { contentType: mergeRes.mimeType, upsert: false })
          if (upErr) throw new Error(upErr.message)
          const mergedPublic = supabase.storage.from(MERGED_BUCKET).getPublicUrl(mergedPath).data.publicUrl

          // Replace the job's video URL in local state so the UI shows the
          // merged version (with the End frame appended).
          setGeneratedVideos((current) =>
            current.map((j) =>
              j.id === jobId && j.video
                ? { ...j, video: { ...j.video, storage_path: mergedPublic } }
                : j,
            ),
          )
        } catch (err) {
          console.error('[end-append] failed', err)
          setVideoColumnMessage(
            `Could not append End frame to video: ${err instanceof Error ? err.message : 'unknown error'}`,
          )
        } finally {
          // Remove from pending map regardless of outcome to avoid retry loops.
          setPendingEndAppends((current) => {
            if (!(jobId in current)) return current
            const next = { ...current }
            delete next[jobId]
            persistPendingEndAppends(next)
            return next
          })
          processingEndAppendRef.current.delete(jobId)
        }
      })()
    })
  }, [generatedVideos, pendingEndAppends, userId, persistPendingEndAppends])

  // Mirror of the end-append effect, but PREPENDS the Start frame as a 2s
  // still clip to the front of the generated text-to-video output.
  useEffect(() => {
    if (!userId) return
    const pendingIds = Object.keys(pendingStartPrepends)
    if (pendingIds.length === 0) return

    pendingIds.forEach((jobId) => {
      if (processingStartPrependRef.current.has(jobId)) return
      const job = generatedVideos.find((j) => j.id === jobId)
      if (!job) return
      if (normalizeStatus(job.status) !== 'completed') return
      if (!job.video?.storage_path) return

      const startImageUrl = pendingStartPrepends[jobId]
      processingStartPrependRef.current.add(jobId)

      ;(async () => {
        try {
          const proxiedSrc = await proxiedVideoUrl(job.video!.storage_path)
          const stillClipBlob = await imageUrlToClip(startImageUrl, 2)

          const stillPath = `${userId}/start-still-${Date.now()}-${crypto.randomUUID()}.webm`
          const { error: stillErr } = await supabase.storage
            .from(MERGED_BUCKET)
            .upload(stillPath, stillClipBlob, { contentType: 'video/webm', upsert: false })
          if (stillErr) throw new Error(stillErr.message)
          const stillPublic = supabase.storage.from(MERGED_BUCKET).getPublicUrl(stillPath).data.publicUrl
          const stillPlayable = await proxiedVideoUrl(stillPublic)

          // Prepend: still clip first, then the generated video.
          const mergeRes = await mergeVideoUrls([stillPlayable, proxiedSrc])
          const mergedPath = `${userId}/with-start-${Date.now()}-${crypto.randomUUID()}.${mergeRes.extension}`
          const { error: upErr } = await supabase.storage
            .from(MERGED_BUCKET)
            .upload(mergedPath, mergeRes.blob, { contentType: mergeRes.mimeType, upsert: false })
          if (upErr) throw new Error(upErr.message)
          const mergedPublic = supabase.storage.from(MERGED_BUCKET).getPublicUrl(mergedPath).data.publicUrl

          setGeneratedVideos((current) =>
            current.map((j) =>
              j.id === jobId && j.video
                ? { ...j, video: { ...j.video, storage_path: mergedPublic } }
                : j,
            ),
          )
        } catch (err) {
          console.error('[start-prepend] failed', err)
          setVideoColumnMessage(
            `Could not prepend Start frame to video: ${err instanceof Error ? err.message : 'unknown error'}`,
          )
        } finally {
          setPendingStartPrepends((current) => {
            if (!(jobId in current)) return current
            const next = { ...current }
            delete next[jobId]
            persistPendingStartPrepends(next)
            return next
          })
          processingStartPrependRef.current.delete(jobId)
        }
      })()
    })
  }, [generatedVideos, pendingStartPrepends, userId, persistPendingStartPrepends])

  // NOTE: The per-second progress animation is intentionally NOT driven from a
  // page-wide re-render here. A previous `setInterval(() => setProgressTick(...))`
  // re-rendered the entire DashboardPage every second while a job was active,
  // which forced the Preview <video> subtree to re-render once per second and
  // caused visible playback stutter/lag. The 1s tick now lives inside the small
  // `LiveJobProgress` component so only the tiny progress widgets re-render.

  function openFileUpload(target: UploadTarget) {
    setUploadTarget(target)
    fileInputRef.current?.click()
  }

  function handleReframeAsStart(url: string, ratio: Ratio) {
    setGenerationMode('image-to-video')
    if (!lockedRatio) setAspectRatio(ratio)
    setUploadedFiles((cur) => [
      ...cur,
      {
        id: Date.now(),
        name: `reframed-${ratio.replace(':', 'x')}.png`,
        size: 0,
        target: 'Start',
        type: 'image/png',
        status: 'ready',
        url,
        error: null,
      },
    ])
    setIsReframeOpen(false)
  }

  // Restaging the product as the Start frame happens on its own — on product
  // select and on an aspect change — so it must never clobber a frame the user
  // put there. A Start frame this page staged from a product is ours to
  // replace; anything else is the user's answer to "what should this clip open
  // on", and an aspect chip is not a request to discard it.
  //
  // (Gating on "no Start frame at all" would instead break the feature outright:
  // the product-select handler stages one, so every later aspect change would
  // see a Start frame present and skip the restage that is the point of it.)
  function canRestageProductStartFrame(): boolean {
    const startFrame = uploadedFiles.find((file) => file.target === 'Start')
    return !startFrame || startFrame.source === 'product'
  }

  // Stage an existing image (clip or archive) as the composer Start frame,
  // switch to image-to-video, and scroll the composer into view.
  // The image must be re-staged into the wan-frames bucket because the
  // jobs-create validator only accepts firstFrameUrl under wan-frames/{userId}/.
  async function handleUseImageAsStart(url: string, productAspect?: Ratio): Promise<boolean> {
    if (!url) return false
    setGenerationMode('image-to-video')
    const seedId = Date.now()
    setUploadedFiles((cur) => [
      ...cur.filter((f) => f.target !== 'Start'),
      {
        id: seedId,
        name: `start-${seedId}.png`,
        size: 0,
        target: 'Start',
        type: 'image/png',
        status: 'uploading',
        url: null,
        error: null,
        ...(productAspect ? { source: 'product' as const } : {}),
      },
    ])
    try {
      document.getElementById('composer-start-frame')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } catch { /* ignore */ }

    const userId = session?.user?.id
    try {
      if (!userId) throw new Error('Sign in before using an image as a frame')
      const startFrameUrl = productAspect
        ? await prepareProductStartFrameImage(url, productAspect)
        : url
      const res = await fetch(startFrameUrl)
      if (!res.ok) throw new Error(`Could not read image (HTTP ${res.status})`)
      const blob = await res.blob()
      const storagePath = `${userId}/start-${Date.now()}-${crypto.randomUUID()}.png`
      const { error: upErr } = await supabase.storage
        .from(FRAMES_BUCKET)
        .upload(storagePath, blob, { contentType: blob.type || 'image/png', upsert: false })
      if (upErr) throw new Error(upErr.message)
      const { data } = supabase.storage.from(FRAMES_BUCKET).getPublicUrl(storagePath)
      const displayUrl = await signFramesUrl(storagePath).catch(() => data.publicUrl)
      setUploadedFiles((current) =>
        current.map((f) =>
          f.id === seedId
            ? { ...f, status: 'ready', url: displayUrl, size: blob.size, error: null }
            : f,
        ),
      )
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not stage image as frame'
      setUploadedFiles((current) =>
        current.map((f) =>
          f.id === seedId ? { ...f, status: 'failed', error: msg } : f,
        ),
      )
      return false
    }
  }

  async function uploadFrameFile(file: File, target: UploadTarget, fileId: number) {
    const userId = session?.user?.id
    if (!userId) {
      setUploadedFiles((currentFiles) => currentFiles.map((uploadedFile) => (
        uploadedFile.id === fileId
          ? { ...uploadedFile, status: 'failed', error: 'Sign in before uploading frames' }
          : uploadedFile
      )))
      return
    }

    if (!file.type.startsWith('image/')) {
      setUploadedFiles((currentFiles) => currentFiles.map((uploadedFile) => (
        uploadedFile.id === fileId
          ? { ...uploadedFile, status: 'failed', error: 'Only image frames are supported' }
          : uploadedFile
      )))
      return
    }

    const extension = file.name.split('.').pop()?.toLowerCase() || 'png'
    const storagePath = `${userId}/${target.toLowerCase()}-${Date.now()}-${crypto.randomUUID()}.${extension}`
    const { error } = await supabase.storage
      .from(FRAMES_BUCKET)
      .upload(storagePath, file, { contentType: file.type, upsert: false })

    if (error) {
      setUploadedFiles((currentFiles) => currentFiles.map((uploadedFile) => (
        uploadedFile.id === fileId
          ? { ...uploadedFile, status: 'failed', error: error.message }
          : uploadedFile
      )))
      return
    }

    const { data } = supabase.storage.from(FRAMES_BUCKET).getPublicUrl(storagePath)
    const displayUrl = await signFramesUrl(storagePath).catch(() => data.publicUrl)
    setUploadedFiles((currentFiles) => currentFiles.map((uploadedFile) => (
      uploadedFile.id === fileId
        ? { ...uploadedFile, status: 'ready', url: displayUrl, error: null }
        : uploadedFile
    )))
  }

  function addUploadedFiles(files: FileList | null, target = uploadTarget) {
    if (!files?.length) {
      return
    }

    const nextFiles = Array.from(files).map((file, index) => ({
      id: Date.now() + index,
      name: file.name,
      size: file.size,
      target,
      type: file.type || 'file',
      status: 'uploading' as const,
      url: null,
      error: null
    }))

    setUploadedFiles((currentFiles) => [...currentFiles, ...nextFiles])
    nextFiles.forEach((nextFile, index) => {
      uploadFrameFile(files[index], target, nextFile.id)
    })
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    addUploadedFiles(event.currentTarget.files)
    event.currentTarget.value = ''
  }

  function removeUploadedFile(fileId: number) {
    setUploadedFiles((currentFiles) => currentFiles.filter((file) => file.id !== fileId))
  }

  // Reopen a finalized Final Film as an editable Draft. This is the deliberate
  // inverse of finalization: it removes the film from the Library "Final"
  // section and recreates a Draft from the exact clips/images (and cover) that
  // produced it, restores them into the live workspace, and activates that
  // draft so the user can edit and re-finalize.
  function reopenFinalAsDraft(video: JobDetail) {
    const finalId = video.id

    // 1. Source snapshot that produced this final film.
    const sourceJobs = projectSourceJobs[finalId] ?? []
    const sourceImages = projectSourceImages[finalId] ?? []

    // DUPLICATE-TO-EDIT (Audit #8): reopening a final film copies its project
    // into a NEW draft. The final film, its Library entry, and its exported
    // file stay exactly as they are. (The previous behavior moved the film
    // back to Drafts and removed it from the Library.)
    if (sourceJobs.length === 0 && sourceImages.length === 0) {
      // No snapshot was saved for this film, so there are no clips to
      // restore. Say so plainly instead of opening a silent empty project.
      setVideoColumnMessage(
        'This final film has no saved project snapshot, so its clips cannot be restored for editing. The exported film is unchanged.',
      )
      return
    }

    if (
      typeof window !== 'undefined' &&
      !window.confirm('Copy this final film into a new draft for editing? The final film stays in your Library unchanged.')
    ) {
      return
    }

    // 2. Always mint a fresh draft id — the copy is a new draft, never the
    //    original draft's identity.
    const draftId = `draft-${secureRandomId()}`

    // 3. The final film is NOT removed: merged entries, approved ids, and the
    //    final's own source snapshots all stay untouched.



    // 4. Un-tombstone the draft id and per-image orphan ids so the draft lives.
    setDeletedDraftIds((prev) => {
      const next = new Set(prev)
      next.delete(draftId)
      for (const img of sourceImages) next.delete(`draft-orphan-img-${img.id}`)
      persistDeletedDraftIds(next)
      return next
    })

    // 5. Recreate the draft snapshot + entry.
    setDraftSourceJobs((prev) => {
      const next = { ...prev, [draftId]: sourceJobs }
      persistDraftSourceJobs(next)
      return next
    })
    setDraftSourceImages((prev) => {
      const next = { ...prev, [draftId]: sourceImages }
      persistDraftSourceImages(next)
      return next
    })
    setDraftEntries((prev) => {
      const next = [{ ...video, id: draftId }, ...prev.filter((d) => d.id !== draftId)]
      persistDraftEntries(next)
      return next
    })

    // 6. Ownership maps are deliberately NOT re-stamped: the clips still
    //    belong to the final film's project as well. The copy lives in the
    //    draft snapshot above (draftSourceJobs/draftSourceImages keyed by the
    //    new draftId), which is what restoring this draft reads.

    // 7. Restore clips/images into the live workspace.
    if (sourceJobs.length > 0) {
      setGeneratedVideos((current) => sourceJobs.reduce((acc, j) => mergeJob(acc, j), current))
      setWorkspaceHiddenJobIds((curr) => {
        const next = new Set(curr)
        for (const j of sourceJobs) next.delete(j.id)
        persistWorkspaceHiddenJobIds(next)
        return next
      })
      setActiveJobIds((curr) => {
        const next = new Set(curr)
        for (const j of sourceJobs) next.add(j.id)
        persistActiveJobIds(next)
        return next
      })
    }
    if (sourceImages.length > 0) {
      setUserImages((current) => {
        const byId = new Map(current.map((i) => [i.id, i] as const))
        for (const img of sourceImages) if (!byId.has(img.id)) byId.set(img.id, img)
        return Array.from(byId.values())
      })
      setWorkspaceHiddenImageIds((curr) => {
        const next = new Set(curr)
        for (const i of sourceImages) next.delete(i.id)
        persistWorkspaceHiddenImageIds(next)
        return next
      })
      setActiveImageIds((curr) => {
        const next = new Set(curr)
        for (const i of sourceImages) next.add(i.id)
        persistActiveImageIds(next)
        return next
      })
    }

    // 8. COPY the cover association to the new draft scope — the final keeps
    // its own cover (duplicate-to-edit, Audit #8).
    setCoverImages((prev) => {
      const next = copyCoverBetweenScopes(prev, finalId, draftId)
      if (next !== prev) persistCoverImages(next)
      return next
    })
    setCoverDurations((prev) => {
      const next = copyCoverDurationBetweenScopes(prev, finalId, draftId)
      if (next !== prev) persistCoverDurations(next)
      return next
    })

    // 8b. COPY the film's persisted audio to the draft scope so the copy has
    // the soundtrack and the final keeps its own.
    const movedAudio = projectAudio[finalId]
    setProjectAudio((prev) => {
      const audio = prev[finalId] ?? movedAudio
      if (!audio) return prev
      const next = { ...prev, [draftId]: audio }
      persistProjectAudio(next)
      return next
    })

    // 9. Activate edit mode on the draft.
    setActiveDraftId(draftId)
    persistActiveDraftId(draftId)
    restoreDraftAudio(draftId, movedAudio)
    setSelectedProjectId(null)
    setPreviewVideoId(null)
    setLastMergedPreview(null)
    setPreviewDismissed(true)
  }


  // Restore a draft's persisted music/voiceover back into the live audio state
  // so the soundtrack chip reappears and applies to the exact same film. Audio
  // durations are loaded so the music range is set to the full track.
  const restoreDraftAudio = useCallback((draftId: string, override?: ProjectAudio) => {
    const audio = override ?? projectAudio[draftId]
    // Always clear the live soundtrack first so audio NEVER leaks from a
    // previously-open project into one that has no soundtrack of its own.
    // Each project must show only its own music/voiceover.
    setMusicName(null)
    setMusicUrl(null)
    setMusicDuration(0)
    setMusicRange([0, 0])
    setMusicTimeline([0, 0])
    setVoiceoverName(null)
    setVoiceoverUrl(null)
    setVoiceoverDuration(0)
    setVoiceoverRange([0, 0])
    setVoiceoverTimeline([0, 0])
    setMusicVolume(1)
    setMusicFadeInSec(0)
    setMusicFadeOutSec(0)
    setVoiceoverVolume(1)
    setClipVolume(1)
    setVoiceoverClipVolume(0.3)
    setSoundtrackMode('mix')
    delete draftAudioSnapshotRef.current[draftId]
    if (!audio) return
    const audioSettings = audio.settings
    if (audioSettings?.clipVolume !== undefined) setClipVolume(audioSettings.clipVolume)
    if (audioSettings?.voiceoverClipVolume !== undefined) setVoiceoverClipVolume(audioSettings.voiceoverClipVolume)
    if (audioSettings?.soundtrackMode) setSoundtrackMode(audioSettings.soundtrackMode)
    // Always persist the restored audio under the draft scope so it survives
    // refresh / draft switch even when this was driven by an override (move).
    if (audio.music || audio.voiceover) {
      setProjectAudio((prev) => {
        if (prev[draftId] && JSON.stringify(prev[draftId]) === JSON.stringify(audio)) return prev
        const next = { ...prev, [draftId]: audio }
        persistProjectAudio(next)
        return next
      })
    }
    // The film length may not be measured yet; fall back to the track's own
    // duration so the timeline window is valid even before the preview loads.
    const tlEnd = (d: number) => (mergedDurationSec > 0 ? mergedDurationSec : d)
    if (audio.music?.url) {
      const rawUrl = audio.music.url
      const name = audio.music.name
      void (async () => {
        // Resolve a signed URL (merged-videos is private) then verify it loads.
        const url = await signMergedAudioUrl(rawUrl)
        const ok = /^blob:|^data:/.test(url) || (await audioUrlLoads(url))
        if (!ok) {
          // Soundtrack is gone/unreachable: clear it so no empty chip/strip shows.
          setMusicName(null)
          setMusicUrl(null)
          delete draftAudioSnapshotRef.current[draftId]?.music
          return
        }
        setMusicName(name)
        setMusicUrl(url)
        setMusicTimeline(audioSettings?.musicTimeline ?? [0, mergedDurationSec])
        if (audioSettings?.musicRange) setMusicRange(audioSettings.musicRange)
        if (audioSettings?.musicVolume !== undefined) setMusicVolume(audioSettings.musicVolume)
        setMusicFadeInSec(audioSettings?.musicFadeInSec ?? 0)
        setMusicFadeOutSec(audioSettings?.musicFadeOutSec ?? 0)
        try {
          const a = new Audio()
          a.src = url
          a.addEventListener('loadedmetadata', () => {
            const d = a.duration
            if (Number.isFinite(d) && d > 0) {
              setMusicDuration(d)
              if (!audioSettings?.musicRange) setMusicRange([0, d])
              if (mergedDurationSec <= 0 && !audioSettings?.musicTimeline) setMusicTimeline([0, tlEnd(d)])
            }
          })
        } catch { /* ignore */ }
        draftAudioSnapshotRef.current[draftId] = {
          ...(draftAudioSnapshotRef.current[draftId] ?? {}),
          music: url,
        }
      })()
    }
    if (audio.voiceover?.url) {
      const rawUrl = audio.voiceover.url
      const name = audio.voiceover.name
      void (async () => {
        const url = await signMergedAudioUrl(rawUrl)
        const ok = /^blob:|^data:/.test(url) || (await audioUrlLoads(url))
        if (!ok) {
          setVoiceoverName(null)
          setVoiceoverUrl(null)
          delete draftAudioSnapshotRef.current[draftId]?.voice
          return
        }
        setVoiceoverName(name)
        setVoiceoverUrl(url)
        setVoiceoverTimeline(audioSettings?.voiceoverTimeline ?? [0, mergedDurationSec])
        if (audioSettings?.voiceoverRange) setVoiceoverRange(audioSettings.voiceoverRange)
        if (audioSettings?.voiceoverVolume !== undefined) setVoiceoverVolume(audioSettings.voiceoverVolume)
        try {
          const a = new Audio()
          a.src = url
          a.addEventListener('loadedmetadata', () => {
            const d = a.duration
            if (Number.isFinite(d) && d > 0) {
              setVoiceoverDuration(d)
              if (!audioSettings?.voiceoverRange) setVoiceoverRange([0, d])
              if (mergedDurationSec <= 0 && !audioSettings?.voiceoverTimeline) setVoiceoverTimeline([0, tlEnd(d)])
            }
          })
        } catch { /* ignore */ }
        draftAudioSnapshotRef.current[draftId] = {
          ...(draftAudioSnapshotRef.current[draftId] ?? {}),
          voice: url,
        }
      })()
    }
  }, [projectAudio, mergedDurationSec, persistProjectAudio])




  // wants to extend it — add a new card or run Final Film again — restore the
  // project's source clips into the live workspace so they appear in HISTORY
  // alongside the new card, then exit project-snapshot mode.
  function resumeSelectedProject() {
    if (!selectedProjectId) return
    const pid = selectedProjectId
    const isDraft = pid.startsWith('draft-')

    // Finalized "Final video" projects are read-only: never restore them into
    // the live workspace. This is the principled backstop so no edit action can
    // mutate a finished film, even if a UI control is missed.
    if (!isDraft) return


    // Pull snapshots from whichever bucket owns this project id.
    const videoSnapshot = isDraft
      ? (draftSourceJobs[pid] ?? [])
      : (projectSourceJobs[pid] ?? [])
    const imageSnapshot = isDraft
      ? (draftSourceImages[pid] ?? [])
      : (projectSourceImages[pid] ?? [])

    // Restore clips into the live workspace so the upcoming card joins them.
    if (videoSnapshot.length > 0) {
      setGeneratedVideos((current) => videoSnapshot.reduce((acc, j) => mergeJob(acc, j), current))
      setWorkspaceHiddenJobIds((curr) => {
        const next = new Set(curr)
        for (const j of videoSnapshot) next.delete(j.id)
        persistWorkspaceHiddenJobIds(next)
        return next
      })
      // Membership is authoritative: mark the resumed clips active so they
      // join the workspace + Final Film scope. Nothing outside this manifest
      // can ever leak into the film.
      setActiveJobIds((curr) => {
        const next = new Set(curr)
        for (const j of videoSnapshot) next.add(j.id)
        persistActiveJobIds(next)
        return next
      })
    }
    if (imageSnapshot.length > 0) {
      setUserImages((current) => {
        const byId = new Map(current.map((i) => [i.id, i] as const))
        for (const img of imageSnapshot) if (!byId.has(img.id)) byId.set(img.id, img)
        return Array.from(byId.values())
      })
      setWorkspaceHiddenImageIds((curr) => {
        const next = new Set(curr)
        for (const i of imageSnapshot) next.delete(i.id)
        persistWorkspaceHiddenImageIds(next)
        return next
      })
      setActiveImageIds((curr) => {
        const next = new Set(curr)
        for (const i of imageSnapshot) next.add(i.id)
        persistActiveImageIds(next)
        return next
      })
    }

    // Critical: for a draft, keep the SAME draft active so the snapshot
    // effect appends new cards to it instead of spawning a brand-new draft.
    // For a finalized project there is no draft yet, so clear activeDraftId
    // and let the effect create a fresh draft as before.
    if (isDraft) {
      // Sync the ref synchronously so ensureActiveDraftGroupId() (which reads
      // ensureActiveDraftIdRef.current) sees the resumed draft in the SAME tick,
      // before the async setActiveDraftId state update has flushed. Without this,
      // a new clip submitted right after resuming gets a fresh UUID and lands in
      // a brand-new project instead of the one the user opened.
      ensureActiveDraftIdRef.current = pid
      setActiveDraftId(pid)
      persistActiveDraftId(pid)
      restoreDraftAudio(pid)
    } else {
      ensureActiveDraftIdRef.current = null
      setActiveDraftId(null)
      persistActiveDraftId(null)
    }

    setSelectedProjectId(null)
    setPreviewVideoId(null)
    setPreviewDismissed(true)
  }

  // Open any Library entry. For finalized projects we keep today's snapshot
  // view (selectedProjectId set, workspace untouched). For Draft projects we
  // restore the draft's clips/images into the live workspace so the user can
  // immediately keep working on them — opening a draft == resuming it.
  function openLibraryEntry(video: JobDetail) {
    setLastMergedPreview(null)
    setPreviewDismissed(false)

    if (video.id.startsWith('draft-')) {
      const did = video.id
      // Open the draft as a SNAPSHOT view (same as a finalized project),
      // instead of dumping its clips into the live workspace. This reuses the
      // robust `displayedVideos` snapshot path, which hydrates each clip from
      // live job data, so the user always sees the cards the draft is made of
      // — even if the stored snapshot copy is stale. Resuming/adding more
      // cards is still available via the existing Resume action.
      const clips = draftSourceJobs[did] ?? []
      const images = draftSourceImages[did] ?? []
      // Prefer the first clip/image that can actually be played for the preview
      // focus; fall back to the first entry so the preview is never wrong.
      const liveById = new Map(generatedVideos.map((v) => [v.id, v]))
      const firstPlayable =
        clips.find((c) => !!(liveById.get(c.id)?.video?.storage_path ?? c.video?.storage_path)) ??
        clips[0]
      const firstPlayableId =
        firstPlayable?.id ?? images.find((i) => !!i.storage_path)?.id ?? images[0]?.id ?? null

      setSelectedProjectId(did)
      setPreviewVideoId(firstPlayableId)
      restoreDraftAudio(did)
      return
    }

    setPreviewVideoId(video.id)
    setSelectedProjectId(video.id)
  }

  function parseScenarioScenes(text: string): string[] | null {
    if (!/===\s*Scene\s+\d+\s*===/i.test(text)) return null
    const parts = text
      .split(/===\s*Scene\s+\d+\s*===/i)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
    return parts.length > 0 ? parts : null
  }

  // Load the user's uploaded characters for the in-project picker.
  async function loadCharacterList() {
    if (!userId) return
    setCharacterListLoading(true)
    try {
      const { data, error } = await supabase
        .from('generator_user_images')
        .select('id, storage_path, title, created_at')
        .eq('user_id', userId)
        .eq('category', 'character')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
      if (error) throw error
      const rows = (data ?? []) as { id: string; storage_path: string; title: string | null }[]
      const signed = await Promise.all(
        rows.map(async (r) => ({
          id: r.id,
          title: r.title ?? null,
          url: await signUserImageUrl(r.storage_path),
        })),
      )
      setCharacterList(signed)
    } catch {
      setCharacterList([])
    } finally {
      setCharacterListLoading(false)
    }
  }

  // Resolve (and cache) a textual description for the selected character so it
  // can be injected into the film prompt as a descriptive reference.
  async function resolveCharacterDescription(char: ProjectCharacter): Promise<string> {
    const cached = characterDescCacheRef.current[char.id]
    if (cached) return cached
    try {
      const { data, error } = await supabase.functions.invoke('describe-character', {
        body: { imageUrl: char.url },
      })
      if (error) throw error
      const desc = (data as { description?: string } | null)?.description?.trim() ?? ''
      if (desc) characterDescCacheRef.current[char.id] = desc
      return desc
    } catch {
      return ''
    }
  }

  function applyCharacterPrefix(prompt: string, description: string): string {
    if (!description) return prompt
    return [
      `CHARACTER IDENTITY LOCK (highest priority): The main character is fixed and must stay identical in every shot:`,
      description,
      `Keep the exact same face, hair, body, proportions and the EXACT same outfit — same clothing items, colors, logos/prints, trousers, shoes and accessories. Do not change, restyle, recolor, add or remove any clothing or accessory, and do not redesign the character. Only the pose, action, camera and environment may change.`,
      ``,
      prompt,
    ].join('\n')
  }

  // Text anchor for the selected product. The product reference image is the
  // strong visual anchor (sent via referenceImageUrls); this block reinforces it
  // in the prompt so the product/logo stays identical across every card.
  function applyProductPrefix(prompt: string, product: ProjectProduct | null): string {
    if (!product) return prompt
    const name = product.title?.trim()
    const desc = product.description?.trim()
    return [
      `PRODUCT IDENTITY LOCK (highest priority): The advertised product${name ? ` ("${name}")` : ''} is fixed and must stay identical in every shot, matching the provided product reference image exactly.`,
      `Keep the exact same product shape, geometry, materials, colors, branding, logos, text and labels. Do not redesign, recolor, relabel, add or remove any part of the product. The product must be the same item the user selected, not a similar-looking substitute. Only the camera, pose and environment may change.`,
      ...(desc ? [`Product description (use this to render it correctly): ${desc}`] : []),
      ``,
      prompt,
    ].join('\n')
  }

  // Bake the real product image directly into a clip's start frame. Wan I2V only
  // conditions on the start frame (it cannot read separate reference images), so
  // this is the only reliable way to make the generated clip reproduce the exact
  // product the user pinned. Uses ai-image-edit (multi-image) to composite the
  // reference product into the frame, then uploads the result to wan-frames and
  // returns a downloadable URL. Non-destructive: any failure returns the
  // original start frame so generation never breaks or leaves the UI spinning.
  async function bakeProductIntoFrame(
    startFrameUrl: string | undefined,
    product: ProjectProduct | null,
    ratio: Ratio,
  ): Promise<string | undefined> {
    if (!startFrameUrl || !product?.url) return startFrameUrl
    const userId = session?.user?.id
    if (!userId) return startFrameUrl
    const editRatio: '1:1' | '9:16' | '16:9' =
      ratio === '9:16' ? '9:16' : ratio === '1:1' ? '1:1' : '16:9'
    try {
      const name = product.title?.trim()
      const desc = product.description?.trim()
      const instruction = [
        `Replace the advertised product in image 1 with the EXACT product shown in the reference image (image 2)${name ? ` ("${name}")` : ''}.`,
        `Match the reference product precisely: same shape, geometry, materials, colors, branding, logos, text and labels — it must be the same item, not a similar-looking substitute.`,
        desc ? `Product description (for accuracy): ${desc}.` : '',
        `Keep everything else in image 1 unchanged: same character, face, pose, hands, lighting, background and composition. The product should sit naturally in the scene where the original product was.`,
      ].filter(Boolean).join(' ')
      const { data, error } = await withTimeout(
        supabase.functions.invoke('ai-image-edit', {
          body: { imageUrls: [startFrameUrl, product.url], aspectRatio: editRatio, prompt: instruction },
        }),
        90_000,
        'Product frame preparation',
      )
      if (error) throw new Error(error.message || 'Product frame preparation failed')
      const dataUrl = (data as { dataUrl?: string } | null)?.dataUrl
      if (!dataUrl) return startFrameUrl
      const res = await fetchWithTimeout(dataUrl, 30_000, 'Product frame download')
      if (!res.ok) throw new Error(`Product frame download failed (HTTP ${res.status})`)
      const blob = await withTimeout(res.blob(), 30_000, 'Product frame decode')
      const storagePath = `${userId}/product-baked-${Date.now()}-${crypto.randomUUID()}.png`
      const { error: upErr } = await withTimeout(
        supabase.storage
          .from(FRAMES_BUCKET)
          .upload(storagePath, blob, { contentType: blob.type || 'image/png', upsert: false }),
        30_000,
        'Product frame upload',
      )
      if (upErr) throw new Error(upErr.message)
      const { data: pub } = supabase.storage.from(FRAMES_BUCKET).getPublicUrl(storagePath)
      return await signFramesUrl(storagePath).catch(() => pub.publicUrl)
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'unknown error'
      console.warn('Product frame preparation failed; using original Start frame.', reason)
      setVideoColumnMessage('Could not prepare the product frame. Using the original Start frame…')
      return startFrameUrl
    }
  }

  // When a product is pinned but the user supplied no Start frame, Wan I2V has
  // nothing to condition on and the film won't resemble the product. Use the
  // REAL product photo itself as the start frame, but first stage it into the
  // wan-frames bucket because jobs-create only accepts frame URLs from there.
  async function productStartFrame(
    product: ProjectProduct | null,
    ratio: Ratio,
  ): Promise<string | undefined> {
    if (!product?.url) return undefined
    const userId = session?.user?.id
    if (!userId) return undefined
    try {
      const normalizedUrl = await prepareProductStartFrameImage(product.url, ratio)
      const res = await fetchWithTimeout(normalizedUrl, 30_000, 'Product image download')
      if (!res.ok) throw new Error(`Product image download failed (HTTP ${res.status})`)
      const blob = await withTimeout(res.blob(), 30_000, 'Product image decode')
      const storagePath = `${userId}/product-start-${Date.now()}-${crypto.randomUUID()}.png`
      const { error: upErr } = await withTimeout(
        supabase.storage
          .from(FRAMES_BUCKET)
          .upload(storagePath, blob, { contentType: blob.type || 'image/png', upsert: false }),
        30_000,
        'Product start frame upload',
      )
      if (upErr) throw new Error(upErr.message)
      const { data: pub } = supabase.storage.from(FRAMES_BUCKET).getPublicUrl(storagePath)
      return await signFramesUrl(storagePath).catch(() => pub.publicUrl)
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'unknown error'
      console.warn('Product start frame staging failed.', reason)
      setVideoColumnMessage('Could not prepare the product image as a Start frame.')
      return undefined
    }
  }

  // Build a clean, single-view start frame from a Character Sheet so Wan I2V can
  // lock onto the character. The sheet is usually a multi-pose collage that the
  // model cannot animate directly; this extracts ONE full-body view (front/side/
  // back, or auto = the angle that best fits the scene text) into a clean frame,
  // uploads it to wan-frames and returns a downloadable URL. Non-destructive:
  // any failure returns undefined so the caller can fall back gracefully.
  async function extractCharacterStartFrame(
    character: ProjectCharacter | null,
    view: CharacterView,
    ratio: Ratio,
    sceneText?: string,
  ): Promise<string | undefined> {
    if (!character?.url) return undefined
    const userId = session?.user?.id
    if (!userId) return undefined
    const editRatio: '1:1' | '9:16' | '16:9' =
      ratio === '9:16' ? '9:16' : ratio === '1:1' ? '1:1' : '16:9'
    const viewInstruction =
      view === 'front'
        ? 'Render a front-facing full-body view.'
        : view === 'side'
          ? 'Render a side-profile full-body view.'
          : view === 'back'
            ? 'Render a back full-body view.'
            : `Choose the single camera angle (front, 3/4, side or back) that best fits this scene and render that full-body view.${sceneText ? ` Scene: ${sceneText.slice(0, 280)}` : ''}`
    try {
      const instruction = [
        `The provided image is a CHARACTER SHEET showing the same character from multiple angles.`,
        `Produce ONE single, clean, full-body image of EXACTLY this character — same face, hair, body, proportions and the EXACT same outfit (same clothing items, colors, logos/prints, trousers, shoes and accessories).`,
        viewInstruction,
        `The character must stand naturally, fully in frame, on a clean neutral studio background. Do not show a grid, multiple poses, panels or text — just one character in one shot.`,
      ].join(' ')
      const { data, error } = await supabase.functions.invoke('ai-image-edit', {
        body: { imageUrls: [character.url], aspectRatio: editRatio, prompt: instruction },
      })
      if (error) throw error
      const dataUrl = (data as { dataUrl?: string } | null)?.dataUrl
      if (!dataUrl) return undefined
      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const storagePath = `${userId}/character-frame-${Date.now()}-${crypto.randomUUID()}.png`
      const { error: upErr } = await supabase.storage
        .from(FRAMES_BUCKET)
        .upload(storagePath, blob, { contentType: blob.type || 'image/png', upsert: false })
      if (upErr) return undefined
      const { data: pub } = supabase.storage.from(FRAMES_BUCKET).getPublicUrl(storagePath)
      return await signFramesUrl(storagePath).catch(() => pub.publicUrl)
    } catch {
      return undefined
    }
  }


  // Pin the project product from a product image URL (Product AD flow). Matches a
  // saved product when possible so the title/id are meaningful, else creates one.
  function pinProductFromImageUrl(imageUrl: string, title?: string | null) {
    const match = archiveProductImages.find((p) => p.storage_path === imageUrl)
    const group = match
      ? archiveProductGroups.find((candidate) => candidate.photos.some((photo) => photo.id === match.id))
      : null
    const urls = approvedProductViewUrls(
      imageUrl,
      group?.photos.map((photo) => photo.storage_path),
    )
    assignProductToCurrentProject({
      id: group?.id ?? match?.id ?? `product-${imageUrl.slice(-24)}`,
      url: urls[0] ?? imageUrl,
      urls,
      category: group ? productIdentityCategory(group) : 'legacy',
      title: group?.name ?? (match?.title?.trim() || title?.trim() || 'Selected product'),
      description: match?.description ?? null,
    })
  }








  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    // Scenario-writer multi-scene flow: when prompt is tagged with "=== Scene N ===",
    // split into per-scene cards and chain them with continuity instead of a single job.
    const parsedScenes = parseScenarioScenes(promptText)
    if (parsedScenes && parsedScenes.length >= 2) {
      // Resume the open draft FIRST so the multi-scene clips join the current
      // project instead of spawning a new one (same fix as the single-job path).
      resumeSelectedProject()
      const firstSceneImageUrl = readyStartFrame?.url ?? undefined
      setPromptText('')
      setUploadedFiles([])
      setComposerError(null)
      try {
        await submitScenesAsJobs(parsedScenes, firstSceneImageUrl)
      } catch {
        /* error already surfaced via composer/videoColumnMessage */
      }
      return
    }

    if (!canSubmit) {
      setComposerError(blockedReason ?? 'Add a prompt and Start/End frames before rendering.')
      return
    }

    const nextPrompt = buildPromptWithUploadedFiles(promptText.trim(), uploadedFiles)

    setIsSubmitting(true)
    setComposerError(null)
    setVideoColumnMessage(null)
    resumeSelectedProject()
    // Lock the project's aspect ratio the instant the user submits — every
    // subsequent clip in this chain must match. Released only by Start Over.
    if (!lockedProjectRatio) {
      setLockedProjectRatio(aspectRatio)
      persistLockedRatio(aspectRatio)
    }

    try {
      let plannedPrompt = nextPrompt
      // Inject the project character as a descriptive reference into the prompt.
      if (projectCharacter) {
        setVideoColumnMessage('Reading character reference…')
        const desc = await resolveCharacterDescription(projectCharacter)
        plannedPrompt = applyCharacterPrefix(plannedPrompt, desc)
        setVideoColumnMessage(null)
      }
      // Anchor the selected product (every card) so the product/logo never drifts.
      if (selectedProduct) plannedPrompt = applyProductPrefix(plannedPrompt, selectedProduct)


      // Continuity Mode: append the continuity instruction block + scene memory
      // so the next card continues from the previous clip. The previous frame is
      // already seeded as the Start frame (Add card / continuation seeding).
      if (continuity.enabled && hasPreviousClip) {
        plannedPrompt = applyContinuityPrompt(plannedPrompt, continuity.memory)
        // Roll the scene memory forward so the next card reuses this state.
        const promptSummary = promptText.trim().replace(/\s+/g, ' ').split(/(?<=[.!?])\s/)[0]
        if (promptSummary) {
          updateContinuity({ memory: { ...continuity.memory, lastState: promptSummary } })
        }
      }




      // Long-duration auto-split: ask scenario-write for distinct 15s scenes,
      // then chain them via submitScenesAsJobs with frame-to-frame seeding.
      if (durationSeconds === 30 || durationSeconds === 45 || durationSeconds === 135) {
        const expectedScenes = durationSeconds === 135 ? 9 : durationSeconds === 45 ? 3 : 2
        setVideoColumnMessage(`Splitting your prompt into ${expectedScenes} scenes…`)
        let autoScenes: string[] = []
        // Fetch business info first — scenario-write hard-requires it (400 without it).
        let businessInfo = ''
        if (userId) {
          const { data: profile } = await supabase
            .from('generator_business_profiles')
            .select('business_info')
            .eq('user_id', userId)
            .maybeSingle()
          businessInfo = profile?.business_info?.trim() ?? ''
        }
        if (businessInfo) {
          try {
            const { data, error } = await supabase.functions.invoke('scenario-write', {
              body: {
                idea: plannedPrompt,
                durationSeconds,
                imageUrl: readyStartFrame?.url ?? undefined,
                businessInfo,
              },
            })
            if (!error) {
              const scenes = (data as { scenes?: unknown } | null)?.scenes
              if (Array.isArray(scenes)) {
                autoScenes = scenes
                  .map((s) => (typeof s === 'string' ? s.trim() : ''))
                  .filter((s) => s.length > 0)
              }
            }
          } catch {
            /* validated below; 30s fails closed instead of repeating the prompt */
          }
        }

        if (durationSeconds === 30) {
          autoScenes = requireThirtySecondScenePlan(durationSeconds, autoScenes)
        }

        if (autoScenes.length >= 2) {
          setPromptText('')
          setUploadedFiles([])
          setIsSubmitting(false)
          await submitScenesAsJobs(autoScenes, readyStartFrame?.url ?? undefined)
          return
        }
        // 45s/135s retain their existing legacy fallback. The 30s plan above
        // either queues two distinct scenes or throws before any fallback clips.
      }

      if (durationSeconds === 30) {
        throw new Error('30-second sequential generation requires two connected scenes. No fallback clips were queued.')
      }

      const iterations = durationSeconds === 135 ? 9 : durationSeconds === 45 ? 3 : 1
      const perClipDuration: 5 | 10 | 15 =
        durationSeconds <= 5 ? 5 : durationSeconds <= 10 ? 10 : 15



      // The user's current selection always wins for per-clip generation.
      // (lockedProjectRatio still controls Final Film merge/preview only.)
      const effectiveRatio: Ratio = aspectRatio

      // One durable project group id for every clip created in this batch.
      const draftGroupId = ensureActiveDraftGroupId()

      // Authoritative narration from the user's prompt — kept as the reference
      // for the on-film narration check, independent of later prompt edits.
      const plannedNarration = extractNarration(plannedPrompt).join('\n') || undefined
      // Wan I2V only "sees" the start frame. When a product is pinned, bake the
      // real product image into the start frame so the clip reproduces the exact
      // product the user selected (text locks alone can't make Wan see it).
      let bakedStartFrameUrl = readyStartFrame?.url
      if (selectedProduct && readyStartFrame?.url) {
        setVideoColumnMessage('Locking product into start frame…')
        bakedStartFrameUrl = await bakeProductIntoFrame(readyStartFrame.url, selectedProduct, effectiveRatio)
        setVideoColumnMessage((current) => current === 'Locking product into start frame…' ? null : current)
      }
      // When the user picked a character but supplied no Start/End frame, build a
      // clean single-view start frame from the Character Sheet so the character
      // stops drifting. This forces Image-to-Video even if the UI is in T2V mode.
      let characterSeedFrameUrl: string | undefined
      if (projectCharacter && !readyStartFrame?.url && !readyEndFrame?.url) {
        setVideoColumnMessage('Building character start frame…')
        characterSeedFrameUrl = await extractCharacterStartFrame(
          projectCharacter,
          characterView,
          effectiveRatio,
          promptText.trim(),
        )
        if (characterSeedFrameUrl && selectedProduct) {
          setVideoColumnMessage('Locking product into character frame…')
          characterSeedFrameUrl = await bakeProductIntoFrame(characterSeedFrameUrl, selectedProduct, effectiveRatio)
        }
        setVideoColumnMessage((current) => current === 'Building character start frame…' || current === 'Locking product into character frame…' ? null : current)
        if (characterSeedFrameUrl) setGenerationMode('image-to-video')
      }
      // Product pinned but NO start frame and NO character seed: use the real
      // product photo itself as the start frame so Wan I2V actually reproduces
      // the selected product instead of generating an unrelated item from text.
      let productSeedFrameUrl: string | undefined
      if (
        selectedProduct &&
        !readyStartFrame?.url &&
        !readyEndFrame?.url &&
        !characterSeedFrameUrl
      ) {
        setVideoColumnMessage('Preparing product as start frame…')
        productSeedFrameUrl = await productStartFrame(selectedProduct, effectiveRatio)
        if (productSeedFrameUrl) {
          bakedStartFrameUrl = productSeedFrameUrl
          setGenerationMode('image-to-video')
        }
        setVideoColumnMessage((current) => current === 'Preparing product as start frame…' ? null : current)
      }
      // Drive an I2V model (and bypass the T2V branch) when a character/product frame was seeded.
      const seededAnyFrame = Boolean(characterSeedFrameUrl || productSeedFrameUrl)
      const effectiveModel = seededAnyFrame ? toImageToVideoModel(selectedModel) : selectedModel
      const treatTextToVideo = isTextToVideo && !seededAnyFrame
      for (let i = 0; i < iterations; i++) {
        let createdJob
        let seedFrames: { firstFrameUrl?: string; lastFrameUrl?: string } = {}
        const pendingEndAppendUrl: string | null = null
        const pendingStartPrependUrl: string | null = null

        if (treatTextToVideo) {
          createdJob = await jobOrchestratorGateway.createJob({
            providerKey: effectiveModel.providerKey,
            requestedModel: effectiveModel.model,
            prompt: plannedPrompt,
            durationSeconds: perClipDuration,
            aspectRatio: effectiveRatio,
            draftGroupId,
            narrationText: plannedNarration,
            referenceImageUrls: projectReferenceUrls,
          })
        } else if (readyStartFrame?.url && readyEndFrame?.url) {
          createdJob = await jobOrchestratorGateway.createJob({
            providerKey: effectiveModel.providerKey,
            requestedModel: effectiveModel.model,
            prompt: plannedPrompt,
            firstFrameUrl: bakedStartFrameUrl,
            lastFrameUrl: readyEndFrame.url,
            durationSeconds: perClipDuration,
            aspectRatio: effectiveRatio,
            draftGroupId,
            narrationText: plannedNarration,
            referenceImageUrls: projectReferenceUrls,
          })
          seedFrames = { firstFrameUrl: bakedStartFrameUrl, lastFrameUrl: readyEndFrame.url }
        } else if (bakedStartFrameUrl ?? characterSeedFrameUrl) {
          const startUrl = bakedStartFrameUrl ?? characterSeedFrameUrl
          createdJob = await jobOrchestratorGateway.createJob({
            providerKey: effectiveModel.providerKey,
            requestedModel: effectiveModel.model,
            prompt: plannedPrompt,
            firstFrameUrl: startUrl,
            durationSeconds: perClipDuration,
            aspectRatio: effectiveRatio,
            draftGroupId,
            narrationText: plannedNarration,
            referenceImageUrls: projectReferenceUrls,
          })
          seedFrames = { firstFrameUrl: startUrl }
        } else if (readyEndFrame?.url) {
          createdJob = await jobOrchestratorGateway.createJob({
            providerKey: effectiveModel.providerKey,
            requestedModel: effectiveModel.model,
            prompt: plannedPrompt,
            lastFrameUrl: readyEndFrame.url,
            durationSeconds: perClipDuration,
            aspectRatio: effectiveRatio,
            draftGroupId,
            narrationText: plannedNarration,
            referenceImageUrls: projectReferenceUrls,
          })
          seedFrames = { lastFrameUrl: readyEndFrame.url }
        } else {
          throw new Error('Add a Start or End image before rendering.')
        }

        const seededJob = buildSeededJob(plannedPrompt, createdJob, seedFrames)
        rememberClipRatio(seededJob.id, effectiveRatio)
        // First clip in this project locks the ratio for the rest of the project.
        if (!lockedProjectRatio) {
          setLockedProjectRatio(effectiveRatio)
          persistLockedRatio(effectiveRatio)
        }

        if (pendingEndAppendUrl) {
          setPendingEndAppends((current) => {
            const next = { ...current, [seededJob.id]: pendingEndAppendUrl as string }
            persistPendingEndAppends(next)
            return next
          })
        }

        if (pendingStartPrependUrl) {
          setPendingStartPrepends((current) => {
            const next = { ...current, [seededJob.id]: pendingStartPrependUrl as string }
            persistPendingStartPrepends(next)
            return next
          })
        }

        // Don't pin the preview to this not-yet-ready clip — let it fall
        // through to the sequential auto-stitched preview so the user always
        // sees the full project playing in order.
        setVideoColumnMessage((current) =>
          current === 'Could not prepare the product frame. Using the original Start frame…' ? null : current,
        )
        setPreviewVideoId(null)
        setPreviewDismissed(false)
        setGeneratedVideos((currentJobs) => mergeJob(currentJobs, seededJob))
        markNewClip(seededJob.id)
        hydrateIfComplete(createdJob)
      }
      setPromptText('')
      setUploadedFiles([])
    } catch (error) {
      if (!isExpectedBillingError(error) && !isExpectedLocalRouterError(error)) console.error('handleSubmit failed', error)
      if (error instanceof ApiError && error.code === 'TIMEOUT') {
        try {
          const summaries = await jobOrchestratorGateway.listMyJobs(20)
          const hydrated = await hydrateJobs(summaries.filter((job) => !workspaceHiddenJobIds.has(job.id)))
          if (hydrated.length > 0) {
            setGeneratedVideos((currentJobs) => hydrated.reduce((jobs, job) => mergeJob(jobs, job), currentJobs))
          }
        } catch {
          /* best-effort recovery refresh */
        }
      }
      const message = generationStartErrorMessage(error, 'Could not start video generation.')
      // Don't overwrite a more specific message set by submitScenesAsJobs.
      setComposerError((current) => current ?? message)
      setVideoColumnMessage((current) => current ?? message)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function waitForLastFrameUrl(prevJobId: string, sceneLabel: string): Promise<string> {
    if (!userId) throw new Error('Sign in required to chain scenes')
    const startedAt = Date.now()
    // Match backend's longest dynamic stuck-timeout (45min for 15s clips) so
    // the UI doesn't give up before the server has had a chance to either
    // complete the job or fail it with a refund.
    const timeoutMs = 45 * 60 * 1000
    const intervalMs = 3000
    setVideoColumnMessage(`Waiting for ${sceneLabel} to finish before queuing the next scene…`)
    while (true) {
      if (Date.now() - startedAt > timeoutMs) {
        throw new Error(`Timed out waiting for ${sceneLabel} to complete`)
      }
      let detail: JobDetail | null = null
      try {
        detail = await jobOrchestratorGateway.getJob(prevJobId)
      } catch (error) {
        if (isMissingJobError(error)) {
          unmarkActiveJobs([prevJobId])
          throw new Error(`${sceneLabel} was removed before it finished; cannot chain remaining scenes`)
        }
        detail = null
      }
      const status = detail ? normalizeStatus(detail.status) : 'pending'
      if (status === 'failed' || status === 'cancelled') {
        throw new Error(`${sceneLabel} failed; cannot chain remaining scenes`)
      }
      if (status === 'completed' && detail?.video?.storage_path) {
        // Prefer the server-provided last_frame_url when available — avoids
        // the canvas-tainted/CORS path entirely for the common case.
        const serverLastFrame =
          typeof detail.last_frame_url === 'string' && /^https?:\/\//i.test(detail.last_frame_url)
            ? detail.last_frame_url
            : null
        if (serverLastFrame) return serverLastFrame

        // The proxy → canvas-capture → upload pipeline is network-sensitive and
        // used to hard-fail the WHOLE scenario on the first transient hiccup
        // (the recurring "scene 2 errors after scene 1" report). Retry the full
        // pipeline before giving up; the caller downgrades a final failure to
        // an unseeded scene instead of aborting the chain.
        const SEED_ATTEMPTS = 3
        let lastError: unknown = null
        for (let attempt = 1; attempt <= SEED_ATTEMPTS; attempt++) {
          try {
            const proxied = await proxiedVideoUrl(detail.video.storage_path)
            const blob = await captureLastFrameAsBlob(proxied)
            const storagePath = `${userId}/scene-chain-${Date.now()}-${crypto.randomUUID()}.png`
            const { error } = await supabase.storage
              .from(FRAMES_BUCKET)
              .upload(storagePath, blob, { contentType: 'image/png', upsert: false })
            if (error) throw new Error(`could not upload seed frame (${error.message})`)
            const { data } = supabase.storage.from(FRAMES_BUCKET).getPublicUrl(storagePath)
            return data.publicUrl
          } catch (err) {
            lastError = err
            console.error(`${sceneLabel}: seed-frame attempt ${attempt}/${SEED_ATTEMPTS} failed`, err)
            if (attempt < SEED_ATTEMPTS) {
              setVideoColumnMessage(`Retrying last-frame capture for ${sceneLabel} (${attempt + 1}/${SEED_ATTEMPTS})…`)
              await new Promise((r) => setTimeout(r, 1500 * attempt))
            }
          }
        }
        const reason = lastError instanceof Error ? lastError.message : 'unknown'
        const seedError = new Error(`${sceneLabel}: could not capture last frame (${reason})`)
        seedError.name = SEED_FRAME_ERROR
        throw seedError
      }
      await new Promise((r) => setTimeout(r, intervalMs))
    }
  }

  async function submitScenesAsJobs(
    scenes: string[],
    firstSceneImageUrl?: string,
    opts?: {
      perSceneImageUrls?: (string | undefined)[]
      aspect?: Ratio
      /** Total film duration in seconds; used to split into per-clip durations. */
      durationSeconds?: number
      /** Wizard-selected product (overrides the composer's pinned product). */
      product?: ProjectProduct | null
      /** Wizard-selected character (overrides the composer's pinned character). */
      character?: ProjectCharacter | null
      /** Wizard camera style prompt (applied to every clip). */
      cameraStyle?: string
      /** Wizard visual theme prompt (applied to every clip). */
      theme?: string
      /** When false, no narration/voiceover is produced for any clip. */
      withNarration?: boolean
      /** Wizard batches stay closed until their bounded poll produces Preview. */
      suppressPreviewUntilBatchSettles?: boolean
      /** Explicit flag: true when the wizard produced plan-based 5s shots. */
      isPlanBased?: boolean
      storyboard?: ApprovedStoryboardSnapshot
    },
  ): Promise<string[]> {
    if (!scenes || scenes.length === 0) return []
    if (!selectedModel) {
      const msg = 'Pick a model before sending scenes.'
      setComposerError(msg)
      throw new Error(msg)
    }

    setIsSubmitting(true)
    setComposerError(null)
    setVideoColumnMessage(null)
    resumeSelectedProject()
    // The Make-Film wizard picks its own aspect; every other caller keeps using
    // the composer's current ratio.
    const requestedRatio: Ratio = opts?.aspect ?? aspectRatio
    if (!lockedProjectRatio) {
      setLockedProjectRatio(requestedRatio)
      persistLockedRatio(requestedRatio)
    }

    const effectiveRatio: Ratio = requestedRatio
    // Split the chosen total duration into per-clip durations the job contract
    // supports (5 | 10 | 15). The sum always equals the chosen total.
    const totalDuration = opts?.durationSeconds ?? durationSeconds
    const clipDurations = computeClipDurations(totalDuration)
    // For plan-based films (Make Full Film wizard), every plan is a 5-second clip.
    // Use the explicit isPlanBased flag when provided; otherwise fall back to the
    // legacy heuristic for backward compatibility.
    const isPlanBased = opts?.isPlanBased ?? (
      opts?.perSceneImageUrls && opts.perSceneImageUrls.length > 0 &&
      (opts.durationSeconds ?? durationSeconds) / (opts.perSceneImageUrls.length || 1) === 5
    )
    const perClipDuration: 5 | 10 | 15 = isPlanBased ? 5 : (clipDurations[0] ?? 15)

    // The wizard's product/character selections win when supplied; otherwise
    // fall back to the composer's pinned product/character.
    const wizardProduct = opts?.product ?? null
    const wizardCharacter = opts?.character ?? null
    const activeProduct = wizardProduct ?? selectedProduct
    const activeCharacter = wizardCharacter ?? projectCharacter
    const cameraStyle = opts?.cameraStyle
    const theme = opts?.theme

    let previousJobId: string | null = null
    // One durable project group id for every scene clip in this scenario.
    const draftGroupId = ensureActiveDraftGroupId()

    // Content continuity for chained cards: resolve the character description once
    // and reuse it as a prefix on every scene so all cards keep the same subject.
    const continuityCharacterRef = activeCharacter
    // Product views are selected per scene below so the provider's bounded
    // reference window rotates across every approved angle over the full film.
    let characterPrefixDesc: string | null = null
    if (continuityCharacterRef) {
      try {
        setVideoColumnMessage('Reading character reference…')
        characterPrefixDesc = await resolveCharacterDescription(continuityCharacterRef)
      } catch {
        characterPrefixDesc = null
      }
      setVideoColumnMessage(null)
    }
    // When a character OR product is anchored, every scene must run on an I2V
    // model so the seeded start frame is actually used by the provider.
    // When the caller pre-generated a dedicated start image for EVERY scene
    // (one-button auto-film), every card is seeded from a real image, so the
    // whole scenario must run on an I2V model even without a character/product.
    const hasPerSceneImages = Boolean(
      opts?.perSceneImageUrls && opts.perSceneImageUrls.some((u) => Boolean(u)),
    )
    // A unified storyboard approval represents one continuous film, so every
    // internal 5-second Wan slot waits for the previous clip and starts from its
    // captured last frame. Other multi-scene flows keep independent queueing.
    const isWizardSceneBatch = Array.isArray(opts?.perSceneImageUrls)
    const requiresSequentialContinuity = isWizardSceneBatch && (
      Boolean(opts?.storyboard) || totalDuration >= 30
    )
    const isIndependentSceneBatch = isWizardSceneBatch && !requiresSequentialContinuity
    const scenarioModel =
      continuityCharacterRef || activeProduct || hasPerSceneImages
        ? toImageToVideoModel(selectedModel)
        : selectedModel
    if (continuityCharacterRef || activeProduct || hasPerSceneImages) setGenerationMode('image-to-video')
    // Job ids created in this batch, returned in scenario order so the approved
    // Make Full Film path can assemble exactly this batch after quality review.
    const createdJobIds: string[] = []
    const queueScene = async (
      sourcePrompt: string,
      i: number,
      previousLastFrameUrl?: string,
    ): Promise<string> => {
      const sceneLabel = `Scene ${i + 1}`
      const sceneProductUrls = productViewsForScene(activeProduct, i)
      const sceneProduct = activeProduct && sceneProductUrls[0]
        ? { ...activeProduct, url: sceneProductUrls[0] }
        : activeProduct
        // Capture the authoritative narration written in this scene so it stays
        // the reference even if the visual prompt is later edited. When the
        // wizard chose "Without narration", suppress narration entirely.
        const narrationText = resolveSceneNarration(sourcePrompt, opts?.withNarration, extractNarration)
        // Enrich each card so the sequence stays content-connected: keep the same
        // character, and (after the first) explicitly continue from the prior card.
        let prompt = sourcePrompt
        // Always anchor the character (every card) so identity never drifts.
        if (characterPrefixDesc) prompt = applyCharacterPrefix(prompt, characterPrefixDesc)
        // Always anchor the selected product (every card) so it never drifts.
        if (activeProduct) prompt = applyProductPrefix(prompt, activeProduct)
        if (continuityActive && i > 0) prompt = applyContinuityPrompt(prompt, continuity.memory)
        // Apply the wizard's camera angle + visual theme to every clip so the
        // shot plan stays coherent across the whole film.
        if (cameraStyle) prompt += `\n\nCAMERA ANGLE: ${cameraStyle}`
        if (theme) prompt += `\n\nVISUAL STYLE: ${theme}`
        prompt += `\n\nSCENE ${i + 1} OF ${scenes.length}: This clip is one shot in a continuous sequence. Keep the same subject, setting and lighting as the surrounding clips so the film flows seamlessly.`
        if (opts?.storyboard) {
          prompt += `\n\n${storyboardShotInstruction(opts.storyboard, i)}`
        }

        let startFrameUrl: string | undefined
        let startFrameIsProductPhoto = false
        const startFrameIsContinuity = Boolean(previousLastFrameUrl)
        // Keep each approved scene image as the visual destination when a 30s+
        // continuation frame is present. The provider therefore starts from the
        // completed previous card and can still converge on the approved shot.
        let endFrameUrl: string | undefined
        const perSceneImageUrl = opts?.perSceneImageUrls?.[i]
        const storyboardFrames = storyboardFramesForShot({
          storyboard: opts?.storyboard,
          shotIndex: i,
          previousLastFrameUrl,
          approvedShotUrl: perSceneImageUrl,
        })
        if (storyboardFrames) {
          // Radin's proven WAN workflow: clip 1 starts from the approved full
          // sheet, then every later clip continues from the prior last frame
          // toward its approved panel image.
          startFrameUrl = storyboardFrames.startFrameUrl
          endFrameUrl = storyboardFrames.endFrameUrl
        } else if (previousLastFrameUrl) {
          startFrameUrl = previousLastFrameUrl
          endFrameUrl = perSceneImageUrl
        } else if (perSceneImageUrl) {
          startFrameUrl = perSceneImageUrl
          // Legacy chained callers may still interpolate from the previous
          // clip. Wizard batches never wait here: each approved image starts an
          // independent job and one failed scene cannot block the next queue.
          if (!isIndependentSceneBatch && i > 0 && previousJobId) {
            try {
              endFrameUrl = await waitForLastFrameUrl(previousJobId, `Scene ${i}`)
            } catch (err) {
              // A continuity end-frame is best-effort — never abort the scene
              // over it. The approved start image still anchors the subject.
              if (!(err instanceof Error && err.name === SEED_FRAME_ERROR)) {
                console.error(`Scene ${i + 1}: continuity end-frame failed`, err)
              }
              endFrameUrl = undefined
            }
          }
        } else if (i === 0 || isIndependentSceneBatch) {
          // A missing wizard image never falls back to another scene's image.
          // Scene 1 may still use the caller's explicit first-frame fallback;
          // later scenes remain independent and unseeded unless identity prep
          // below creates their own frame.
          startFrameUrl = i === 0 ? firstSceneImageUrl : undefined
          // No uploaded start frame but a character is anchored: build a clean
          // single-view start frame from the Character Sheet so card 1 locks onto
          // the character instead of drifting in pure text-to-video.
          if (!startFrameUrl && continuityCharacterRef) {
            setVideoColumnMessage(`Building character start frame for ${sceneLabel}…`)
            startFrameUrl = await extractCharacterStartFrame(
              continuityCharacterRef,
              characterView,
              effectiveRatio,
              sourcePrompt,
            )
          }
          // Still no start frame but a product is pinned: use the real product
          // photo as the start frame so card 1 reproduces the exact product
          // instead of drifting in pure text-to-video.
          if (!startFrameUrl && sceneProduct) {
            setVideoColumnMessage(`Preparing product as start frame for ${sceneLabel}…`)
            startFrameUrl = await productStartFrame(sceneProduct, effectiveRatio)
            startFrameIsProductPhoto = Boolean(startFrameUrl)
          }
        } else if (totalDuration === 30) {
          // The 30s sequential flow is strict: clip 2 starts from clip 1's actual
          // completed end state, or the chain stops before clip 2 is queued.
          startFrameUrl = await requireThirtySecondHandoff({
            durationSeconds: totalDuration,
            sceneIndex: i,
            previousJobId,
            waitForLastFrameUrl,
          })
        } else if (previousJobId) {
          try {
            startFrameUrl = await waitForLastFrameUrl(previousJobId, `Scene ${i}`)
          } catch (err) {
            // A 30s+ film requires a real handoff, so any previous-card or
            // final-frame failure stops the chain. Keep the legacy degradable
            // capture behavior only for shorter multi-scene callers.
            if (
              totalDuration >= 30 ||
              !(err instanceof Error && err.name === SEED_FRAME_ERROR)
            ) throw err
            console.error(`Scene ${i + 1}: continuing without continuity seed`, err)
            // Shorter legacy callers may still fall back to their original
            // start frame while identity references anchor the subject.
            startFrameUrl = firstSceneImageUrl
            setVideoColumnMessage(
              `Scene ${i + 1}: previous frame could not be captured — continuing without it.`,
            )
          }
        }
        const startFrameIsStoryboardSheet = Boolean(
          opts?.storyboard && i === 0 && startFrameUrl === opts.storyboard.sheetUrl,
        )
        // Bake the pinned product into this scene's start frame so Wan reproduces
        // the exact product (it only conditions on the start frame). Skip when the
        // frame is already the real product photo, a continuity handoff, or the
        // exact approved storyboard sheet — those inputs must remain untouched.
        if (
          sceneProduct &&
          startFrameUrl &&
          !startFrameIsProductPhoto &&
          !startFrameIsContinuity &&
          !startFrameIsStoryboardSheet
        ) {
          setVideoColumnMessage(`Locking product into ${sceneLabel}…`)
          startFrameUrl = await bakeProductIntoFrame(startFrameUrl, sceneProduct, effectiveRatio)
        }


        const referenceImageUrls = buildReferenceImageUrls([
          continuityCharacterRef?.url,
          ...sceneProductUrls,
        ])
        setVideoColumnMessage(`Queuing ${sceneLabel}…`)
        const createdJob = await jobOrchestratorGateway.createJob({
          providerKey: scenarioModel.providerKey,
          requestedModel: scenarioModel.model,
          prompt,
          durationSeconds: perClipDuration,
          aspectRatio: effectiveRatio,
          firstFrameUrl: startFrameUrl,
          lastFrameUrl: endFrameUrl,
          referenceImageUrls,
          draftGroupId,
          narrationText,
        })
        const seededJob = buildSeededJob(prompt, createdJob, startFrameUrl ? { firstFrameUrl: startFrameUrl } : {})
        rememberClipRatio(seededJob.id, effectiveRatio)
        if (!lockedProjectRatio) {
          setLockedProjectRatio(effectiveRatio)
          persistLockedRatio(effectiveRatio)
        }
        // Other scenario flows preserve their existing live-preview behavior.
        // The reviewed Make Full Film path opens exactly once after its own
        // batch settles, never once per queued or polled card.
        if (!opts?.suppressPreviewUntilBatchSettles) {
          setPreviewVideoId(null)
          setPreviewDismissed(false)
        }
        setGeneratedVideos((currentJobs) => mergeJob(currentJobs, seededJob))
        markNewClip(seededJob.id)
        hydrateIfComplete(createdJob)
        if (!isWizardSceneBatch) previousJobId = seededJob.id
        return seededJob.id
    }
    try {
      if (requiresSequentialContinuity) {
        // Record each id as it is created, not when the chain resolves. A 30s+
        // film aborts on the first failed handoff, and the clips queued before
        // that point are real: they are rendering, they are already in the
        // clip list, and they bill. Collecting only on success reported them
        // as "No scenes could be queued for the film."
        await queueSequentialSceneBatch(
          scenes,
          queueScene,
          (jobId, sceneIndex) => waitForLastFrameUrl(jobId, `Scene ${sceneIndex + 1}`),
          (jobId) => { createdJobIds.push(jobId) },
        )
      } else if (isIndependentSceneBatch) {
        const queueResult = await queueSceneBatch(
          scenes,
          queueScene,
          (failure) => {
            console.error(`Scene ${failure.sceneIndex + 1}: queue failed`, failure.message)
          },
        )
        createdJobIds.push(...queueResult.jobIds)
        if (queueResult.failed.length > 0) {
          setVideoColumnMessage(
            `${queueResult.jobIds.length} scene${queueResult.jobIds.length === 1 ? '' : 's'} queued; ${queueResult.failed.length} failed to queue.`,
          )
        }
      } else {
        for (let i = 0; i < scenes.length; i += 1) {
          const sourcePrompt = scenes[i].trim()
          if (!sourcePrompt) continue
          createdJobIds.push(await queueScene(sourcePrompt, i))
        }
      }
      if (!isIndependentSceneBatch) setVideoColumnMessage(null)
      return createdJobIds
    } catch (error) {
      if (error instanceof ApiError && error.code === 'TIMEOUT') {
        try {
          const summaries = await jobOrchestratorGateway.listMyJobs(20)
          const hydrated = await hydrateJobs(summaries.filter((job) => !workspaceHiddenJobIds.has(job.id)))
          if (hydrated.length > 0) {
            setGeneratedVideos((currentJobs) => hydrated.reduce((jobs, job) => mergeJob(jobs, job), currentJobs))
          }
        } catch {
          /* best-effort recovery refresh */
        }
      }
      const message = generationStartErrorMessage(error, 'Could not start scenario generation.')
      setComposerError(message)
      // Say plainly that earlier clips are still running, so the operator does
      // not start the film again on top of jobs already in flight.
      setVideoColumnMessage(
        createdJobIds.length > 0
          ? `${message} ${createdJobIds.length} clip${createdJobIds.length === 1 ? '' : 's'} already queued and still rendering.`
          : message,
      )
      throw error
    } finally {
      setIsSubmitting(false)
    }
  }

  // Stage a generated image (data URL or remote URL) into the private
  // wan-frames bucket and return a usable frame URL. The jobs-create validator
  // only accepts firstFrameUrl under wan-frames/{userId}/, so every auto-film
  // scene image must pass through here before it can seed a job. Mirrors the
  // staging in handleUseImageAsStart / the AI-image save path.
  async function stageImageIntoFramesBucket(imageUrl: string): Promise<string> {
    const uid = session?.user?.id
    if (!uid) throw new Error('Sign in before generating a film')
    const res = await fetch(imageUrl)
    if (!res.ok) throw new Error(`Could not read generated image (HTTP ${res.status})`)
    const blob = await res.blob()
    const storagePath = `${uid}/auto-film-${Date.now()}-${crypto.randomUUID()}.png`
    const { error: upErr } = await supabase.storage
      .from(FRAMES_BUCKET)
      .upload(storagePath, blob, { contentType: blob.type || 'image/png', upsert: false })
    if (upErr) throw new Error(upErr.message)
    const { data } = supabase.storage.from(FRAMES_BUCKET).getPublicUrl(storagePath)
    return await signFramesUrl(storagePath).catch(() => data.publicUrl)
  }

  // Poll every wizard clip independently with a hard deadline. Successful
  // cards are preserved as they settle; failed and timed-out clips stay
  // separate in the returned summary.
  async function waitForApprovedFilmBatch(
    jobIds: string[],
  ): Promise<{ result: SceneBatchResult; settled: Map<string, JobDetail> }> {
    const settled = new Map<string, JobDetail>()
    const result = await waitForSceneBatch(jobIds, jobOrchestratorGateway.getJob, {
      onSettled: (detail) => {
        const job = detail as JobDetail
        settled.set(job.id, job)
        setGeneratedVideos((cur) => mergeJob(cur, job))
      },
    })
    return { result, settled }
  }

  // ── Gated "Make Full Film" wizard helpers ────────────────────────────────
  // The old one-click auto-film (prompt → scenario → images → video → merge, no
  // review) is now split into three reviewable steps driven by
  // MakeFilmWizardDialog. NOTHING renders video until the user clicks
  // "Approve & Make Film" (which calls renderApprovedFilm).

  // Step 1 — write the scene-by-scene scenario from the prompt. Reuses the same
  // business-info + scenario-write + fallback logic the auto path used, but
  // only returns the scenes for on-screen review; it renders nothing.
  async function writeFilmScenario(
    idea: string,
    options?: {
      duration?: number
      productUrl?: string
      characterUrl?: string
      withNarration?: boolean
      productName?: string | null
      characterName?: string | null
      cameraStyle?: string
      theme?: string
      unit?: 'scene' | 'plan' | 'film'
    },
  ): Promise<string[]> {
    const trimmed = idea.trim()
    if (!trimmed) throw new Error('Type a prompt first so I can write the film.')
    // The wizard owns these choices; fall back to the composer's duration only
    // when it did not supply one (the non-wizard auto-split path).
    const filmDuration = options?.duration ?? durationSeconds
    // scenario-write hard-requires the saved business info (400 without it), so
    // fetch it first, exactly like the product-ad caller does.
    let businessInfo = ''
    if (userId) {
      const { data: profile } = await supabase
        .from('generator_business_profiles')
        .select('business_info')
        .eq('user_id', userId)
        .maybeSingle()
      businessInfo = profile?.business_info?.trim() ?? ''
    }
    // How many 15s scenes this duration expects (mirrors scenario-write).
    // Derived rather than table-matched so the durations the wizard added
    // (60 -> 4, 90 -> 6) are covered; 135/45/30/15 keep their previous values.
    const expectedScenes = Math.max(1, Math.round(filmDuration / 15))
    // If the user has not saved business info, scenario-write will 400. Surface
    // a clear, actionable message instead of silently degrading to a repeated
    // prompt — the spec requires a real connected scenario or a clear error.
    if (!businessInfo) {
      throw new Error(
        'Add your business info first so the film can promote the right product. Open the Business Info panel and save a short description, then try again.',
      )
    }
    let scenes: string[] = []
    try {
      const { data, error } = await supabase.functions.invoke('scenario-write', {
        body: {
          idea: trimmed,
          durationSeconds: filmDuration,
          businessInfo,
          productUrl: options?.productUrl,
          characterUrl: options?.characterUrl,
          productName: options?.productName ?? undefined,
          characterName: options?.characterName ?? undefined,
          withNarration: options?.withNarration,
          cameraStyle: options?.cameraStyle,
          genre: options?.theme,
          unit: options?.unit ?? "film",
        },
      })
      if (error) throw error
      const raw = (data as { scenes?: unknown } | null)?.scenes
      if (Array.isArray(raw)) {
        scenes = raw
          .map((s) => (typeof s === 'string' ? s.trim() : ''))
          .filter((s) => s.length > 0)
      }
    } catch (err) {
      // Do NOT silently repeat the prompt. A failed scenario is a hard error so
      // the user can retry or fix their business info rather than approving a
      // film of duplicated scenes.
      const msg = await extractFunctionError(err, 'Could not write the scenario.')
      throw new Error(`Could not write the film scenario: ${msg}`)
    }
    if (scenes.length === 0) {
      throw new Error('The scenario came back empty — try rephrasing your prompt.')
    }
    return scenes
  }

  // Step 2 / Regenerate — generate ONE scene's preview start image and stage it
  // into wan-frames. Returns the staged URL (used both for the initial batch and
  // for a single-scene "Regenerate"). Renders no video.
  async function generateFilmSceneImage(
    sceneText: string,
    aspect?: FilmAspect,
    productUrls?: string[],
    characterUrl?: string,
    noText?: boolean,
    creative?: { cameraStyle?: string; cameraLabel?: string; theme?: string; themeLabel?: string },
    characterSheet?: boolean,
    correction?: string,
    storyboardSheet?: boolean,
  ): Promise<string> {
    // Every grouped angle of the selected product folder, not just one picked
    // by round-robin — the full group is what should ground each generation.
    const productUrlList = (productUrls ?? []).filter((u): u is string => !!u)
    // Preview images are generated at the ratio the clips will use, so the seed
    // frame matches the video (submitScenesAsJobs uses aspectRatio too).
    // The wizard's own aspect choice wins when it supplies one. FilmAspect is
    // constrained to a subset of Ratio, so no cast is needed.
    const ratio: Ratio = aspect ?? aspectRatio
    // Optional polish: turn the scene text into a tighter image prompt, passing
    // the wizard's camera angle + visual theme so they are enforced in the
    // image, not just the initial text.
    let imagePrompt = sceneText
    if (!storyboardSheet) {
      try {
        const { data: pData, error: pErr } = await supabase.functions.invoke('write-image-prompt', {
          body: {
            existingPrompt: sceneText,
            themeDescriptor: creative?.theme ?? '',
            themeLabel: creative?.themeLabel ?? '',
          },
        })
        if (!pErr) {
          const written = (pData as { prompt?: unknown } | null)?.prompt
          if (typeof written === 'string' && written.trim()) imagePrompt = written.trim()
        }
      } catch {
        /* keep the raw scene text as the image prompt */
      }
    }
    // Enforce the camera angle in the image prompt too (not just the scenario).
    if (creative?.cameraStyle) {
      imagePrompt = `${imagePrompt}\n\nCAMERA: ${creative.cameraStyle}`
    }
    if (!storyboardSheet) imagePrompt = appendPreviewQualityCorrection(imagePrompt, correction)
    // When BOTH a product and a character are present, compose them into a
    // single frame the same way Product Ad does — via ai-image-edit with
    // every grouped product angle plus the character as visual references.
    // This reliably keeps both identities together in the shot, while the
    // scene text still supplies the environment and events. The shared
    // request builder is the single source of truth for this array shape.
    if (productUrlList.length > 0 && characterUrl) {
      const composePrompt = buildSceneCompositionPrompt({
        sceneText: imagePrompt,
        productUrls: productUrlList,
        characterUrl,
        cameraStyle: creative?.cameraStyle,
        theme: creative?.theme,
        noText,
        characterSheet,
      })
      if (!composePrompt) throw new Error('Could not build the scene composition prompt')
      const { data: cData, error: cErr } = await supabase.functions.invoke('ai-image-edit', {
        body: buildSceneEditRequestBody({
          prompt: composePrompt,
          productUrls: productUrlList,
          characterUrl,
          characterSheet,
          aspectRatio: ratio,
        }),
      })
      if (cErr) {
        throw new Error(await extractFunctionError(cErr, 'Could not compose this preview image.'))
      }
      const composedUrl = (cData as { dataUrl?: unknown } | null)?.dataUrl
      if (typeof composedUrl !== 'string' || !composedUrl) throw new Error('No composed image returned')
      return await stageImageIntoFramesBucket(composedUrl)
    }
    // Single-identity path (product-only or character-only): keep the existing
    // ai-image-generate flow, which preserves the selected identity/identities.
    if (productUrlList.length > 0) {
      imagePrompt += `\n\nREFERENCE PRODUCT image: ${productUrlList[0]}\nThis product MUST appear prominently in this scene.`
    } else if (characterUrl) {
      imagePrompt += `\n\nREFERENCE CHARACTER image: ${characterUrl}\nThis character MUST appear prominently in this scene.`
      imagePrompt += `\nPreserve the exact character identity and design from the reference: face/head geometry, silhouette, proportions, materials, colors, markings, wardrobe, and accessories. A merely similar human, creature, mascot, android, or robot is not acceptable.`
      if (characterSheet) {
        imagePrompt += `\nThe character reference is a MULTI-VIEW CHARACTER SHEET: every view shows the SAME identity. Preserve that exact design — never redesign, recolor, or substitute a different or merely similar character.`
      }
    }
    // The wizard's "clean images" toggle: the model only avoids lettering when
    // the prompt says so, and the polish step above may have reworded the
    // prompt, so the directive is appended after it.
    if (noText) {
      imagePrompt = `${imagePrompt}\n\nStrictly no text of any kind in the image: no words, letters, numbers, captions, subtitles, signage text, logos, or watermarks.`
    }
    const { data: iData, error: iErr } = await supabase.functions.invoke('ai-image-generate', {
      body: buildSceneGenerateRequestBody({
        prompt: imagePrompt,
        productUrls: productUrlList,
        characterUrl,
        characterSheet,
        aspectRatio: ratio,
      }),
    })
    if (iErr) {
      throw new Error(await extractFunctionError(iErr, 'Could not generate this preview image.'))
    }
    const dataUrl = (iData as { dataUrl?: unknown } | null)?.dataUrl
    if (typeof dataUrl !== 'string' || !dataUrl) throw new Error('No image returned')
    return await stageImageIntoFramesBucket(dataUrl)
  }

  // Step 3 (ONLY after the explicit Approve click) — render the approved shots,
  // verify them, then assemble that exact ordered batch into one Final Film.
  async function renderApprovedFilm(
    scenes: string[],
    perSceneImageUrls: (string | undefined)[],
    options?: {
      duration?: number
      aspect?: FilmAspect
      withNarration?: boolean
      isPlanBased?: boolean
      identity?: FilmIdentity
      creative?: { cameraStyle?: string; cameraLabel?: string; theme?: string; themeLabel?: string }
      storyboard?: ApprovedStoryboardSnapshot
    },
  ): Promise<void> {
    if (isAutoFilming || isSubmitting || isMerging) return
    if (scenes.length === 0) {
      setComposerError('No scenes to render.')
      return
    }
    if (!selectedModel) {
      setComposerError('Pick a model before generating a film.')
      return
    }
    setIsAutoFilming(true)
    setComposerError(null)
    setVideoColumnMessage('Queueing your approved scenes…')
    const approvedScenario = scenes.join('\n\n')
    setPromptText(approvedScenario)
    if (options?.duration && [5, 10, 15, 30, 45, 60, 90, 135].includes(options.duration)) {
      setDurationSeconds(options.duration as 5 | 10 | 15 | 30 | 45 | 60 | 90 | 135)
    }
    if (options?.aspect) setAspectRatio(options.aspect)
    if (options?.storyboard?.sheetUrl) {
      setGenerationMode('image-to-video')
      setUploadTarget('Start')
      setUploadedFiles([{
        id: Date.now(),
        name: `storyboard-${scenes.length}-slots.jpg`,
        size: 0,
        target: 'Start',
        type: 'image/jpeg',
        status: 'ready',
        url: options.storyboard.sheetUrl,
        error: null,
      }])
    }
    try {
      const approvedProduct: ProjectProduct | null = options?.identity?.productUrl
        ? {
            id: options.identity.productId ?? 'wizard-product',
            url: options.identity.productUrl,
            urls: approvedProductViewUrls(options.identity.productUrl, options.identity.productUrls),
            category: options.identity.productCategory ?? 'legacy',
            title: options.identity.productName ?? null,
            description: options.identity.productDescription ?? null,
          }
        : null
      if (approvedProduct) assignProductToCurrentProject(approvedProduct)
      // Mirror the approved handoff in the composer: one unified scenario in
      // the prompt box and the single storyboard sheet in Start. Rendering uses
      // one sequential 5-second Wan job per storyboard slot.
      const unifiedScenario = scenes[0]?.trim() ?? ''
      if (unifiedScenario) setPromptText(unifiedScenario)
      if (options?.storyboard?.sheetUrl) {
        await handleUseImageAsStart(options.storyboard.sheetUrl)
      }
      const createdJobIds = await submitScenesAsJobs(scenes, options?.storyboard?.sheetUrl ?? perSceneImageUrls[0], {
        perSceneImageUrls,
        aspect: options?.aspect,
        durationSeconds: options?.duration,
        product: approvedProduct,
        storyboard: options?.storyboard,
        character: options?.identity?.characterUrl
          ? {
              id: 'wizard-character',
              url: options.identity.characterUrl,
              title: options.identity.characterName ?? null,
            }
          : null,
        cameraStyle: options?.creative?.cameraStyle,
        theme: options?.creative?.theme,
        withNarration: options?.withNarration,
        suppressPreviewUntilBatchSettles: true,
        isPlanBased: options?.isPlanBased,
      })
      const requestedSceneCount = scenes.filter((scene) => scene.trim().length > 0).length
      const queueFailedCount = Math.max(0, requestedSceneCount - createdJobIds.length)
      if (!createdJobIds || createdJobIds.length === 0) {
        setComposerError('No scenes could be queued for the film.')
        setVideoColumnMessage(`No clips finished. ${queueFailedCount} failed to queue; 0 pending.`)
        return
      }
      // Keep the approved unified scenario visible beside its staged Start
      // image. Legacy non-storyboard callers retain clear-after-queue behavior.
      if (!options?.storyboard) setPromptText('')

      // Wait for queued clips with a bounded poll. Completed cards are kept
      // even when another clip fails or remains pending at the deadline.
      setVideoColumnMessage('Generating every scene… keep this tab open.')
      const { result: batch, settled } = await waitForApprovedFilmBatch(createdJobIds)
      const failedCount = queueFailedCount + batch.failed.length
      if (batch.completed.length === 0) {
        setComposerError('The scenes did not finish rendering — please try again.')
        setVideoColumnMessage(
          `No clips finished. ${failedCount} failed; ${batch.pending.length} still pending after the wait limit.`,
        )
        return
      }
      // A playable file proves only technical render completion. Inspect the
      // actual behavior in every completed shot before calling it quality-ready.
      // Each result is isolated by job id: a failed evaluator verdict blocks
      // only that card and never discards or regenerates passing neighbors.
      setVideoColumnMessage('Checking each rendered shot for action quality…')
      const qualityCandidates: ShotActionQualityCandidate[] = []
      for (const jobId of batch.completed) {
        const job = settled.get(jobId)
        const storagePath = job?.video?.storage_path
        const signedVideoUrl = storagePath ? await signStorageUrl(storagePath) : null
        qualityCandidates.push({
          jobId,
          shotIndex: createdJobIds.indexOf(jobId),
          videoUrl: signedVideoUrl ?? '',
        })
      }
      const qualityBatch = await evaluateShotActionQualityBatch(
        scenes,
        qualityCandidates,
        async (request) => {
          if (!request.videoUrl) throw new Error('Rendered shot has no analyzable video URL.')
          const { data, error } = await supabase.functions.invoke<{ evaluation?: unknown }>('film-shot-quality', {
            body: request,
          })
          if (error) {
            throw new Error(await extractFunctionError(error, 'Shot quality evaluation failed.'))
          }
          return data?.evaluation
        },
        options?.identity?.productName,
      )

      const statusParts = [`${batch.completed.length} clip${batch.completed.length === 1 ? '' : 's'} rendered`]
      if (failedCount > 0) statusParts.push(`${failedCount} failed to render`)
      if (batch.pending.length > 0) statusParts.push(`${batch.pending.length} still pending`)
      if (qualityBatch.blocked.length > 0) {
        const blockedShots = qualityBatch.blocked.map((result) => `Shot ${result.shotIndex + 1}`).join(', ')
        const evaluatorErrors = qualityBatch.blocked.filter((result) => result.status === 'error').length
        const qualityFailures = qualityBatch.blocked.length - evaluatorErrors
        const reasons = [
          qualityFailures > 0 ? `${qualityFailures} failed action quality` : '',
          evaluatorErrors > 0 ? `${evaluatorErrors} could not be verified` : '',
        ].filter(Boolean).join('; ')
        setComposerError(`Action quality blocked ${blockedShots}. Regenerate only those cards; passing shots remain ready.`)
        setVideoColumnMessage(
          `${statusParts.join('; ')}. ${reasons}: ${blockedShots}. ${qualityBatch.passedJobIds.length} passing shot${qualityBatch.passedJobIds.length === 1 ? '' : 's'} remain ready; regenerate only the blocked cards.`,
        )
        return
      }

      statusParts.push(`${qualityBatch.passedJobIds.length} passed action quality`)
      // Assemble automatically only when every expected card completed and
      // every actual shot passed behavioral quality. Use the settled jobs in
      // scenario order so unrelated workspace clips can never enter the film.
      if (
        batch.failed.length === 0 &&
        batch.pending.length === 0 &&
        qualityBatch.allPassed
      ) {
        const approvedJobs = createdJobIds
          .map((jobId) => settled.get(jobId))
          .filter((job): job is JobDetail => Boolean(job?.video?.storage_path))
        if (approvedJobs.length !== createdJobIds.length) {
          throw new Error('Could not assemble the film because an approved shot is missing its video file.')
        }
        setVideoColumnMessage(`${statusParts.join('; ')}. Assembling your Final Film…`)
        await handleMergeAllVideos(approvedJobs)
      }
    } catch (err) {
      const rootError = err instanceof GlobalSceneBatchError ? err.cause : err
      const msg = generationStartErrorMessage(rootError, 'Could not generate the film.')
      setComposerError(msg)
      setVideoColumnMessage(msg)
    } finally {
      setIsAutoFilming(false)
    }
  }

  async function captureLastFrameAsBlob(videoUrl: string): Promise<Blob> {
    return await new Promise((resolve, reject) => {
      // Hard cap: a stalled metadata load or a never-firing seek used to hang
      // the scenario chain forever on "Waiting for Scene N…". Fail instead so
      // the retry/degrade path in waitForLastFrameUrl can take over.
      const timer = setTimeout(() => reject(new Error('Timed out loading previous clip for continuation')), 30_000)
      const settle = <T,>(fn: (value: T) => void) => (value: T) => {
        clearTimeout(timer)
        fn(value)
      }
      resolve = settle(resolve)
      reject = settle(reject)
      const v = document.createElement('video')
      v.crossOrigin = 'anonymous'
      v.muted = true
      v.playsInline = true
      v.preload = 'auto'
      v.src = videoUrl
      const onError = () => reject(new Error('Could not load previous video for continuation'))
      v.onerror = onError
      v.onloadedmetadata = () => {
        const target = Math.max(0, (Number.isFinite(v.duration) ? v.duration : 0) - 0.05)
        const onSeeked = () => {
          try {
            const canvas = document.createElement('canvas')
            canvas.width = v.videoWidth || 1280
            canvas.height = v.videoHeight || 720
            const ctx = canvas.getContext('2d')
            if (!ctx) return reject(new Error('Canvas unavailable'))
            ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
            canvas.toBlob((blob) => {
              if (!blob) return reject(new Error('Could not capture last frame'))
              resolve(blob)
            }, 'image/png')
          } catch (err) {
            reject(err as Error)
          }
        }
        v.onseeked = onSeeked
        try {
          v.currentTime = target
        } catch {
          v.play().then(() => v.pause()).then(() => { v.currentTime = target }).catch(onError)
        }
      }
    })
  }

  async function handleAddVideoCard() {
    setPromptText('')
    setUploadedFiles([])
    setComposerError(null)
    setVideoColumnMessage(null)
    setUploadTarget('Start')
    setPreviewVideoId(null)

    // Continuity rule: each new card must continue the previous render.
    // Auto-seed the previous video's last frame as the Start frame.
    const prev = generatedVideos.find(
      (v) => normalizeStatus(v.status) === 'completed' && v.video?.storage_path,
    )

    if (prev?.video?.storage_path && userId) {
      setGenerationMode('image-to-video')
      const seedId = Date.now()
      const placeholder: UploadedFile = {
        id: seedId,
        name: `continuation-from-${prev.id.slice(0, 6)}.png`,
        size: 0,
        target: 'Start',
        type: 'image/png',
        status: 'uploading',
        url: null,
        error: null,
      }
      setUploadedFiles([placeholder])
      try {
        const proxied = await proxiedVideoUrl(prev.video.storage_path)
        const blob = await captureLastFrameAsBlob(proxied)
        const storagePath = `${userId}/start-${Date.now()}-${crypto.randomUUID()}.png`
        const { error } = await supabase.storage
          .from(FRAMES_BUCKET)
          .upload(storagePath, blob, { contentType: 'image/png', upsert: false })
        if (error) throw new Error(error.message)
        const { data } = supabase.storage.from(FRAMES_BUCKET).getPublicUrl(storagePath)
        const displayUrl = await signFramesUrl(storagePath).catch(() => data.publicUrl)
        setUploadedFiles((current) =>
          current.map((f) =>
            f.id === seedId
              ? { ...f, status: 'ready', url: displayUrl, size: blob.size }
              : f,
          ),
        )
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not seed continuation frame'
        setUploadedFiles((current) => current.filter((f) => f.id !== seedId))
        setComposerError(`Continuation seed failed: ${msg}. Upload a Start frame manually.`)
      }
    }

    requestAnimationFrame(() => {
      promptInputRef.current?.focus()
      promptInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }

  async function editAndReuseJob(job: {
    id?: string
    input_prompt?: string
    first_frame_url?: string | null
    last_frame_url?: string | null
    status?: string
    video?: { storage_path?: string | null } | null
  }) {
    setComposerError(null)
    setVideoColumnMessage(null)
    // Continuation flow: the new prompt extends the clicked clip, so start
    // with an empty prompt and seed Start with this clip's LAST frame.
    setPromptText('')
    setUploadedFiles([])
    setUploadTarget('Start')
    setIsApprovedPanelOpen(false)
    setPreviewVideoId(null)

    const canContinue =
      Boolean(job.id)
      && Boolean(job.video?.storage_path)
      && normalizeStatus(job.status ?? '') === 'completed'
      && Boolean(userId)

    if (canContinue) {
      setGenerationMode('image-to-video')
      const seedId = Date.now()
      const placeholder: UploadedFile = {
        id: seedId,
        name: `continuation-from-${(job.id as string).slice(0, 6)}.png`,
        size: 0,
        target: 'Start',
        type: 'image/png',
        status: 'uploading',
        url: null,
        error: null,
      }
      setUploadedFiles([placeholder])
      try {
        const proxied = await proxiedVideoUrl(job.video!.storage_path as string)
        const blob = await captureLastFrameAsBlob(proxied)
        const storagePath = `${userId}/start-${Date.now()}-${crypto.randomUUID()}.png`
        const { error } = await supabase.storage
          .from(FRAMES_BUCKET)
          .upload(storagePath, blob, { contentType: 'image/png', upsert: false })
        if (error) throw new Error(error.message)
        const { data } = supabase.storage.from(FRAMES_BUCKET).getPublicUrl(storagePath)
        const displayUrl = await signFramesUrl(storagePath).catch(() => data.publicUrl)
        setUploadedFiles((current) =>
          current.map((f) =>
            f.id === seedId
              ? { ...f, status: 'ready', url: displayUrl, size: blob.size }
              : f,
          ),
        )
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not seed continuation frame'
        setUploadedFiles((current) => current.filter((f) => f.id !== seedId))
        setComposerError(`Continuation seed failed: ${msg}. Upload a Start frame manually.`)
      }
    } else {
      // Fallback: clip not yet rendered → reuse original frames + prompt.
      const hasFrames = Boolean(job.first_frame_url || job.last_frame_url)
      if (hasFrames) {
        setGenerationMode('image-to-video')
        const seeds: UploadedFile[] = []
        const baseId = Date.now()
        if (job.first_frame_url) {
          seeds.push({
            id: baseId,
            name: 'reused-start.png',
            size: 0,
            target: 'Start',
            type: 'image/png',
            status: 'ready',
            url: job.first_frame_url,
            error: null,
          })
        }
        if (job.last_frame_url) {
          seeds.push({
            id: baseId + 1,
            name: 'reused-end.png',
            size: 0,
            target: 'End',
            type: 'image/png',
            status: 'ready',
            url: job.last_frame_url,
            error: null,
          })
        }
        setUploadedFiles(seeds)
        setUploadTarget(job.first_frame_url ? 'End' : 'Start')
        setPromptText(job.input_prompt ?? '')
      } else {
        setGenerationMode('text-to-video')
        setPromptText(job.input_prompt ?? '')
      }
    }

    requestAnimationFrame(() => {
      promptInputRef.current?.focus()
      promptInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }

  /**
   * Re-run an existing card with the same prompt, model, aspect ratio, and
   * frames. Unlike editAndReuseJob, this does not touch the composer — it
   * creates a brand-new Job immediately and adds it to Pending.
   */
  async function regenerateCard(
    job: JobDetail,
    override?: { providerKey?: 'wan' | 'flow' | 'local'; requestedModel?: string; prompt?: string },
  ) {
    if (regeneratingIds.has(job.id)) return

    const prompt = (override?.prompt ?? job.input_prompt ?? '').trim()
    if (!prompt) {
      setVideoColumnMessage('Cannot regenerate: prompt is empty.')
      return
    }

    // Allow caller to override provider/model (e.g. user picked a different
    // provider from the Regenerate menu). Otherwise resolve from the card,
    // falling back to currently selected model.
    const providerKey = override?.providerKey
      ?? (job.provider_key as 'wan' | 'flow' | 'local' | null)
      ?? selectedModel?.providerKey
    const requestedModel = override?.requestedModel ?? job.model_key ?? selectedModel?.model
    if (!providerKey) {
      setVideoColumnMessage('Cannot regenerate: provider missing on this card.')
      return
    }

    const ratio = getRatioFor(job)
    const firstFrameUrl = job.first_frame_url ?? undefined
    const lastFrameUrl = job.last_frame_url ?? undefined
    // Prefer the original card's duration when known; otherwise fall back to 5s.
    const rawDur = job.video?.duration ?? null
    const durationSeconds: 5 | 10 | 15 = (() => {
      if (rawDur == null) return 5
      const r = Math.round(rawDur)
      if (r >= 13) return 15
      if (r >= 8) return 10
      return 5
    })()

    setRegeneratingIds((current) => {
      const next = new Set(current)
      next.add(job.id)
      return next
    })
    setComposerError(null)
    setVideoColumnMessage(null)

    let newJobId: string | null = null
    // A regenerated clip stays in the SAME project as its source clip.
    const draftGroupId =
      job.draft_group_id ?? draftGroupUuid(jobDraftMap[job.id]) ?? ensureActiveDraftGroupId()
    try {
      // Re-bake the pinned product into the start frame on regenerate so the
      // refreshed clip still matches the exact product.
      let regenFirstFrameUrl = firstFrameUrl
      if (selectedProduct && firstFrameUrl) {
        setVideoColumnMessage('Locking product into start frame…')
        regenFirstFrameUrl = await bakeProductIntoFrame(firstFrameUrl, selectedProduct, ratio)
        setVideoColumnMessage(null)
      } else if (selectedProduct && !firstFrameUrl) {
        // Source clip had no start frame: seed with the real product photo so the
        // regenerated clip actually reproduces the selected product.
        setVideoColumnMessage('Preparing product as start frame…')
        regenFirstFrameUrl = await productStartFrame(selectedProduct, ratio)
        setVideoColumnMessage((current) => current === 'Preparing product as start frame…' ? null : current)
      }
      const createdJob = await jobOrchestratorGateway.createJob({
        providerKey,
        requestedModel,
        prompt,
        firstFrameUrl: regenFirstFrameUrl,
        lastFrameUrl,
        // Preserve only the references this card was originally created with.
        // If none existed, only the currently selected product may be added;
        // never fall back to a stale/current character when UI says Add character.
        referenceImageUrls:
          (job.reference_image_urls && job.reference_image_urls.length > 0
            ? job.reference_image_urls
            : buildReferenceImageUrls(productViewsForScene(selectedProduct, 0))) ?? undefined,
        durationSeconds,
        aspectRatio: ratio,
        draftGroupId,
      })
      const seededJob = buildSeededJob(prompt, createdJob, {
        firstFrameUrl: regenFirstFrameUrl,
        lastFrameUrl,
      })
      newJobId = seededJob.id
      rememberClipRatio(seededJob.id, ratio)
      // Replace the old card in place; fall back to merge if it's gone.
      setGeneratedVideos((curr) => {
        const idx = curr.findIndex((j) => j.id === job.id)
        if (idx < 0) return mergeJob(curr, seededJob)
        const next = [...curr]
        next.splice(idx, 1, seededJob)
        return next
      })
      setPreviewVideoId((cur) => (cur === job.id ? seededJob.id : cur))
      setManualOrder((currentOrder) => {
        return spliceRegeneratedCard(
          currentOrder,
          displayedClips.map((c) => c.id),
          job.id,
          seededJob.id
        )
      })
      // Move the regenerating spinner from the old id to the new id so the
      // same slot keeps showing a loading state until polling resolves.
      setRegeneratingIds((current) => {
        const next = new Set(current)
        next.delete(job.id)
        next.add(seededJob.id)
        return next
      })
      markDerivedClip(job.id, seededJob.id)
      hydrateIfComplete(createdJob)
      // Permanently delete the old card now that the regenerated card has
      // replaced it: removes the DB row, the Storage video file, and every
      // local reference (workspace, project/archive, library, preview).
      // The new card uses a different id, so it is untouched. A cleanup
      // failure must not roll back or hide the freshly created card.
      try {
        await deleteCardConfirmed(job.id)
      } catch (cleanupError) {
        const cleanupMsg =
          cleanupError instanceof Error ? cleanupError.message : String(cleanupError)
        setVideoColumnMessage(`Regenerated, but could not remove the old card: ${cleanupMsg}`)
      }
    } catch (error) {
      const message = generationStartErrorMessage(error, 'Could not regenerate this card.')
      setVideoColumnMessage(message)
    } finally {
      setRegeneratingIds((current) => {
        const targetId = newJobId ?? job.id
        if (!current.has(targetId)) return current
        const next = new Set(current)
        next.delete(targetId)
        return next
      })
    }
  }


  function formatTimeMS(s: number): string {
    if (!Number.isFinite(s) || s < 0) s = 0
    const m = Math.floor(s / 60)
    const ss = Math.floor(s % 60)
    return `${m}:${ss.toString().padStart(2, '0')}`
  }

  function handleMusicButtonClick() {
    if (musicUrl) {
      setIsMusicDialogOpen(true)
    } else {
      // Offer both sources: a new upload, or a track already saved in
      // Storage › Audio (Audit #18 — previously upload-only).
      void loadArchive()
      setIsMusicSourceOpen(true)
    }
  }

  async function handlePickStorageMusic(item: UserAudioItem) {
    let url = item.url ?? null
    if (!url) {
      try {
        const { data } = await supabase.storage
          .from(USER_AUDIO_BUCKET)
          .createSignedUrl(item.storage_path, 60 * 60 * 24)
        url = data?.signedUrl ?? null
      } catch { /* fall through */ }
    }
    if (!url) return
    if (musicUrl) {
      try { URL.revokeObjectURL(musicUrl) } catch { /* ignore */ }
    }
    const dur = item.duration_seconds ?? 0
    setMusicName(item.name ?? 'Music')
    setMusicUrl(url)
    setMusicDuration(dur)
    setMusicRange([0, dur])
    setMusicTimeline([0, mergedDurationSec])
    setMusicFadeInSec(0)
    setMusicFadeOutSec(0)
    setIsMusicSourceOpen(false)
    setIsMusicDialogOpen(true)
  }

  function handleMusicFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (musicUrl) {
      try { URL.revokeObjectURL(musicUrl) } catch { /* ignore */ }
    }
    const url = URL.createObjectURL(file)
    setMusicName(file.name)
    setMusicUrl(url)
    setMusicDuration(0)
    setMusicRange([0, 0])
    setMusicTimeline([0, mergedDurationSec])
    setMusicFadeInSec(0)
    setMusicFadeOutSec(0)
    setIsMusicDialogOpen(true)
    // Persist the uploaded track so it appears in Storage › Audio.
    void persistUserAudio(file, 'music', file.name)
  }

  function handleMusicLoadedMetadata(e: SyntheticEvent<HTMLAudioElement>) {
    const dur = e.currentTarget.duration
    if (Number.isFinite(dur) && dur > 0) {
      setMusicDuration(dur)
      setMusicRange(([s, eEnd]) => {
        if (eEnd > s) return [s, Math.min(eEnd, dur)]
        return [0, dur]
      })
    }
  }

  function handleClearMusic() {
    if (musicUrl) {
      try { URL.revokeObjectURL(musicUrl) } catch { /* ignore */ }
    }
    setMusicName(null)
    setMusicUrl(null)
    setMusicDuration(0)
    setMusicRange([0, 0])
    setMusicTimeline([0, 0])
    setMusicFadeInSec(0)
    setMusicFadeOutSec(0)
    setIsMusicDialogOpen(false)
  }

  function handleVoiceoverAsSoundtrack(url: string, name: string) {
    if (voiceoverUrl) {
      try { URL.revokeObjectURL(voiceoverUrl) } catch { /* ignore */ }
    }
    setVoiceoverUrl(url)
    setVoiceoverName(name)
    setVoiceoverDuration(0)
    setVoiceoverRange([0, 0])
    setVoiceoverTimeline([0, mergedDurationSec])
    // Keep the dialog open so the full settings panel surfaces immediately.
    // Voiceover persistence to Storage › Audio happens at generation time
    // inside VoiceoverDialog, so no extra save is needed here.
  }



  function handleClearVoiceover() {
    if (voiceoverUrl) {
      try { URL.revokeObjectURL(voiceoverUrl) } catch { /* ignore */ }
    }
    setVoiceoverUrl(null)
    setVoiceoverName(null)
    setVoiceoverVolume(1)
    setVoiceoverClipVolume(0.3)
    setVoiceoverDuration(0)
    setVoiceoverRange([0, 0])
    setVoiceoverTimeline([0, 0])
  }

  function handlePreviewMusicRange() {
    musicWaveformRef.current?.playRange(musicRange[0], musicRange[1])
  }

  async function handleMergeAllVideos(): Promise<void>
  async function handleMergeAllVideos(approvedJobs: readonly JobDetail[]): Promise<void>
  async function handleMergeAllVideos(approvedJobs?: readonly JobDetail[]): Promise<void> {
    if (isMerging) return
    // Capture snapshots before resume (resume's setState won't reflect synchronously).
    const videoSnapshotForMerge = selectedProjectId
      ? (projectSourceJobs[selectedProjectId] ?? draftSourceJobs[selectedProjectId] ?? [])
      : []
    const imageSnapshotForMerge = selectedProjectId
      ? (projectSourceImages[selectedProjectId] ?? draftSourceImages[selectedProjectId] ?? [])
      : []
    if (!approvedJobs) resumeSelectedProject()

    // Build the merge set strictly from the ACTIVE scope so clips/images
    // belonging to other drafts or finalized projects can never leak in.
    //
    // - Selected project/draft: use ONLY that snapshot (hydrated with live data
    //   when available). Never union with all generatedVideos/userImages.
    // - Default workspace: same filtering rule as displayedVideos +
    //   visibleUserImages (exclude clips claimed by ANY other project/draft
    //   snapshot, and workspace-hidden ids).
    const videoJobsById = new Map<string, JobDetail>()
    const liveVideoById = new Map(generatedVideos.map((v) => [v.id, v]))
    const liveImageById = new Map(userImages.map((i) => [i.id, i]))
    let imageList: UserImageItem[] = []

    if (approvedJobs) {
      for (const job of approvedJobs) {
        if (normalizeStatus(job.status) === 'completed' && job.video?.storage_path) {
          videoJobsById.set(job.id, job)
        }
      }
    } else if (selectedProjectId) {
      for (const j of videoSnapshotForMerge) {
        const live = liveVideoById.get(j.id) ?? j
        if (normalizeStatus(live.status) === 'completed' && live.video?.storage_path) {
          videoJobsById.set(live.id, live)
        }
      }
      imageList = imageSnapshotForMerge.map((s) => liveImageById.get(s.id) ?? s)
    } else {
      const claimedJobIds = new Set<string>()
      for (const clips of Object.values(projectSourceJobs)) {
        for (const c of clips) claimedJobIds.add(c.id)
      }
      for (const [did, clips] of Object.entries(draftSourceJobs)) {
        if (did === activeDraftId) continue
        for (const c of clips) claimedJobIds.add(c.id)
      }
      for (const v of completedSourceVideos) {
        if (!activeJobIds.has(v.id)) continue
        if (workspaceHiddenJobIds.has(v.id)) continue
        if (claimedJobIds.has(v.id)) continue
        videoJobsById.set(v.id, v)
      }
      imageList = visibleUserImages
    }

    const baseClips: UnifiedClip[] = [
      ...Array.from(videoJobsById.values()).map((job) => ({
        kind: 'video' as const,
        id: job.id,
        createdAt: job.created_at,
        job,
      })),
      ...imageList.map((image) => ({
        kind: 'image' as const,
        id: image.id,
        createdAt: image.created_at,
        image,
      })),
    ]
    // Apply the same ordering rule as displayedClips: effectiveManualOrder first,
    // then chronological ASC for anything not in the manual list.
    const chronoAsc = approvedJobs
      ? [...baseClips]
      : [...baseClips].sort(
          (l, r) => new Date(l.createdAt).getTime() - new Date(r.createdAt).getTime(),
        )
    let eligibleClips: UnifiedClip[] = chronoAsc
    if (!approvedJobs && effectiveManualOrder) {
      const byId = new Map(chronoAsc.map((c) => [c.id, c]))
      const ordered: UnifiedClip[] = []
      for (const id of effectiveManualOrder) {
        const c = byId.get(id)
        if (c) {
          ordered.push(c)
          byId.delete(id)
        }
      }
      for (const c of chronoAsc) if (byId.has(c.id)) ordered.push(c)
      eligibleClips = ordered
    }

    if (eligibleClips.length < 1) {
      setVideoColumnMessage('Need at least 1 finished item (video or image) to finalize.')
      return
    }
    if (!userId) {
      setVideoColumnMessage('Sign in to merge videos.')
      return
    }

    setIsMerging(true)
    setMergeProgress(0)
    setMergeStage(null)
    setVideoColumnMessage(null)
    const pipeline = createFinalFilmPipeline(10 * 60_000)
    mergeAbortRef.current = pipeline.controller
    const stopPipelineUi = () => {
      pipeline.finish()
      mergeAbortRef.current = null
      setIsMerging(false)
      setMergeProgress(0)
      setMergeStage(null)
    }

    // Pre-flight: verify each video clip's source file is actually reachable.
    // Stale snapshots in localStorage can reference Veo files that were deleted
    // on the server; those would 404 inside mergeVideoUrls and abort the whole
    // Final Film with an opaque "Failed to load video" error.
    const brokenClips: { id: string; filename: string; jobId: string }[] = []
    {
      let checks: { clip: UnifiedClip; ok: boolean }[]
      try {
        checks = await pipeline.race(Promise.all(
          eligibleClips.map(async (clip) => {
            if (clip.kind !== 'video') return { clip, ok: true }
            const src = clip.job.video?.storage_path as string | undefined
            if (!src) return { clip, ok: false }
            try {
              const probeUrl = await pipeline.race(proxiedVideoUrl(src))
              const res = await pipeline.race(fetch(probeUrl, {
                method: 'HEAD',
                cache: 'no-store',
                signal: pipeline.signal,
              }))
              return { clip, ok: res.ok }
            } catch {
              if (pipeline.signal.aborted) throw pipeline.signal.reason
              return { clip, ok: false }
            }
          }),
        ))
      } catch (error) {
        stopPipelineUi()
        setVideoColumnMessage(
          error instanceof MergeCancelledError
            ? 'Rendering cancelled.'
            : error instanceof Error
              ? error.message
              : 'Could not verify source videos.',
        )
        return
      }
      const goodClips: UnifiedClip[] = []
      for (const { clip, ok } of checks) {
        if (ok) {
          goodClips.push(clip)
        } else if (clip.kind === 'video') {
          const src = (clip.job.video?.storage_path as string | undefined) ?? ''
          const filename = src.split('/').pop() || clip.id
          brokenClips.push({ id: clip.id, filename, jobId: clip.id })
        }
      }
      eligibleClips = goodClips
    }

    if (brokenClips.length > 0) {
      // Drafts are protected: clips that belong to any draft snapshot are
      // only skipped for this Final Film run (so the user can regenerate),
      // but their workspace card stays so the draft never silently loses
      // its video content. Non-draft broken clips are hidden as before.
      const draftProtectedIds = new Set<string>()
      for (const arr of Object.values(draftSourceJobs)) {
        for (const c of arr) draftProtectedIds.add(c.id)
      }
      const hideable = brokenClips.filter((b) => !draftProtectedIds.has(b.jobId))
      if (hideable.length > 0) {
        setWorkspaceHiddenJobIds((curr) => {
          const next = new Set(curr)
          for (const b of hideable) next.add(b.jobId)
          persistWorkspaceHiddenJobIds(next)
          return next
        })
        unmarkActiveJobs(hideable.map((b) => b.jobId))
      }
    }

    if (eligibleClips.length < 1) {
      const names = brokenClips.map((b) => `"${b.filename}"`).join(', ')
      setVideoColumnMessage(
        brokenClips.length > 0
          ? `Source file(s) missing on server: ${names}. Broken clip(s) removed from workspace — please regenerate.`
          : 'Need at least 1 finished item (video or image) to finalize.',
      )
      stopPipelineUi()
      return
    }

    // Single-clip Final Film is always allowed — edits and audio are optional.
    // Final Film now saves the recorder's stable WebM output directly. Do not
    // pre-load ffmpeg.wasm here; that was the root cause of long projects
    // freezing around the old 95% encoding stage.
    if (brokenClips.length > 0) {
      const names = brokenClips.map((b) => `"${b.filename}"`).join(', ')
      console.warn('[merge] skipped broken clips:', names)
    }
    // Pre-flight: refresh the auth session so the storage upload at the end
    // of Final Film never fails with a stale token (which would otherwise
    // leave the UI stuck right after the merge finalizes).
    try {
      try { await pipeline.race(supabase.auth.refreshSession()) } catch {
        if (pipeline.signal.aborted) throw pipeline.signal.reason
        // A refresh failure is non-fatal; the existing session may still work.
      }
      // Determine target dimensions from the first video clip (mergeVideos.ts uses
      // the first clip's intrinsic size). If no video, fall back to a 1080p frame.
      const firstVideo = eligibleClips.find((c) => c.kind === 'video') as Extract<UnifiedClip, { kind: 'video' }> | undefined
      let targetSize: { width: number; height: number } | undefined
      const firstVideoSrc = firstVideo
        ? (editedClips[firstVideo.job.id]?.url ?? (firstVideo.job.video?.storage_path as string | undefined))
        : undefined
      if (firstVideoSrc) {
        try {
          const probeUrl = await pipeline.race(proxiedVideoUrl(firstVideoSrc))
          targetSize = await pipeline.race(new Promise((resolve) => {
            const v = document.createElement('video')
            v.crossOrigin = 'anonymous'
            v.muted = true
            v.preload = 'metadata'
            v.onloadedmetadata = () => resolve({ width: v.videoWidth || 1280, height: v.videoHeight || 720 })
            v.onerror = () => resolve({ width: 1280, height: 720 })
            v.src = probeUrl
          }))
        } catch {
          if (pipeline.signal.aborted) throw pipeline.signal.reason
          targetSize = { width: 1280, height: 720 }
        }
      } else {
        const r = aspectRatio
        targetSize = r === '9:16' ? { width: 1080, height: 1920 } : r === '1:1' ? { width: 1080, height: 1080 } : { width: 1920, height: 1080 }
      }

      // Build the merge clip list in display order. Image clips are handed
      // to the merger as native `{ kind: 'image', durationSec }` entries —
      // the merger paints them straight onto the recording canvas, which
      // avoids the duration-less MediaRecorder WebM that used to break
      // Final Film with "Clip #N has no playable content (duration=0, ...)".
      const mergeClips: import('@/modules/generator-ui/lib/mergeVideos').MergeClip[] = []
      for (const clip of eligibleClips) {
        if (clip.kind === 'video') {
          // Prefer the locally trimmed/edited blob when one exists, so a card
          // the user cut down is merged as its TRIMMED version — not the
          // original long source. Falls back to the stored file otherwise.
          const rawSrc =
            editedClips[clip.job.id]?.url ??
            (clip.job.video!.storage_path as string)
          const src = await pipeline.race(proxiedVideoUrl(rawSrc))
          mergeClips.push({ kind: 'video', url: src })
        } else {
          const seconds = Math.max(1, Math.min(15, clip.image.still_duration_seconds || 3))
          const src = await pipeline.race(proxiedVideoUrl(clip.image.storage_path))
          mergeClips.push({ kind: 'image', url: src, durationSec: seconds })
        }
      }

      // Bake the film cover (if any) as the opening segment so it is truly
      // rendered into the exported file and becomes the natural first-frame
      // thumbnail. It is held for the user-configured cover duration.
      // SECURITY: currentCover is derived from coverScopeKey (the current
      // project/draft scope) ONLY. Covers from other scopes, stale
      // localStorage entries, or previous projects can never reach here.
      let renderedCoverDuration = 0
      if (currentCover?.storage_path) {
        try {
          const coverSrc = await pipeline.race(proxiedVideoUrl(currentCover.storage_path))
          mergeClips.unshift({ kind: 'image', url: coverSrc, durationSec: currentCoverDuration })
          renderedCoverDuration = currentCoverDuration
        } catch (e) {
          if (pipeline.signal.aborted) throw pipeline.signal.reason
          console.warn('[merge] could not load cover image, skipping cover:', e)
        }
      }

      // Build per-gap transition specs (one entry per gap = clips - 1).
      // The cover (when present) is the first clip; give its trailing gap a
      // plain cut so the gap count stays mergeClips.length - 1.
      const transitionsForMerge: TransitionSpec[] = []
      if (mergeClips.length > eligibleClips.length) {
        transitionsForMerge.push({ id: 'cut', durationMs: 0 })
      }
      for (const clip of eligibleClips.slice(0, -1)) {
        const spec = transitions[clip.id]
        transitionsForMerge.push(spec ?? { id: 'cut', durationMs: 0 })
      }


      const hasMusic = Boolean(musicUrl && musicRange[1] > musicRange[0])
      const hasVoiceover = Boolean(voiceoverUrl)
      // Music and voiceover timelines are authored relative to the film's real
      // content. When a cover was rendered first, shift both tracks by that
      // exact duration so no project audio can play over the cover.
      const shiftedMusicTimeline = shiftAudioTimelineAfterCover(musicTimeline, renderedCoverDuration)
      const shiftedVoiceoverTimeline = shiftAudioTimelineAfterCover(voiceoverTimeline, renderedCoverDuration)
      const mixedClipVolume = hasMusic
        ? (soundtrackMode === 'music-only' ? 0 : clipVolume)
        : (hasVoiceover ? voiceoverClipVolume : 1)
      const audioOpt = hasMusic || hasVoiceover
        ? {
            music: hasMusic
              ? {
                  src: musicUrl as string,
                  startSec: musicRange[0],
                  endSec: musicRange[1],
                  musicVolume,
                  fadeInSec: musicFadeInSec,
                  fadeOutSec: musicFadeOutSec,
                  timelineStartSec: shiftedMusicTimeline.timelineStartSec,
                  timelineEndSec: shiftedMusicTimeline.timelineEndSec,
                }
              : undefined,
            voiceover: hasVoiceover
              ? {
                  src: voiceoverUrl as string,
                  volume: voiceoverVolume,
                  sourceStartSec: voiceoverRange[1] > voiceoverRange[0] ? voiceoverRange[0] : undefined,
                  sourceEndSec: voiceoverRange[1] > voiceoverRange[0] ? voiceoverRange[1] : undefined,
                  timelineStartSec: shiftedVoiceoverTimeline.timelineStartSec,
                  timelineEndSec: shiftedVoiceoverTimeline.timelineEndSec,
                }
              : undefined,
            clipVolume: mixedClipVolume,
          }
        : undefined
      const overlayArg = contactActive
        ? { lines: activeContactOverlay.lines, position: contactOverlay.position, offset: contactOverlay.offset ?? undefined, logoUrl: activeContactOverlay.logoUrl, scale: contactOverlay.scale ?? 1, panelEnabled: activeContactOverlay.panelEnabled, panelColor: contactOverlay.panelColor, panelOpacity: contactOverlay.panelOpacity, textColor: contactOverlay.textColor, fontFamily: contactOverlay.fontFamily }
        : undefined
      const mergeProgressCb = (p: import('@/modules/generator-ui/lib/mergeVideos').MergeProgress) => {
        // Map stages into a monotonic 1..99 percent so the UI keeps
        // moving past the old 95% cap during encode and upload.
        if (p.stage === 'encoding') {
          setMergeStage('encoding')
          setMergeProgress(Math.max(95, Math.min(99, Math.round(p.ratio * 100))))
        } else if (p.stage === 'finalizing') {
          setMergeStage('finalizing')
          setMergeProgress((curr) => Math.max(curr, 95))
        } else {
          setMergeStage('recording')
          // Record/transition stages cap at 94 to reserve 95+ for finalize/encode.
          setMergeProgress(Math.max(1, Math.min(94, Math.round(p.ratio * 100))))
        }
      }
      type MergeFn = typeof mergeVideoUrls
      const runMerge = (fn: MergeFn) => pipeline.race(
        fn(mergeClips, mergeProgressCb, audioOpt, transitionsForMerge, pipeline.signal, overlayArg),
      )

      // Prefer the deterministic WebCodecs MP4 encoder — it produces a smooth,
      // lag-free file because encoding is decoupled from wall-clock. Fall back
      // to the legacy live-recorder path when WebCodecs is unavailable or the
      // browser rejects the encoder configuration mid-run.
      let mergeRes: import('@/modules/generator-ui/lib/mergeVideos').MergeResult
      if (canEncodeWithWebCodecs()) {
        try {
          mergeRes = await runMerge(mergeVideoUrlsWebCodecs)
        } catch (err) {
          if (err instanceof WebCodecsUnsupportedError) {
            console.warn('[merge] WebCodecs unsupported, falling back to live recorder:', err)
            mergeRes = await runMerge(mergeVideoUrls)
          } else {
            throw err
          }
        }
      } else {
        mergeRes = await runMerge(mergeVideoUrls)
      }

      if (pipeline.signal.aborted) throw pipeline.signal.reason

      setMergeStage('uploading')
      setMergeProgress(99)
      const filename = `merged-${Date.now()}.${mergeRes.extension}`
      const storagePath = `${userId}/${filename}`
      const uploadPromise = supabase.storage
        .from(MERGED_BUCKET)
        .upload(storagePath, mergeRes.blob, { contentType: mergeRes.mimeType, upsert: false })
      const { error: upErr } = await awaitUploadWithLateCleanup(
        uploadPromise,
        pipeline.race,
        async () => {
          const { error } = await supabase.storage.from(MERGED_BUCKET).remove([storagePath])
          if (error) console.warn('[merge] failed to clean up late upload', { storagePath, error })
        },
      )
      if (upErr) throw new Error(upErr.message)
      pipeline.finish()

      setMergeProgress(100)
      setMergeStage(null)
      const { data } = supabase.storage.from(MERGED_BUCKET).getPublicUrl(storagePath)
      const publicUrl = data.publicUrl


      // Final Film preview overlay — Pending source clips stay untouched.
      const firstClipId = eligibleClips[0]?.id
      const mergedRatio: Ratio = (firstClipId ? clipAspectRatios[firstClipId] : undefined) ?? aspectRatio
      setLastMergedPreview({ url: publicUrl, ratio: mergedRatio, clipCount: mergeClips.length })
      setPreviewDismissed(false)
      setPreviewVideoId(null)

      const mergedId = `merged-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`
      // Keep poster bytes out of localStorage/library JSON. The existing
      // private merged-videos bucket stores the image; failure is non-fatal
      // because LibraryCardPreview can fall back to the video itself.
      const posterDataUrl = await captureVideoPoster(mergeRes.blob)
      const posterStorageRef = await persistFinalFilmPoster(
        posterDataUrl,
        userId,
        mergedId,
        MERGED_BUCKET,
        (path, blob, options) =>
          supabase.storage.from(MERGED_BUCKET).upload(path, blob, options),
      )

      // Register the merged film in Your Library (left panel). This does NOT
      // touch Pending (generatedVideos); it only appends a JobDetail entry to
      // mergedEntries + approvedIds (persisted in localStorage), exactly like
      // saved library cards.
      const nowIso = new Date().toISOString()
      // Aggregate narration from source clips (in merge order) so the narration-review
      // panel can find the expected narration on this merged entry without querying clips.
      const aggregatedNarrationText = eligibleClips
        .filter((c): c is Extract<UnifiedClip, { kind: 'video' }> => c.kind === 'video')
        .map((c) => c.job.narration_text)
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .join('\n') || null
      const libraryEntry: JobDetail = {
        id: mergedId,
        status: 'completed',
        narration_text: aggregatedNarrationText,
        input_prompt: finalFilmAutoName({
          createdAt: new Date(nowIso),
          productName: selectedProduct?.title,
          clipCount: mergeClips.length,
        }),
        provider_key: 'final-film',
        model_key: 'merge',
        provider_job_id: null,
        first_frame_url: null,
        last_frame_url: null,
        requested_duration: null,
        requested_aspect_ratio: mergedRatio,
        created_at: nowIso,
        updated_at: nowIso,
        video: {
          id: mergedId,
          storage_path: publicUrl,
          thumbnail_url: posterStorageRef,
          aspect_ratio: mergedRatio,
          duration: null,
        },
      }
      setMergedEntries((prev) => {
        const next = [libraryEntry, ...prev]
        persistMerged(next)
        return next
      })
      setApprovedIds((prev) => {
        const next = new Set(prev)
        next.add(mergedId)
        if (approvedStorageKey) {
          try { window.localStorage.setItem(approvedStorageKey, JSON.stringify(Array.from(next))) } catch { /* ignore */ }
        }
        return next
      })
      // Finalization changes only the lifecycle id of this same project. Move
      // its cover (and duration) to the Final entry before retiring the Draft
      // scope so Reopen can restore it instead of finding an orphaned mapping.
      setCoverImages((prev) => {
        const next = moveCoverBetweenScopes(prev, coverScopeKey, mergedId)
        if (next !== prev) persistCoverImages(next)
        return next
      })
      setCoverDurations((prev) => {
        const next = moveCoverDurationBetweenScopes(prev, coverScopeKey, mergedId)
        if (next !== prev) persistCoverDurations(next)
        return next
      })
      // Final Film produced — run the copyright/content check ONCE in the
      // background so the Library shield turns green (approved) or red
      // (rejected) without any manual action. The verdict is persisted server
      // side, so this never re-runs for the same film.
      if (!copyrightAutoRunRef.current.has(mergedId)) {
        copyrightAutoRunRef.current.add(mergedId)
        void runCopyrightCheck(libraryEntry, { silent: true })
      }
      // Snapshot the source clips (video jobs only) so opening this Library
      // card later shows the correct HISTORY in selected-project mode.
      {
        const sourceJobs: JobDetail[] = eligibleClips
          .filter((c): c is Extract<UnifiedClip, { kind: 'video' }> => c.kind === 'video')
          .map((c) => c.job)
        if (sourceJobs.length > 0) {
          // Persist each source clip's video bytes to our own bucket so the
          // snapshot keeps working even after the provider's signed URL
          // expires. If a clip is already on our host, skip the re-upload.
          const OWN_HOST_RE = /(^|\.)supabase\.co$/i
          const isOwnHosted = (url: string): boolean => {
            try {
              const u = new URL(url)
              if (typeof window !== 'undefined' && u.host === window.location.host) return true
              return OWN_HOST_RE.test(u.host)
            } catch { return false }
          }
          const stableJobs: JobDetail[] = await Promise.all(
            sourceJobs.map(async (job) => {
              const src = job.video?.storage_path
              if (!src || !userId || isOwnHosted(src)) return job
              // Per-source hard timeout: a hanging fetch/upload here must never
              // keep Final Film spinning — the film itself is already saved.
              const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
                Promise.race([
                  p,
                  new Promise<T>((_, reject) =>
                    setTimeout(() => reject(new Error('snapshot timed out')), ms),
                  ),
                ])
              try {
                const proxied = await proxiedVideoUrl(src)
                const resp = await withTimeout(fetch(proxied), 60_000)
                if (!resp.ok) throw new Error(`fetch ${resp.status}`)
                const blob = await withTimeout(resp.blob(), 60_000)
                const ct = blob.type || 'video/mp4'
                const ext = ct.includes('webm') ? 'webm' : 'mp4'
                const path = `${userId}/source-snapshot-${job.id}-${Date.now()}.${ext}`
                const up = await withTimeout(
                  supabase.storage
                    .from(MERGED_BUCKET)
                    .upload(path, blob, { contentType: ct, upsert: false }),
                  90_000,
                )
                if (up.error) throw new Error(up.error.message)
                const publicUrl = supabase.storage.from(MERGED_BUCKET).getPublicUrl(path).data.publicUrl
                return { ...job, video: { ...job.video!, storage_path: publicUrl } }
              } catch (err) {
                console.warn('[snapshot] source persist failed; keeping original URL', { jobId: job.id, err })
                return job
              }
            }),
          )
          const nextMap = { ...projectSourceJobs, [mergedId]: stableJobs }
          setProjectSourceJobs(nextMap)
          persistProjectSourceJobs(nextMap)
        }
      }
      // Same for source images: claim them under this merged project so they
      // disappear from Pending and reappear inside the Library card's HISTORY.
      {
        const sourceImages: UserImageItem[] = eligibleClips
          .filter((c): c is Extract<UnifiedClip, { kind: 'image' }> => c.kind === 'image')
          .map((c) => c.image)
        if (sourceImages.length > 0) {
          const nextImgMap = { ...projectSourceImages, [mergedId]: sourceImages }
          setProjectSourceImages(nextImgMap)
          persistProjectSourceImages(nextImgMap)
        }
      }
      // Snapshot the project's own music / voiceover into the public
      // MERGED_BUCKET so the finalized card can play + download the exact audio
      // that this project used, surviving refresh. Best-effort: never block
      // finalization if an audio copy fails.
      if ((hasMusic || hasVoiceover) && userId) {
        try {
          const entry: ProjectAudio = {}
          if (hasMusic && musicUrl) {
            const url = await persistAudioToStorage(musicUrl, 'music', mergedId)
            if (url) entry.music = { url, name: musicName ?? 'Music' }
          }
          if (hasVoiceover && voiceoverUrl) {
            const url = await persistAudioToStorage(voiceoverUrl, 'voice', mergedId)
            if (url) entry.voiceover = { url, name: voiceoverName ?? 'Voiceover' }
          }
          // Capture the full mix so "Reopen for editing" restores the exact
          // Final Film sound, not just the raw music/voiceover files.
          entry.settings = {
            musicRange: hasMusic ? musicRange : undefined,
            musicTimeline: hasMusic ? musicTimeline : undefined,
            musicVolume: hasMusic ? musicVolume : undefined,
            musicFadeInSec: hasMusic ? musicFadeInSec : undefined,
            musicFadeOutSec: hasMusic ? musicFadeOutSec : undefined,
            voiceoverRange: hasVoiceover ? voiceoverRange : undefined,
            voiceoverTimeline: hasVoiceover ? voiceoverTimeline : undefined,
            voiceoverVolume: hasVoiceover ? voiceoverVolume : undefined,
            clipVolume,
            voiceoverClipVolume,
            soundtrackMode,
          }
          if (entry.music || entry.voiceover) {
            const nextAudio = { ...projectAudio, [mergedId]: entry }
            setProjectAudio(nextAudio)
            persistProjectAudio(nextAudio)
          }
        } catch (err) {
          console.warn('[audio-snapshot] failed', err)
        }
      }

      // The in-progress chain just became a Final video — retire any draft
      // entries tied to this finalization so they disappear from the Drafts
      // section. Source clips are already claimed under
      // projectSourceJobs[mergedId], so they remain visible inside the new
      // Library card's HISTORY view.
      {
        const draftIdsToRemove = new Set<string>()
        if (activeDraftId) draftIdsToRemove.add(activeDraftId)
        if (selectedProjectId && selectedProjectId.startsWith('draft-')) {
          draftIdsToRemove.add(selectedProjectId)
        }
        if (draftIdsToRemove.size > 0) {
          setDraftEntries((prev) => {
            const next = prev.filter((d) => !draftIdsToRemove.has(d.id))
            persistDraftEntries(next)
            return next
          })
          setDraftSourceJobs((prev) => {
            const next = { ...prev }
            for (const id of draftIdsToRemove) delete next[id]
            persistDraftSourceJobs(next)
            return next
          })
          setDraftSourceImages((prev) => {
            const next = { ...prev }
            for (const id of draftIdsToRemove) delete next[id]
            persistDraftSourceImages(next)
            return next
          })
          setDeletedDraftIds((prev) => {
            const next = new Set(prev)
            for (const id of draftIdsToRemove) next.add(id)
            persistDeletedDraftIds(next)
            return next
          })
        }
        // Re-stamp ownership: the exact items that went into this Final Film
        // now belong to the merged project, not a draft. Strip them from the
        // draft ownership maps so the orphan/backfill effects can never pull
        // them back into a draft and leak them into another project's Pending.
        {
          const mergedJobIds = new Set(
            eligibleClips.filter((c) => c.kind === 'video').map((c) => c.id),
          )
          const mergedImageIds = new Set(
            eligibleClips.filter((c) => c.kind === 'image').map((c) => c.id),
          )
          if (mergedJobIds.size > 0) {
            setJobDraftMap((prev) => {
              let changed = false
              const next = { ...prev }
              for (const id of mergedJobIds) { if (id in next) { delete next[id]; changed = true } }
              if (!changed) return prev
              persistJobDraftMap(next)
              return next
            })
          }
          if (mergedImageIds.size > 0) {
            setImageDraftMap((prev) => {
              let changed = false
              const next = { ...prev }
              for (const id of mergedImageIds) { if (id in next) { delete next[id]; changed = true } }
              if (!changed) return prev
              persistImageDraftMap(next)
              return next
            })
            // Tombstone the per-item orphan draft ids so backfill can't rebuild
            // an isolated draft from these now-finalized images.
            setDeletedDraftIds((prev) => {
              const next = new Set(prev)
              for (const id of mergedImageIds) next.add(`draft-orphan-img-${id}`)
              persistDeletedDraftIds(next)
              return next
            })
          }
        }
        // The cover was moved to mergedId above as part of this same project's
        // lifecycle transition. It remains isolated from every other project.
        setActiveDraftId(null)
        persistActiveDraftId(null)
        if (selectedProjectId && selectedProjectId.startsWith('draft-')) {
          setSelectedProjectId(mergedId)
        }
      }



      // Final Film is done — auto Start Over so the workspace is fresh for
      // the next project. Source clips are already claimed by
      // projectSourceJobs[mergedId] / projectSourceImages[mergedId], so
      // resetWorkspace will only hide them from the workspace, not delete.
      // The new Final Film stays in mergedEntries (Library) untouched.
      resetWorkspace({ keepPreview: false })
      setActiveJobIds(new Set()); persistActiveJobIds(new Set())
      setActiveImageIds(new Set()); persistActiveImageIds(new Set())









    } catch (err) {
      if (err instanceof MergeCancelledError) {
        console.info('[merge] cancelled by user')
        setVideoColumnMessage('Rendering cancelled.')
      } else {
      // Log the raw err first so we never lose detail to fallback strings.
      console.error('[merge] failed', err, {
        type: typeof err,
        isError: err instanceof Error,
        keys: err && typeof err === 'object' ? Object.keys(err as object) : null,
      })
      const msg = err instanceof Error
        ? (err.message || err.name || 'Error')
        : typeof err === 'string'
          ? err
          : (() => { try { return JSON.stringify(err) || 'unknown error' } catch { return 'unknown error' } })()
      const urlMatch = msg.match(/https?:\/\/\S+/)
      const filename = urlMatch ? (urlMatch[0].split('?')[0].split('/').pop() || '') : ''
      const friendly = filename
        ? `Source file "${filename}" could not be loaded from the server (it may have been deleted). Remove that clip from the workspace and try again.`
        : `Could not load source video for merge — please try again in a moment. (${msg})`
      setVideoColumnMessage(friendly)
      }
    } finally {
      pipeline.finish()
      mergeAbortRef.current = null
      setIsMerging(false)
      setMergeProgress(0)
      setMergeStage(null)
    }

  }

  function resetWorkspace({ keepPreview }: { keepPreview: boolean }) {
    // Library cards (Final Film outputs in mergedEntries + approvedIds) are
    // the user's permanent saved outputs — reset MUST NOT touch them
    // or their files in storage. Only the working composer/history workspace
    // is reset here.
    setTransitions({})
    setManualOrder(null)
    // Reset the "applied edits" workspace marker so Final Film starts fresh.
    // (We do NOT delete the trimmed files in storage — cards are preserved.)
    for (const e of Object.values(editedClips)) {
      try { URL.revokeObjectURL(e.url) } catch { /* noop */ }
    }
    setEditedClips({})
    setEditedJobIds(new Set())
    persistEditedJobIds(new Set())
    setPendingEndAppends({})
    setPendingStartPrepends({})
    if (pendingEndAppendsKey) {
      try { window.localStorage.setItem(pendingEndAppendsKey, JSON.stringify({})) } catch { /* ignore */ }
    }
    if (pendingStartPrependsKey) {
      try { window.localStorage.setItem(pendingStartPrependsKey, JSON.stringify({})) } catch { /* ignore */ }
    }
    // Tear down the soundtrack so the audio chip in the top tabs disappears.
    if (musicUrl) {
      try { URL.revokeObjectURL(musicUrl) } catch { /* ignore */ }
    }
    setMusicName(null)
    setMusicUrl(null)
    setMusicDuration(0)
    setMusicRange([0, 0])
    setMusicFadeInSec(0)
    setMusicFadeOutSec(0)
    setIsMusicDialogOpen(false)
    if (voiceoverUrl) {
      try { URL.revokeObjectURL(voiceoverUrl) } catch { /* ignore */ }
    }
    setVoiceoverUrl(null)
    setVoiceoverName(null)
    setVoiceoverVolume(1)
    setVoiceoverClipVolume(0.3)
    // Reset any in-flight merge progress UI.
    setIsMerging(false)
    setMergeProgress(0)
    setMergeStage(null)
    // Drop the transient Final Film preview so Start Over fully clears it.
    setLastMergedPreview(null)
    // Clear the currently displayed automatic batch while preserving its
    // consumed guard, so Start Over cannot resurrect an old batch.
    dispatchAutoFilmPreview({ type: 'clear-active' })
    // Reset only the live selection; saved drafts keep their product identity.
    setPromptText('')
    setSelectedCharacter(null)
    setSelectedProduct(null)
    setProductMenuOpen(false)
    setUploadedFiles([])
    setComposerError(null)
    setVideoColumnMessage(null)
    setUploadTarget('Start')
    setGenerationMode('image-to-video')
    setDurationSeconds(5)
    if (!keepPreview) {
      setPreviewVideoId(null)
      // Force the empty "Start forging a prompt" state instead of falling back to
      // the most recent visibleVideos entry.
      setPreviewDismissed(true)
    }
    // Hide all current generated jobs from the HISTORY panel so the workspace
    // looks fresh for the next project. We do NOT delete them on the server —
    // Library still reads from visibleVideos and keeps approved/Final Film cards.
    {
      const nextHidden = new Set(workspaceHiddenJobIds)
      for (const j of generatedVideos) nextHidden.add(j.id)
      setWorkspaceHiddenJobIds(nextHidden)
      persistWorkspaceHiddenJobIds(nextHidden)
    }
    // Same for image cards: keep them in their own project snapshots, but
    // remove them from the fresh workspace strip.
    {
      const nextHiddenImgs = new Set(workspaceHiddenImageIds)
      for (const i of userImages) nextHiddenImgs.add(i.id)
      setWorkspaceHiddenImageIds(nextHiddenImgs)
      persistWorkspaceHiddenImageIds(nextHiddenImgs)
    }
    // Clear the cover association for the current scope so it cannot leak
    // into the next project. The underlying image file is NOT deleted — only
    // the scope→cover mapping is dropped. The user can create a fresh cover
    // in the new project.
    // A finalized (read-only) project owns its cover: it moves back to the
    // draft on Reopen. Start Over only leaves that view, so it must not drop
    // the Final's mapping (its key can never be reused by the next project).
    {
      const scopeKey = selectedProjectId ?? activeDraftId ?? null
      if (scopeKey && !isReadOnlyProject) {
        setCoverImages((prev) => {
          if (!(scopeKey in prev)) return prev
          const { [scopeKey]: _drop, ...rest } = prev
          persistCoverImages(rest)
          return rest
        })
        setCoverDurations((prev) => {
          if (!(scopeKey in prev)) return prev
          const { [scopeKey]: _drop, ...rest } = prev
          persistCoverDurations(rest)
          return rest
        })
      }
    }
    setSelectedProjectId(null)
    // Releasing the project lock so the user can pick a different ratio.
    setLockedProjectRatio(null)
    persistLockedRatio(null)

    // Clear the Voiceover dialog's transient state (text, generated audio,
    // translation) so a new project opens with a clean TEXT field. Durable
    // Draft/Final Film voiceovers and Library files are untouched.
    setVoiceoverResetKey((k) => k + 1)

    // No server-side cleanup: Library files in `merged-videos` are kept.
  }

  async function handleStartOver() {
    // Authoritative loose-set = active manifest minus anything claimed by a
    // Library project snapshot (defensive guard). Cards in any project
    // snapshot stay alive for that project.
    const claimedJobIds = new Set<string>()
    for (const clips of Object.values(projectSourceJobs)) {
      for (const c of clips) claimedJobIds.add(c.id)
    }
    // Draft snapshots are also protected so the Draft project in Library
    // keeps its cards alive after Start Over.
    for (const clips of Object.values(draftSourceJobs)) {
      for (const c of clips) claimedJobIds.add(c.id)
    }
    const claimedImageIds = new Set<string>()
    for (const imgs of Object.values(projectSourceImages)) {
      for (const i of imgs) claimedImageIds.add(i.id)
    }
    for (const imgs of Object.values(draftSourceImages)) {
      for (const i of imgs) claimedImageIds.add(i.id)
    }
    const looseJobIds = Array.from(activeJobIds).filter((id) => !claimedJobIds.has(id))
    const looseImageIds = Array.from(activeImageIds).filter((id) => !claimedImageIds.has(id))

    resetWorkspace({ keepPreview: false })

    // Close the active draft id so the next workspace activity opens a new
    // draft (the previous one is preserved in Library as-is).
    setActiveDraftId(null)
    persistActiveDraftId(null)

    // Clear the active manifest immediately so a refresh during the network
    // round-trip doesn't bring orphans back via the hydrate-protect path.
    setActiveJobIds(new Set()); persistActiveJobIds(new Set())
    setActiveImageIds(new Set()); persistActiveImageIds(new Set())


    if (looseImageIds.length === 0) {
      // Loose jobs are kept on the server (Storage archive); resetWorkspace
      // already hid them from the workspace via workspaceHiddenJobIds.
      setGeneratedVideos((curr) => curr.filter((j) => !looseJobIds.includes(j.id)))
      return
    }

    // Source images are not films and are not listed in Storage, so they are
    // still removed. Loose video jobs are intentionally kept on the server.
    const results = await Promise.allSettled(
      looseImageIds.map((id) => generatorUiGateway.deleteUserImage(id)),
    )
    const failed = results.filter((r) => r.status === 'rejected').length
    if (failed > 0) {
      console.error(`Start Over: ${failed} item(s) failed to delete`)
      setVideoColumnMessage(`Could not permanently delete ${failed} item(s). They may reappear after refresh.`)
    }
    // Drop dropped ids from local state immediately.
    setGeneratedVideos((curr) => curr.filter((j) => !looseJobIds.includes(j.id)))
    setUserImages((curr) => curr.filter((i) => !looseImageIds.includes(i.id)))
  }

  // On a fresh login (not a refresh), AuthProvider sets `pending-fresh-start`.
  // Consume it once to reset the workspace so the dashboard opens blank.
  useEffect(() => {
    if (!userId) return
    let shouldReset = false
    try {
      const key = `pending-fresh-start:${userId}`
      if (window.localStorage.getItem(key) === '1') {
        window.localStorage.removeItem(key)
        shouldReset = true
      }
    } catch { /* ignore */ }
    if (shouldReset) {
      // Defer to next tick so dependent state/handlers are wired up.
      setTimeout(() => { handleStartOver() }, 0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])


  return (
    <main
      className="relative min-h-screen overflow-hidden bg-background text-foreground"
      style={{
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.018) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.018) 1px, transparent 1px)',
        backgroundSize: '64px 64px'
      }}
      onDragEnter={() => setIsDragging(true)}
      onDragOver={(event) => {
        event.preventDefault()
        setIsDragging(true)
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) {
          setIsDragging(false)
        }
      }}
      onDrop={(event) => {
        event.preventDefault()
        setIsDragging(false)
        addUploadedFiles(event.dataTransfer.files, 'Start')
      }}
    >
      <h1 className="sr-only">AI Video Ad Generator — Prompt Forge Dashboard</h1>
      {showWelcome && <WelcomeVideoOverlay onClose={dismissWelcome} />}
      {(() => {
        if (!trimmingJobId) return null
        const job =
          generatedVideos.find((v) => v.id === trimmingJobId) ??
          mergedEntries.find((v) => v.id === trimmingJobId) ??
          Object.values(projectSourceJobs).flat().find((v) => v.id === trimmingJobId) ??
          Object.values(draftSourceJobs).flat().find((v) => v.id === trimmingJobId) ??
          librarySavedJobs[trimmingJobId]
        if (!job?.video?.storage_path) return null
        if (!trimSrc) return null
        return (
          <ClipTrimmerDialog
            open
            onOpenChange={(o) => { if (!o) { setTrimmingJobId(null); setTrimSrc(null) } }}
            videoUrl={trimSrc}
            title={job?.input_prompt ?? undefined}
            onApply={applyTrimToCard(trimmingJobId)}
          />
        )
      })()}
      {(() => {
        if (!v2vJobId) return null
        const job =
          generatedVideos.find((v) => v.id === v2vJobId) ??
          mergedEntries.find((v) => v.id === v2vJobId) ??
          Object.values(projectSourceJobs).flat().find((v) => v.id === v2vJobId) ??
          Object.values(draftSourceJobs).flat().find((v) => v.id === v2vJobId) ??
          librarySavedJobs[v2vJobId]
        if (!job?.video?.storage_path) return null
        if (!v2vSrc) return null
        const sourceRatio = getRatioFor(job)
        return (
          <VideoToVideoDialog
            open
            onOpenChange={(o) => { if (!o) { setV2vJobId(null); setV2vSrc(null) } }}
            videoUrl={v2vSrc}
            userId={userId}
            sourceAspectRatio={sourceRatio}
            title={job?.input_prompt ?? undefined}
            draftGroupId={job.draft_group_id ?? draftGroupUuid(jobDraftMap[job.id]) ?? ensureActiveDraftGroupId()}
            onJobCreated={(seeded, ratio) => {
              setGeneratedVideos((curr) => mergeJob(curr, seeded))
              rememberClipRatio(seeded.id, ratio)
              markDerivedClip(job.id, seeded.id)
            }}
          />
        )
      })()}
      <div
        className={`pointer-events-none absolute inset-0 border transition duration-200 ${
          isDragging ? 'border-accent-warm/40 bg-amber-300/[0.045]' : 'border-transparent'
        }`}
      />

      <input
        ref={fileInputRef}
        className="sr-only"
        type="file"
        multiple
        accept="image/*"
        onChange={handleFileInputChange}
      />

      <div className={`fixed left-4 top-4 flex flex-col items-center gap-2.5 sm:left-5 sm:top-5 ${isApprovedPanelOpen ? 'z-30' : 'z-50'}`}>
        <TooltipProvider delayDuration={150}>
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <button
                    className="grid h-10 w-10 place-items-center rounded-full border border-transparent transition-all duration-200 hover:scale-110 hover:border-border hover:bg-accent/45 active:scale-95"
                    type="button"
                    aria-label="Open account menu"
                  >
                    <Avatar className="h-10 w-10 ring-1 ring-border">
                      {profile?.avatar_url ? (
                        <AvatarImage src={profile.avatar_url} alt="Profile avatar" />
                      ) : null}
                      <AvatarFallback className="bg-accent text-sm font-semibold text-foreground/90">
                        {initialsForName(profile?.first_name ?? '', profile?.last_name ?? '', profile?.email ?? session?.user.email ?? '')}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">
                Account
              </TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="start" side="right" sideOffset={8} className="w-64">
              <DropdownMenuItem onSelect={() => setIsAccountCenterOpen(true)} className="flex items-center gap-2 text-xs font-normal text-muted-foreground focus:text-foreground/90">
                <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="truncate">{profile?.email ?? session?.user.email ?? 'Account'}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => { void signOut() }} className="text-danger focus:text-danger">
                <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Library"
                title="Library"
                onClick={() => setIsApprovedPanelOpen((open) => !open)}
                className={`relative grid h-10 w-10 place-items-center rounded-full border shadow-sm transition-all duration-200 hover:scale-110 active:scale-95 ${
                  isApprovedPanelOpen
                    ? 'border-red-500/50 bg-red-500/15 text-danger'
                    : 'border-red-500/30 bg-red-500/[0.08] text-danger hover:border-red-500/45 hover:bg-red-500/15'
                }`}
              >
                <Library className="h-5 w-5" aria-hidden="true" />
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full border border-border bg-surface-2 px-1 text-[10px] font-semibold leading-none text-foreground/90 tabular-nums">
                  {libraryItems.length}
                </span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="text-xs">
              Library
            </TooltipContent>
          </Tooltip>

          {(() => {
            const isAlert = upcomingOccasion !== null
            const occasionLabel = upcomingOccasion
              ? upcomingOccasion.daysAway === 0
                ? `${upcomingOccasion.title} today`
                : upcomingOccasion.daysAway === 1
                  ? `${upcomingOccasion.title} tomorrow`
                  : `${upcomingOccasion.title} in ${upcomingOccasion.daysAway} days`
              : 'No occasion'
            return (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => { setIsCalendarOpen(true) }}
                    aria-label={isAlert ? `${occasionLabel} — open calendar` : 'Open calendar'}
                    className={`relative grid h-10 w-10 place-items-center rounded-full border shadow-sm transition-all duration-200 hover:scale-110 active:scale-95 ${
                      isAlert
                        ? 'border-red-500/40 bg-red-500/10 hover:bg-red-500/15'
                        : 'border-emerald-500/30 bg-emerald-500/[0.08] hover:bg-emerald-500/15'
                    }`}
                  >
                    <CalendarDays
                      className={`h-[18px] w-[18px] ${isAlert ? 'text-danger' : 'text-action-emerald'}`}
                      aria-hidden="true"
                    />
                    {isAlert && (
                      <span className="absolute -right-1 -top-1 inline-flex h-2.5 w-2.5 animate-ping rounded-full bg-red-500/70" aria-hidden="true" />
                    )}
                    <span
                      className={`absolute -right-1 -top-1 inline-block h-2.5 w-2.5 rounded-full ring-2 ring-ring ${
                        isAlert ? 'bg-red-500' : 'bg-emerald-500'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" className="text-xs">
                  {occasionLabel}
                </TooltipContent>
              </Tooltip>
            )
          })()}

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Open storage archive"
                onClick={() => { setIsArchiveOpen(true); void loadArchive() }}
                className="grid h-10 w-10 place-items-center rounded-full border border-sky-500/30 bg-sky-500/[0.08] text-sky-400 shadow-sm transition-all duration-200 hover:scale-110 hover:border-sky-500/45 hover:bg-sky-500/15 active:scale-95"
              >
                <Database className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="text-xs">
              Storage
            </TooltipContent>
          </Tooltip>

          {/*
            No Radix Tooltip on this one, deliberately. `TooltipTrigger asChild`
            clones its child with the trigger's props and a ref, and
            ThemeSwitcher is a plain function component that accepts only
            `triggerClassName` — it neither forwards a ref nor spreads the rest
            onto its button. The tooltip would silently never open, and React
            would warn about the dropped ref.

            Its inner button is also already a `PopoverTrigger asChild`, so
            making this work means composing two asChild consumers onto one
            element — more machinery than a hover label is worth here. The
            button carries `title="Theme"` and `aria-label="Change theme"`, so
            it still has a hover label and an accessible name.
          */}
          <ThemeSwitcher triggerClassName="h-10 w-10 rounded-full border border-violet-500/30 bg-violet-500/[0.08] text-violet-400 shadow-sm transition-all duration-200 hover:scale-110 hover:border-violet-500/45 hover:bg-violet-500/15 active:scale-95" />

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="About your business (required)"
                onClick={() => { setIsBusinessOpen(true) }}
                className={`relative grid h-10 w-10 place-items-center rounded-full border shadow-sm transition-all duration-200 hover:scale-110 active:scale-95 ${
                  hasBusinessInfo === false
                    ? 'border-amber-400/40 bg-amber-400/10 hover:bg-amber-400/15'
                    : 'border-amber-400/20 bg-amber-400/[0.06] hover:border-amber-400/35 hover:bg-amber-400/10'
                }`}
              >
                <Building2
                  className="h-[18px] w-[18px] text-accent-warm"
                  aria-hidden="true"
                />
                {hasBusinessInfo === false && (
                  <span className="absolute -right-1 -top-1 inline-block h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-ring" aria-hidden="true" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="text-xs">
              {hasBusinessInfo === false ? 'About your business (required)' : 'Your business'}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <BusinessProfileDialog
        open={isBusinessOpen}
        onOpenChange={setIsBusinessOpen}
        userId={userId}
        onSaved={(filled) => setHasBusinessInfo(filled)}
      />

      <AccountCenterDialog
        open={isAccountCenterOpen}
        onOpenChange={setIsAccountCenterOpen}
      />






      <Dialog
        open={isArchiveOpen}
        onOpenChange={(next) => {
          setIsArchiveOpen(next)
          if (next) void loadArchive()
          else setPlayerFilm(null)
        }}
      >
        <DialogContent
          className="z-50 flex h-[min(90vh,52rem)] w-[min(72rem,95vw)] max-w-none flex-col gap-0 border-border bg-card p-0 text-foreground shadow-[0_22px_70px_rgba(0,0,0,0.4)] backdrop-blur-xl"
        >
          <DialogHeader className="border-b border-border px-6 py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2">
                <Database className="h-5 w-5 text-accent-cool" aria-hidden="true" />
                <DialogTitle className="text-sm font-medium uppercase tracking-[0.18em] text-foreground/80">
                  Storage
                </DialogTitle>
                <span className="grid h-6 min-w-6 place-items-center rounded-full border border-border px-2 text-xs font-semibold text-foreground/80">
                  {archiveTab === 'films'
                    ? draftItems.length + finalizedItems.length
                    : archiveTab === 'images'
                      ? archiveImages.length
                      : archiveTab === 'products'
                        ? archiveProductGroups.length + (draftFolderVisible ? 1 : 0)
                        : archiveAudio.length}
                </span>
              </div>
            </div>

            <DialogDescription className="mt-1 text-left text-xs text-muted-foreground">
              {archiveTab === 'films'
                ? "All films — everything you've created"
                : archiveTab === 'images'
                  ? "All images — everything you've created"
                  : archiveTab === 'products'
                    ? "Product photos — upload and store your product images"
                    : "All audio — uploaded music and generated voiceovers"}
            </DialogDescription>

            <div className="mt-3 inline-flex items-center gap-1 rounded-lg border border-border bg-accent/30 p-1">
              <button
                type="button"
                onClick={() => setArchiveTab('films')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  archiveTab === 'films'
                    ? 'bg-accent/80 text-foreground'
                    : 'text-muted-foreground hover:text-foreground/90'
                }`}
              >
                <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
                Films
                <span className="ml-1 rounded-full bg-surface-2 px-1.5 text-[10px] tabular-nums">{draftItems.length + finalizedItems.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setArchiveTab('images')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  archiveTab === 'images'
                    ? 'bg-accent/80 text-foreground'
                    : 'text-muted-foreground hover:text-foreground/90'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Images
                <span className="ml-1 rounded-full bg-surface-2 px-1.5 text-[10px] tabular-nums">{archiveImages.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setArchiveTab('audio')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  archiveTab === 'audio'
                    ? 'bg-accent/80 text-foreground'
                    : 'text-muted-foreground hover:text-foreground/90'
                }`}
              >
                <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
                Audio
                <span className="ml-1 rounded-full bg-surface-2 px-1.5 text-[10px] tabular-nums">{archiveAudio.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setArchiveTab('products')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  archiveTab === 'products'
                    ? 'bg-accent/80 text-foreground'
                    : 'text-muted-foreground hover:text-foreground/90'
                }`}
              >
                <Package className="h-3.5 w-3.5" aria-hidden="true" />
                Product Photos
                <span className="ml-1 rounded-full bg-surface-2 px-1.5 text-[10px] tabular-nums">{archiveProductGroups.length + (draftFolderVisible ? 1 : 0)}</span>
              </button>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {(() => {
              const currentIds =
                archiveTab === 'films'
                  ? (filmsCategory === 'final' ? finalizedItems.map((j) => j.id) : draftItems.map((j) => j.id))
                  : archiveTab === 'images'
                    ? archiveImages.map((i) => i.id)
                    : archiveTab === 'products'
                      ? (activeProductGroup?.photos ?? []).map((i) => i.id)
                      : archiveAudio.map((a) => a.id)
              if (currentIds.length === 0) return null
              const selectedCount = currentIds.filter((id) => selectedArchiveIds.has(id)).length
              const allSelected = selectedCount === currentIds.length && currentIds.length > 0
              return (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedArchiveIds(allSelected ? new Set() : new Set(currentIds))
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-accent/30 px-3 py-1.5 text-xs font-medium text-foreground/90 transition hover:bg-accent/70"
                  >
                    <Checkbox checked={allSelected} className="pointer-events-none h-4 w-4" />
                    {allSelected ? 'Deselect all' : 'Select all'}
                  </button>
                  <div className="flex items-center gap-3">
                    {selectedCount > 0 ? (
                      <span className="text-xs text-muted-foreground">{selectedCount} selected</span>
                    ) : null}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button
                          type="button"
                          disabled={selectedCount === 0 || isBulkDeleting}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-action-rose/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-action-rose transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {isBulkDeleting ? (
                            <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Delete selected
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete {selectedCount} selected item{selectedCount === 1 ? '' : 's'}?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently remove the selected items and their files. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => { void handleBulkDeleteArchive() }}
                            className="bg-rose-600 text-white hover:bg-rose-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              )
            })()}
            {archiveTab === 'products' ? (() => {
              if (!activeProductFolder) {
                return (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-semibold text-foreground/90">Product folders</h2>
                        <p className="mt-1 text-xs text-muted-foreground">Each folder is one product. Open a folder to add and manage its angle photos.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setIsCreatingProductFolder(true); setProductUploadError(null) }}
                        disabled={!userId}
                        className="inline-flex items-center gap-2 rounded-lg border border-accent-cool/30 bg-accent-cool/10 px-3 py-2 text-xs font-semibold text-accent-cool transition hover:bg-accent-cool/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <FolderPlus className="h-4 w-4" aria-hidden="true" />
                        New Folder
                      </button>
                    </div>

                    {isCreatingProductFolder ? (
                      <div className="rounded-2xl border border-dashed border-accent-cool/30 bg-accent-cool/5 p-4">
                        <label htmlFor="new-product-folder-name" className="text-xs font-semibold text-foreground/90">Product folder name</label>
                        <p className="mt-1 text-xs text-muted-foreground">Use the product's real name. You will add all of its angles after creating the folder.</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <input
                            id="new-product-folder-name"
                            type="text"
                            value={productFolderName}
                            onChange={(event) => setProductFolderName(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') createProductFolder()
                              if (event.key === 'Escape') { setIsCreatingProductFolder(false); setProductFolderName('') }
                            }}
                            maxLength={100}
                            autoFocus
                            placeholder="e.g. Rebar Stirrup"
                            className="min-w-56 flex-1 rounded-lg border border-border bg-accent/40 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none transition focus:border-accent-cool/40"
                          />
                          <button
                            type="button"
                            onClick={createProductFolder}
                            className="rounded-lg bg-accent-cool px-3 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                          >
                            Create Folder
                          </button>
                          <button
                            type="button"
                            onClick={() => { setIsCreatingProductFolder(false); setProductFolderName(''); setProductUploadError(null) }}
                            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-accent/60 hover:text-foreground"
                          >
                            Cancel
                          </button>
                        </div>
                        {productUploadError ? <p className="mt-2 text-xs text-action-rose">{productUploadError}</p> : null}
                      </div>
                    ) : null}

                    {archiveLoading && archiveProductImages.length === 0 ? (
                      <div className="grid min-h-[10rem] place-items-center text-muted-foreground">
                        <LoaderCircle className="h-6 w-6 animate-spin" aria-hidden="true" />
                      </div>
                    ) : archiveProductGroups.length === 0 && !draftFolderVisible ? (
                      <div className="grid min-h-[10rem] place-items-center rounded-2xl border border-dashed border-border px-5 text-center">
                        <div>
                          <FolderPlus className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
                          <p className="mt-3 text-sm font-medium text-foreground/80">No product folders yet</p>
                          <p className="mt-2 text-xs leading-5 text-muted-foreground">Create a folder first, then upload the product's different angles.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                        {draftFolderVisible && draftProductFolder ? (
                          <button
                            type="button"
                            onClick={() => setActiveProductFolder(draftProductFolder)}
                            className="rounded-2xl border border-dashed border-accent-cool/40 bg-accent-cool/5 p-4 text-left transition hover:bg-accent-cool/10"
                          >
                            <FolderOpen className="h-7 w-7 text-accent-cool" aria-hidden="true" />
                            <p className="mt-4 truncate text-sm font-semibold text-foreground/90">{draftProductFolder.name}</p>
                            <p className="mt-1 text-xs text-muted-foreground">Empty folder · add photos</p>
                          </button>
                        ) : null}
                        {archiveProductGroups.map((group) => (
                          <button
                            type="button"
                            key={group.id}
                            onClick={() => openProductFolder(group)}
                            className="overflow-hidden rounded-2xl border border-border bg-accent/20 text-left transition hover:border-accent-cool/40 hover:bg-accent/35"
                          >
                            <div className="grid aspect-[4/3] grid-cols-2 gap-0.5 bg-surface-2/60">
                              {group.photos.slice(0, 4).map((photo) => (
                                <img key={photo.id} src={photo.storage_path} alt="" loading="lazy" className="h-full min-h-0 w-full object-cover" />
                              ))}
                            </div>
                            <div className="p-3">
                              <div className="flex items-center gap-2">
                                <FolderOpen className="h-4 w-4 shrink-0 text-accent-cool" aria-hidden="true" />
                                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground/90">{group.name}</span>
                              </div>
                              <p className="mt-1 text-xs text-muted-foreground">{group.photos.length} angle{group.photos.length === 1 ? '' : 's'}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              }

              return (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-border bg-accent/20 px-4 py-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => { setActiveProductFolder(null); setSelectedArchiveIds(new Set()) }}
                        className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-accent-cool hover:underline"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        All product folders
                      </button>
                      <p className="text-sm font-semibold text-foreground/90">{activeProductFolder.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">Upload multiple views of this same product. JPG, PNG or WEBP — up to 10 MB. All angles stay one product in Make Full Film.</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">Or bulk-import captions: upload <span className="text-foreground/80">.txt</span> files named like the photos (e.g. <span className="text-foreground/80">circular_tie_001.txt</span> → <span className="text-foreground/80">circular_tie_001</span>) to attach each text to its matching image.</p>
                      {productUploadError ? (
                        <p className="mt-1 text-xs text-action-rose">{productUploadError}</p>
                      ) : null}
                      {captionImportStatus ? (
                        <p className="mt-1 text-xs text-accent-cool">{captionImportStatus}</p>
                      ) : null}
                    </div>
                    <input
                      ref={productPhotoInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => { void handleProductPhotoSelected(e) }}
                    />
                    <input
                      ref={captionFilesInputRef}
                      type="file"
                      accept=".txt,.md,.csv,text/plain"
                      multiple
                      className="hidden"
                      onChange={(e) => { void handleCaptionFilesSelected(e) }}
                    />
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePickProductPhoto}
                        disabled={isUploadingProductPhoto || !userId}
                        className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-accent-cool/30 bg-accent-cool/10 px-3 py-2 text-xs font-semibold text-accent-cool transition hover:bg-accent-cool/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isUploadingProductPhoto ? (
                          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Package className="h-4 w-4" aria-hidden="true" />
                        )}
                        {isUploadingProductPhoto ? 'Uploading…' : 'Add product photos'}
                      </button>
                      <button
                        type="button"
                        onClick={handlePickCaptionFiles}
                        disabled={isImportingCaptions || !userId || !activeProductGroup || activeProductGroup.photos.length === 0}
                        title={!activeProductGroup ? 'Upload product photos first, then import captions' : 'Import .txt captions matched by file name'}
                        className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-accent/40 px-3 py-2 text-xs font-semibold text-foreground/90 transition hover:bg-accent/80 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isImportingCaptions ? (
                          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        )}
                        {isImportingCaptions ? 'Importing…' : 'Import captions (.txt)'}
                      </button>
                    </div>
                  </div>

                  {archiveLoading && !activeProductGroup && !draftProductFolder ? (
                    <div className="grid min-h-[10rem] place-items-center text-muted-foreground">
                      <LoaderCircle className="h-6 w-6 animate-spin" aria-hidden="true" />
                    </div>
                  ) : !activeProductGroup ? (
                    <div className="grid min-h-[10rem] place-items-center rounded-2xl border border-dashed border-border px-5 text-center">
                      <div>
                        <ImagePlus className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
                        <p className="mt-3 text-sm font-medium text-foreground/80">This product folder is empty</p>
                        <p className="mt-2 text-xs leading-5 text-muted-foreground">
                          Add two or more angle photos so the AI can keep this product consistent across scenes.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {[activeProductGroup].map((group) => (
                        <section key={group.id} className="rounded-2xl border border-border bg-accent/20 p-4">
                          <div className="mb-3 flex items-center gap-2">
                            <FolderOpen className="h-4 w-4 text-accent-cool" aria-hidden="true" />
                            <h3 className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground/90">{group.name}</h3>
                            <span className="rounded-full border border-border bg-surface-2 px-2 py-0.5 text-[10px] text-muted-foreground">
                              {group.photos.length} angle{group.photos.length === 1 ? '' : 's'}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                      {group.photos.map((img) => (
                        <article
                          key={img.id}
                          className={`flex flex-col gap-3 rounded-2xl border bg-accent/35 p-3 ${selectedArchiveIds.has(img.id) ? 'border-sky-400/60 ring-1 ring-sky-400/40' : 'border-border'}`}
                        >
                          <button
                            type="button"
                            onClick={() => setPreviewImageUrl(img.storage_path)}
                            aria-label="View image"
                            title="Click to view"
                            className="group relative aspect-square w-full shrink-0 cursor-pointer overflow-hidden rounded-xl border border-border bg-surface-2 transition hover:border-border"
                          >
                            <img
                              src={img.storage_path}
                              alt="Product"
                              loading="lazy"
                              className="h-full w-full object-cover transition group-hover:scale-[1.03]"
                            />
                            <span
                              role="presentation"
                              onClick={(e) => { e.stopPropagation(); toggleArchiveSelection(img.id) }}
                              className="absolute left-2 top-2 grid place-items-center rounded-md bg-surface-2/80 p-1 backdrop-blur-sm"
                            >
                              <Checkbox
                                checked={selectedArchiveIds.has(img.id)}
                                aria-label="Select image"
                                className="pointer-events-none h-4 w-4"
                              />
                            </span>
                          </button>
                          {renamingProductId === img.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={renameProductValue}
                                onChange={(e) => setRenameProductValue(e.target.value)}
                                maxLength={100}
                                autoFocus
                                placeholder="Product name"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') { void renameProductPhoto(img.id) }
                                  if (e.key === 'Escape') cancelRenameProduct()
                                }}
                                className="min-w-0 flex-1 rounded-md border border-border bg-accent/50 px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-accent-cool/40"
                              />
                              <button
                                type="button"
                                onClick={() => { void renameProductPhoto(img.id) }}
                                aria-label="Save name"
                                title="Save"
                                className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-action-emerald/40 hover:bg-action-emerald/10 hover:text-action-emerald"
                              >
                                <Check className="h-3 w-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={cancelRenameProduct}
                                aria-label="Cancel"
                                title="Cancel"
                                className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-action-rose/40 hover:bg-action-rose/10 hover:text-action-rose"
                              >
                                <X className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startRenameProduct(img)}
                              title="Rename product"
                              className="group flex items-center gap-1.5 text-left"
                            >
                              <span className={`truncate text-xs font-medium ${img.title ? 'text-foreground/90' : 'italic text-muted-foreground'}`}>
                                {img.title || 'Untitled'}
                              </span>
                              <Pencil className="h-3 w-3 shrink-0 text-muted-foreground opacity-0 transition group-hover:opacity-100" aria-hidden="true" />
                            </button>
                          )}
                          <textarea
                            value={productDescDraft[img.id] ?? img.description ?? ''}
                            onChange={(e) =>
                              setProductDescDraft((prev) => ({ ...prev, [img.id]: e.target.value }))
                            }
                            onBlur={() => { void saveProductDescription(img.id) }}
                            maxLength={2000}
                            rows={2}
                            placeholder="Describe for AI — what is this product? (helps the AI build the video correctly)"
                            className="w-full resize-y rounded-md border border-border bg-accent/40 px-2 py-1 text-[11px] leading-snug text-foreground/90 placeholder:text-muted-foreground outline-none focus:border-accent-cool/40"
                          />
                          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">

                            <span className="tabular-nums">{formatCreatedAt(img.created_at)}</span>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleUseImageAsStart(img.storage_path)}
                                aria-label="Use as Start frame"
                                title="Use as Start frame"
                                className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-accent-cool/40 hover:bg-accent-cool/10 hover:text-accent-cool"
                              >
                                <ImagePlus className="h-3 w-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={downloadingId === img.id}
                                onClick={() => { void downloadImageFile(img.id, img.storage_path) }}
                                aria-label="Download image"
                                title="Download image"
                                className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-action-emerald/40 hover:bg-action-emerald/10 hover:text-action-emerald disabled:opacity-60"
                              >
                                {downloadingId === img.id ? (
                                  <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
                                ) : (
                                  <Download className="h-3 w-3" aria-hidden="true" />
                                )}
                              </button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <button
                                    type="button"
                                    aria-label="Delete image permanently"
                                    title="Delete permanently"
                                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-action-rose/40 hover:bg-action-rose/10 hover:text-action-rose"
                                  >
                                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete this image permanently?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently remove the image. This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => { void handleDeleteUserImage(img.id) }}
                                      className="bg-rose-600 text-white hover:bg-rose-700"
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        </article>
                      ))}
                          </div>
                        </section>
                      ))}
                    </div>
                  )}
                </div>
              )
            })() : archiveTab === 'audio' ? (() => {
              if (archiveLoading && archiveAudio.length === 0) {
                return (
                  <div className="grid min-h-[10rem] place-items-center text-muted-foreground">
                    <LoaderCircle className="h-6 w-6 animate-spin" aria-hidden="true" />
                  </div>
                )
              }
              if (archiveAudio.length === 0) {
                return (
                  <div className="grid min-h-[10rem] place-items-center rounded-2xl border border-dashed border-border px-5 text-center">
                    <div>
                      <Music2 className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
                      <p className="mt-3 text-sm font-medium text-foreground/80">No audio yet</p>
                      <p className="mt-2 text-xs leading-5 text-muted-foreground">
                        Music you upload and voiceovers you generate are saved here for download.
                      </p>
                    </div>
                  </div>
                )
              }
              return (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {archiveAudio.map((a) => (
                    <article
                      key={a.id}
                      className={`flex flex-col gap-3 rounded-2xl border bg-accent/35 p-4 ${selectedArchiveIds.has(a.id) ? 'border-sky-400/60 ring-1 ring-sky-400/40' : 'border-border'}`}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={selectedArchiveIds.has(a.id)}
                          onCheckedChange={() => toggleArchiveSelection(a.id)}
                          aria-label="Select audio"
                          className="mt-0.5 h-4 w-4 shrink-0"
                        />
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-accent/40 text-action-emerald">
                          {a.kind === 'voiceover'
                            ? <Mic className="h-4 w-4" aria-hidden="true" />
                            : <Music2 className="h-4 w-4" aria-hidden="true" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground/90" title={a.name ?? undefined}>
                            {a.name || (a.kind === 'voiceover' ? 'Voiceover' : 'Music')}
                          </p>
                          <span className="mt-0.5 inline-flex items-center rounded-full border border-border bg-surface-2 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                            {a.kind === 'voiceover' ? 'Voiceover' : 'Music'}
                          </span>
                        </div>
                      </div>
                      {a.url ? (
                        <audio controls preload="none" src={a.url} className="w-full" />
                      ) : (
                        <p className="text-[11px] text-muted-foreground">Preview unavailable</p>
                      )}
                      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="tabular-nums">{formatCreatedAt(a.created_at)}</span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            disabled={downloadingId === a.id || !a.url}
                            onClick={() => { void downloadAudioFile(a.id, a.url, a.name) }}
                            aria-label="Download audio"
                            title="Download audio"
                            className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-action-emerald/40 hover:bg-action-emerald/10 hover:text-action-emerald disabled:opacity-60"
                          >
                            {downloadingId === a.id ? (
                              <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
                            ) : (
                              <Download className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <button
                                type="button"
                                aria-label="Delete audio permanently"
                                title="Delete permanently"
                                className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-action-rose/40 hover:bg-action-rose/10 hover:text-action-rose"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete this audio permanently?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently remove the audio file. This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => { void handleDeleteUserAudio(a) }}
                                  className="bg-rose-600 text-white hover:bg-rose-700"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )
            })() : archiveTab === 'images' ? (() => {
              if (archiveLoading && archiveImages.length === 0) {
                return (
                  <div className="grid min-h-[10rem] place-items-center text-muted-foreground">
                    <LoaderCircle className="h-6 w-6 animate-spin" aria-hidden="true" />
                  </div>
                )
              }
              if (archiveImages.length === 0) {
                return (
                  <div className="grid min-h-[10rem] place-items-center rounded-2xl border border-dashed border-border px-5 text-center">
                    <div>
                      <ImageIcon className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
                      <p className="mt-3 text-sm font-medium text-foreground/80">No images yet</p>
                      <p className="mt-2 text-xs leading-5 text-muted-foreground">
                        Every image you generate or upload will be archived here with its date.
                      </p>
                    </div>
                  </div>
                )
              }
              return (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {archiveImages.map((img) => (
                    <article
                      key={img.id}
                      className={`flex flex-col gap-3 rounded-2xl border bg-accent/35 p-3 ${selectedArchiveIds.has(img.id) ? 'border-sky-400/60 ring-1 ring-sky-400/40' : 'border-border'}`}
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewImageUrl(img.storage_path)}
                        aria-label="View image"
                        title="Click to view"
                        className="group relative aspect-square w-full shrink-0 cursor-pointer overflow-hidden rounded-xl border border-border bg-surface-2 transition hover:border-border"
                      >
                        <img
                          src={img.storage_path}
                          alt="Generated"
                          loading="lazy"
                          className="h-full w-full object-cover transition group-hover:scale-[1.03]"
                        />
                        <span
                          role="presentation"
                          onClick={(e) => { e.stopPropagation(); toggleArchiveSelection(img.id) }}
                          className="absolute left-2 top-2 grid place-items-center rounded-md bg-surface-2/80 p-1 backdrop-blur-sm"
                        >
                          <Checkbox
                            checked={selectedArchiveIds.has(img.id)}
                            aria-label="Select image"
                            className="pointer-events-none h-4 w-4"
                          />
                        </span>
                      </button>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="tabular-nums">{formatCreatedAt(img.created_at)}</span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleUseImageAsStart(img.storage_path)}
                            aria-label="Use as Start frame"
                            title="Use as Start frame"
                            className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-accent-cool/40 hover:bg-accent-cool/10 hover:text-accent-cool"
                          >
                            <ImagePlus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={downloadingId === img.id}
                            onClick={() => { void downloadImageFile(img.id, img.storage_path) }}
                            aria-label="Download image"
                            title="Download image"
                            className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-action-emerald/40 hover:bg-action-emerald/10 hover:text-action-emerald disabled:opacity-60"
                          >
                            {downloadingId === img.id ? (
                              <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
                            ) : (
                              <Download className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <button
                                type="button"
                                aria-label="Delete image permanently"
                                title="Delete permanently"
                                className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-action-rose/40 hover:bg-action-rose/10 hover:text-action-rose"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete this image permanently?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently remove the image. This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => { void handleDeleteUserImage(img.id) }}
                                  className="bg-rose-600 text-white hover:bg-rose-700"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )
            })() : (() => {
              const videoByJob = new Map<string, VideoSummary>()
              for (const v of archiveVideos) {
                if (!videoByJob.has(v.job_id)) videoByJob.set(v.job_id, v)
              }
              // One count source (Audit #14): Storage and the Library read
              // the same finalizedItems / draftItems, so their counts agree.
              const draftCount = draftItems.length
              const finalCount = finalizedItems.length
              const entries: (JobSummary | JobDetail)[] = (
                filmsCategory === 'final' ? [...finalizedItems] : [...draftItems]
              ).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
              const subTab = (cat: 'final' | 'drafts', label: string, count: number) => (
                <button
                  type="button"
                  onClick={() => setFilmsCategory(cat)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    filmsCategory === cat
                      ? 'bg-accent/80 text-foreground'
                      : 'text-muted-foreground hover:text-foreground/90'
                  }`}
                >
                  {label}
                  <span className="ml-1 rounded-full bg-surface-2 px-1.5 text-[10px] tabular-nums">{count}</span>
                </button>
              )
              return (
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-accent/30 p-1">
                    {subTab('final', 'Final Videos', finalCount)}
                    {subTab('drafts', 'Drafts', draftCount)}
                  </div>
                  {(() => {

              if (archiveLoading && entries.length === 0) {
                return (
                  <div className="grid min-h-[10rem] place-items-center text-muted-foreground">
                    <LoaderCircle className="h-6 w-6 animate-spin" aria-hidden="true" />
                  </div>
                )
              }

              if (entries.length === 0) {
                return (
                  <div className="grid min-h-[10rem] place-items-center rounded-2xl border border-dashed border-border px-5 text-center">
                    <div>
                      <Database className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
                      <p className="mt-3 text-sm font-medium text-foreground/80">
                        {filmsCategory === 'final' ? 'No final videos yet' : 'No drafts yet'}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-muted-foreground">
                        {filmsCategory === 'final'
                          ? 'Finalized films you merge will appear here.'
                          : 'Draft projects from your Library appear here — the same drafts, with the same count.'}
                      </p>
                    </div>
                  </div>
                )
              }

              const statusBadge = (status: string) => {
                if (status === 'completed') {
                  return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-action-emerald/30 bg-action-emerald/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-action-emerald">
                      Ready
                    </span>
                  )
                }
                if (status === 'failed' || status === 'cancelled') {
                  return (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-action-rose/30 bg-action-rose/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-action-rose">
                      Failed
                    </span>
                  )
                }
                return (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-warm/30 bg-accent-warm/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-warm">
                    <LoaderCircle className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
                    Rendering
                  </span>
                )
              }

              return (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {entries.map((job) => {
                    const draftPreview = filmsCategory === 'final'
                      ? null
                      : resolveDraftLibraryPreview(
                          job.id,
                          draftSourceJobs[job.id] ?? [],
                          draftSourceImages[job.id] ?? [],
                          job as JobDetail,
                        )
                    const video = filmsCategory === 'final'
                      ? ((job as JobDetail).video ?? undefined)
                      : ((draftPreview?.kind === 'video' ? draftPreview.video : undefined) ?? videoByJob.get(job.id))
                    return (
                      <article
                        key={job.id}
                        className={`flex flex-col gap-3 rounded-2xl border bg-accent/35 p-3 ${selectedArchiveIds.has(job.id) ? 'border-sky-400/60 ring-1 ring-sky-400/40' : 'border-border'}`}
                      >
                        <div
                          className={`group relative aspect-video w-full shrink-0 overflow-hidden rounded-xl border border-border bg-surface-2 ${video?.storage_path ? 'cursor-pointer' : ''}`}
                          role={video?.storage_path ? 'button' : undefined}
                          tabIndex={video?.storage_path ? 0 : undefined}
                          onClick={() => {
                            if (video?.storage_path) {
                              setPlayerFilm({
                                jobId: job.id,
                                storagePath: video.storage_path,
                                poster: video.thumbnail_url ?? null,
                                title: job.input_prompt,
                              })
                            }
                          }}
                          onKeyDown={(event) => {
                            if (video?.storage_path && (event.key === 'Enter' || event.key === ' ')) {
                              event.preventDefault()
                              setPlayerFilm({
                                jobId: job.id,
                                storagePath: video.storage_path,
                                poster: video.thumbnail_url ?? null,
                                title: job.input_prompt,
                              })
                            }
                          }}
                        >
                          {video?.storage_path ? (
                            <>
                              <PlayableVideo
                                thumbnail
                                className="h-full w-full bg-black object-cover"
                                src={getCardVideoSrc(job.id, video.storage_path)}
                                poster={video.thumbnail_url ?? undefined}
                                muted
                                playsInline
                                preload="metadata"
                                onLoadedMetadata={(event) => {
                                  const el = event.currentTarget
                                  try {
                                    if (el.currentTime === 0) {
                                      const dur = Number.isFinite(el.duration) ? el.duration : 0
                                      el.currentTime = dur > 0 ? Math.min(4, Math.max(0, dur - 0.05)) : 0.05
                                    }
                                  } catch { /* ignore */ }
                                }}
                              />
                              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                                <span className="grid h-10 w-10 place-items-center rounded-full bg-surface-2/80 text-foreground backdrop-blur-sm transition group-hover:bg-surface-2">
                                  <Play className="h-5 w-5" aria-hidden="true" />
                                </span>
                              </div>
                            </>
                          ) : (
                            <div className="grid h-full w-full place-items-center text-muted-foreground">
                              <Clapperboard className="h-6 w-6" aria-hidden="true" />
                            </div>
                          )}
                          <span
                            role="presentation"
                            onClick={(e) => { e.stopPropagation(); toggleArchiveSelection(job.id) }}
                            onKeyDown={(e) => e.stopPropagation()}
                            className="absolute left-2 top-2 grid place-items-center rounded-md bg-surface-2/80 p-1 backdrop-blur-sm"
                          >
                            <Checkbox
                              checked={selectedArchiveIds.has(job.id)}
                              aria-label="Select film"
                              className="pointer-events-none h-4 w-4"
                            />
                          </span>
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className="line-clamp-2 min-w-0 flex-1 text-xs font-medium leading-5 text-foreground/90">
                              {job.input_prompt}
                            </p>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {job.status === 'completed' && video?.storage_path ? (
                                <>
                                <DropdownMenu>
                                   <DropdownMenuTrigger asChild>
                                     <button
                                       type="button"
                                       disabled={downloadingId === job.id}
                                       onClick={(event) => event.stopPropagation()}
                                       aria-label="Download video"
                                       title="Download"
                                       className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full border border-border px-1 text-muted-foreground transition hover:border-action-emerald/40 hover:bg-action-emerald/10 hover:text-action-emerald disabled:opacity-60"
                                     >
                                       {downloadingId === job.id ? (
                                         downloadProgress !== null ? (
                                           <span className="text-[9px] font-semibold tabular-nums text-action-emerald">{downloadProgress}%</span>
                                         ) : (
                                           <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
                                         )
                                       ) : (
                                         <Download className="h-3 w-3" aria-hidden="true" />
                                       )}
                                     </button>
                                   </DropdownMenuTrigger>
                                   <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
                                     <DropdownMenuLabel>Download as</DropdownMenuLabel>
                                     <DropdownMenuSeparator />
                                     <DropdownMenuItem
                                       onClick={(event) => {
                                         event.stopPropagation()
                                         if (!video) return
                                         void downloadAsMp4(job.id, video.storage_path, 'film')
                                       }}
                                     >
                                       MP4 (compatible)
                                     </DropdownMenuItem>
                                     <DropdownMenuItem
                                       onClick={(event) => {
                                         event.stopPropagation()
                                         if (!video) return
                                         void downloadDirect(job.id, video.storage_path, 'film')
                                       }}
                                     >
                                       Original (fast)
                                     </DropdownMenuItem>
                                   </DropdownMenuContent>
                                 </DropdownMenu>
                                </>
                              ) : null}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <button
                                    type="button"
                                    disabled={deletingArchiveId === job.id}
                                    onClick={(event) => event.stopPropagation()}
                                    aria-label="Delete video permanently"
                                    title="Delete permanently"
                                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-action-rose/40 hover:bg-action-rose/10 hover:text-action-rose disabled:opacity-60"
                                  >
                                    {deletingArchiveId === job.id ? (
                                      <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
                                    ) : (
                                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                                    )}
                                  </button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete this film permanently?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently remove the film and its files. This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => { void (filmsCategory === 'final' ? deleteCardConfirmed(job.id) : deleteCard(job.id)) }}
                                      className="bg-rose-600 text-white hover:bg-rose-700"
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>

                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                            {statusBadge(job.status)}
                            <span className="tabular-nums">{formatCreatedAt(job.created_at)}</span>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )
                  })()}
                </div>
              )
            })()}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!playerFilm}
        onOpenChange={(next) => { if (!next) setPlayerFilm(null) }}
      >
        <DialogContent className="z-[60] w-[min(60rem,95vw)] max-w-none border-border bg-card p-0 text-foreground shadow-[0_22px_70px_rgba(0,0,0,0.5)] backdrop-blur-xl">
          <DialogHeader className="border-b border-border px-5 py-3">
            <DialogTitle className="line-clamp-1 pr-8 text-sm font-medium text-foreground/90">
              {playerFilm?.title ?? 'Film'}
            </DialogTitle>
          </DialogHeader>
          <div className="bg-black">
            {playerFilm ? (
              <PlayableVideo
                className="aspect-video h-auto w-full bg-black object-contain"
                src={getCardVideoSrc(playerFilm.jobId, playerFilm.storagePath)}
                poster={playerFilm.poster ?? undefined}
                controls
                autoPlay
                playsInline
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>



      <CalendarInfoDialog
        open={isCalendarOpen}
        onOpenChange={setIsCalendarOpen}
        todayOnly={false}
        durationSeconds={durationSeconds}
        onApplyPrompt={(p) => {
          setPromptText(p)
          setIsCalendarOpen(false)
        }}
      />





      <div ref={previewHeaderRef} className="fixed left-1/2 top-[3.25rem] z-50 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:top-5">
      <CreditBalanceChip onOpenAccountCenter={() => setIsAccountCenterOpen(true)} />
      {(() => {
        const hasReadyClips = playableSequenceClips.length > 0 && !isAutoFilming
        return (
          <button
            type="button"
            disabled={isAutoFilming}
            onClick={() => {
              if (playableSequenceClips.length === 0) {
                setVideoColumnMessage('No ready clips to live-preview yet.')
                return
              }
              setVideoColumnMessage(null)
              setPreviewVideoId(null)
              // Manual Preview always reflects the current workspace. Keep the
              // consumed guard so the previous automatic batch stays one-shot.
              dispatchAutoFilmPreview({ type: 'clear-active' })
              setPreviewDismissed(false)
            }}
            className={`relative flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs uppercase tracking-[0.18em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-cyan/55 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:bg-action-cyan/20 disabled:cursor-not-allowed disabled:opacity-50 ${
              hasReadyClips
                ? 'border-action-cyan/45 bg-action-cyan/10 text-action-cyan hover:border-action-cyan-strong/65 hover:bg-action-cyan/15 hover:text-action-cyan-strong'
                : 'border-action-cyan/20 bg-action-cyan/[0.04] text-action-cyan/60 hover:border-action-cyan/30 hover:bg-action-cyan/[0.07] hover:text-action-cyan-strong/75'
            }`}
            aria-label="Connect all cards into one continuous preview"
            title="Connect all cards into one continuous preview"
          >
            <Play className="relative h-[14px] w-[14px]" aria-hidden="true" />
            <span className="relative hidden xl:inline">Preview</span>
          </button>
        )
      })()}
      <AlertDialog>

        <AlertDialogTrigger asChild>
          <button
            className="flex h-9 items-center gap-1.5 rounded-md border border-action-violet/40 bg-action-violet/[0.08] px-3 text-xs uppercase tracking-[0.18em] text-action-violet transition hover:border-action-violet-strong/60 hover:bg-action-violet/[0.15] hover:text-action-violet-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-violet/55 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:bg-action-violet/20"
            type="button"
            aria-label="Start over"
          >
            <RotateCcw className="h-[14px] w-[14px]" aria-hidden="true" />
            <span className="hidden xl:inline">Start over</span>
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Start over?</AlertDialogTitle>
            <AlertDialogDescription>
              This clears every card in History and resets the prompt, frames, mode, and duration.
              Saved videos in Your library are kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleStartOver}>Start over</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {!isReadOnlyProject && (
      <>
      {/* Gated Make Full Film wizard: always clickable. Opens a review flow —
          prompt → scenario review → per-scene preview images (regenerable) →
          explicit approval → render. Never auto-renders. Sits next to the Final
          Film control in the composer header. */}
      <button
        type="button"
        onClick={() => setIsMakeFilmWizardOpen(true)}
        className="flex h-9 items-center gap-1.5 rounded-md border border-action-orange/40 bg-action-orange/[0.08] px-3 text-xs uppercase tracking-[0.18em] text-action-orange transition hover:border-action-orange-strong/60 hover:bg-action-orange/[0.15] hover:text-action-orange-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-orange/55 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:bg-action-orange/20 disabled:cursor-not-allowed disabled:border-action-orange/15 disabled:bg-action-orange/[0.03] disabled:text-action-orange/45 disabled:opacity-100 disabled:hover:border-action-orange/15 disabled:hover:bg-action-orange/[0.03] disabled:hover:text-action-orange/45"
        aria-label="Open the Make Full Film review wizard"
        title="Make full film: review the scenario and preview images before rendering"
      >
        {isAutoFilming ? (
          <LoaderCircle className="h-[14px] w-[14px] animate-spin" aria-hidden="true" />
        ) : (
          <Clapperboard className="h-[14px] w-[14px]" aria-hidden="true" />
        )}
        <span className="hidden xl:inline">{isAutoFilming ? 'Making film…' : 'Make full film'}</span>
      </button>

      {isMerging ? (
        <div className="flex h-9 items-center gap-1 rounded-md border border-action-emerald/30 bg-action-emerald/[0.06] px-2 text-xs uppercase tracking-[0.18em] text-action-emerald/80">
          <LoaderCircle className="h-[14px] w-[14px] animate-spin" aria-hidden="true" />
          <span className="tabular-nums px-1">
            {mergeStage === 'encoding' ? 'Encoding ' : mergeStage === 'uploading' ? 'Uploading ' : mergeStage === 'finalizing' ? 'Finalizing ' : ''}
            {mergeProgress}%
          </span>
          <button
            type="button"
            onClick={() => { mergeAbortRef.current?.abort(new MergeCancelledError()) }}
            className="ml-1 grid h-6 w-6 place-items-center rounded text-foreground/80 transition hover:bg-red-500/20 hover:text-danger"
            aria-label="Cancel rendering"
            title="Cancel rendering"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => { void handleMergeAllVideos() }}
          disabled={(Math.max(completedSourceVideos.length, selectedProjectId ? (projectSourceJobs[selectedProjectId]?.length ?? 0) : 0) + visibleUserImages.length) < 1}
          className="flex h-9 items-center gap-1.5 rounded-md border border-action-emerald/40 bg-action-emerald/[0.08] px-3 text-xs uppercase tracking-[0.18em] text-action-emerald transition hover:border-action-emerald-strong/60 hover:bg-action-emerald/[0.15] hover:text-action-emerald-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-emerald/55 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:bg-action-emerald/20 disabled:cursor-not-allowed disabled:border-action-emerald/15 disabled:bg-action-emerald/[0.03] disabled:text-action-emerald/45 disabled:opacity-100 disabled:hover:border-action-emerald/15 disabled:hover:bg-action-emerald/[0.03] disabled:hover:text-action-emerald/45"
          aria-label="Save cards as a final film"
          title={(() => {
            const totalCards = completedSourceVideos.length + visibleUserImages.length
            if (totalCards < 1) return 'Need at least 1 finished item (video or image)'
            const hasAudio = Boolean(musicUrl) || Boolean(voiceoverUrl)
            if (totalCards === 1) {
              return hasAudio ? 'Apply soundtrack and save to Library' : 'Save this clip as a Final Film'
            }
            return musicUrl
              ? `Final film with music (${formatTimeMS(musicRange[0])} – ${formatTimeMS(musicRange[1])})`
              : 'Save cards as a final film'
          })()}
        >
          <Film className="h-[14px] w-[14px]" aria-hidden="true" />
          <span className="hidden xl:inline">Final film</span>
        </button>
      )}


      {/* Background music: pick an audio file + select a window. Applied as
          the soundtrack of the Final Film (clip audio is muted). */}
      <input
        ref={musicFileInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={handleMusicFileChange}
      />
      {musicUrl ? (
        <button
          type="button"
          onClick={handleMusicButtonClick}
          className="flex h-9 max-w-[220px] items-center gap-1.5 rounded-md border border-action-yellow/40 bg-action-yellow/[0.08] px-3 text-xs uppercase tracking-[0.18em] text-action-yellow transition hover:border-action-yellow-strong/60 hover:bg-action-yellow/[0.15] hover:text-action-yellow-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-yellow/55 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:bg-action-yellow/20"
          aria-label="Edit soundtrack"
          title="Edit soundtrack"
        >
          <Music2 className="h-[14px] w-[14px]" aria-hidden="true" />
          <span className="truncate normal-case tracking-normal">
            {musicName ?? 'Soundtrack'}
          </span>
          <span
            role="button"
            tabIndex={0}
            aria-label="Remove soundtrack"
            onClick={(ev) => { ev.stopPropagation(); handleClearMusic() }}
            onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); handleClearMusic() } }}
            className="-mr-1 grid h-5 w-5 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleMusicButtonClick}
          className="flex h-9 max-w-[220px] items-center gap-1.5 rounded-md border border-action-yellow/40 bg-action-yellow/[0.08] px-3 text-xs uppercase tracking-[0.18em] text-action-yellow transition hover:border-action-yellow-strong/60 hover:bg-action-yellow/[0.15] hover:text-action-yellow-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-yellow/55 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:bg-action-yellow/20"
          aria-label="Add soundtrack"
          title="Add a soundtrack — upload a file or pick one from Storage › Audio"
        >
          <Music className="h-[14px] w-[14px]" aria-hidden="true" />
          <span className="hidden xl:inline">Music</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => setIsVoiceoverOpen(true)}
        className="flex h-9 max-w-[220px] items-center gap-1.5 rounded-md border border-action-rose/40 bg-action-rose/[0.08] px-3 text-xs uppercase tracking-[0.18em] text-action-rose transition hover:border-action-rose-strong/60 hover:bg-action-rose/[0.15] hover:text-action-rose-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-rose/55 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:bg-action-rose/20"
        aria-label={voiceoverUrl ? 'Replace voiceover' : 'Generate AI voiceover'}
        title={voiceoverUrl ? 'Replace AI voiceover' : 'Generate an AI voiceover from text (Gemini)'}
      >
        {voiceoverUrl ? (
          <>
            <Mic className="h-[14px] w-[14px]" aria-hidden="true" />
            <span className="truncate normal-case tracking-normal">
              {voiceoverName ?? 'Voiceover'}
            </span>
            <span
              role="button"
              tabIndex={0}
              aria-label="Remove voiceover"
              onClick={(ev) => { ev.stopPropagation(); handleClearVoiceover() }}
              onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); handleClearVoiceover() } }}
              className="-mr-1 grid h-5 w-5 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </span>
          </>
        ) : (
          <>
            <Mic className="h-[14px] w-[14px]" aria-hidden="true" />
            <span className="hidden xl:inline">Voiceover</span>
          </>
        )}
      </button>

      {null}
      </>
      )}
      <VoiceoverDialog
        open={isVoiceoverOpen}
        onOpenChange={setIsVoiceoverOpen}
        onUseAsSoundtrack={handleVoiceoverAsSoundtrack}
        products={archiveProductImages.map((p) => ({ id: p.id, name: p.title?.trim() || 'Untitled product', imageUrl: p.storage_path }))}
        activeVoiceoverUrl={voiceoverUrl}
        activeVoiceoverName={voiceoverName}
        voiceoverVolume={voiceoverVolume}
        onVoiceoverVolumeChange={setVoiceoverVolume}
        voiceoverRange={voiceoverRange}
        onVoiceoverRangeChange={setVoiceoverRange}
        voiceoverTimeline={voiceoverTimeline}
        onVoiceoverTimelineChange={setVoiceoverTimeline}
        voiceoverDuration={voiceoverDuration}
        onVoiceoverDurationChange={setVoiceoverDuration}
        mergedDurationSec={mergedDurationSec}
        waveformRef={voiceoverWaveformRef}
        onClearVoiceover={handleClearVoiceover}
        resetKey={voiceoverResetKey}
      />





      <ImageReframeDialog
        open={isReframeOpen}
        onOpenChange={setIsReframeOpen}
        onUseAsStartFrame={handleReframeAsStart}
      />

      {/* Gated Make Full Film review wizard. Renders video only on approval. */}
      <MakeFilmWizardDialog
        open={isMakeFilmWizardOpen}
        onOpenChange={setIsMakeFilmWizardOpen}
        initialPrompt={promptText}
        defaultDuration={durationSeconds}
        defaultAspect={aspectRatio}
        userId={userId}
        writeScenario={writeFilmScenario}
        generateSceneImage={(sceneText, aspect, productUrls, characterUrl, noText, creative, characterSheet, correction, storyboardSheet) =>
          generateFilmSceneImage(sceneText, aspect, productUrls, characterUrl, noText, creative, characterSheet, correction, Boolean(storyboardSheet))
        }
        onApprove={(scenes, perSceneImageUrls, options) => {
          void renderApprovedFilm(scenes, perSceneImageUrls, { ...options, isPlanBased: true })
        }}
      />

      <AiImageDialog
        open={isAiImageDialogOpen}
        onOpenChange={setIsAiImageDialogOpen}
        userId={userId}
        defaultAspect={lockedProjectRatio ?? aspectRatio}
        productsLoading={archiveLoading}
        filmFrameSourceUrl={aiDialogMode === 'cover' ? coverFilmFrameUrl : null}
        onProductsRefresh={async () => {
          const rows = await loadProductImages()
          return rows.map((p) => ({
            id: p.id,
            url: p.storage_path,
            title: p.title ?? null,
            description: p.description ?? null,
          }))
        }}
        products={archiveProductImages.map((p) => ({
          id: p.id,
          url: p.storage_path,
          title: p.title ?? null,
          description: p.description ?? null,
        }))}
        onSaved={async (rawRow) => {
          const row = { ...(rawRow as UserImageItem), storage_path: await signUserImageUrl((rawRow as UserImageItem).storage_path) }
          if (aiDialogMode === 'cover') {
            if (!coverScopeKey) {
              setVideoColumnMessage('Open or create a project first — covers attach to a specific project.')
              setAiDialogMode('frame')
              return
            }
            // Durably tag this image as a film cover so it can NEVER be turned
            // into a standalone orphan draft (the draft builders skip category
            // 'cover'). This does not rely on the async coverImages map.
            const coverRow = { ...(row as UserImageItem), category: 'cover' }
            void supabase
              .from('generator_user_images')
              .update({ category: 'cover' })
              .eq('id', coverRow.id)
            // Pin this image as the film cover for the current scope.
            // Do NOT stage it as a Start frame, do NOT add it to the regular
            // pending source-image list (it's excluded via allCoverImageIds).
            setUserImages((prev) => {
              if (prev.some((p) => p.id === coverRow.id)) return prev
              return [coverRow as UserImageItem, ...prev]
            })
            setCoverImages((prev) => {
              const next = { ...prev, [coverScopeKey]: coverRow as UserImageItem }
              persistCoverImages(next)
              return next
            })
            setAiDialogMode('frame')
            return
          }

          setUserImages((prev) => [row as UserImageItem, ...prev])
          markNewImage((row as UserImageItem).id)
          {
            const gid = ensureActiveDraftGroupId()
            if (gid) {
              void supabase
                .from('generator_user_images')
                .update({ draft_group_id: gid })
                .eq('id', (row as UserImageItem).id)
            }
          }
          setGenerationMode('image-to-video')
          setUploadTarget('Start')
          const seedId = Date.now()
          const placeholder: UploadedFile = {
            id: seedId,
            name: `ai-${row.id.slice(0, 6)}.png`,
            size: 0,
            target: 'Start',
            type: 'image/png',
            status: 'uploading',
            url: null,
            error: null,
          }
          setUploadedFiles((cur) => [
            ...cur.filter((f) => f.target !== 'Start' || f.status !== 'ready'),
            placeholder,
          ])
          try {
            if (!userId) throw new Error('Not signed in')
            // Re-stage the AI image into the wan-frames bucket so the jobs-create
            // validator (which only accepts wan-frames/{userId}/...) accepts it.
            const res = await fetch(row.storage_path)
            if (!res.ok) throw new Error(`Could not read AI image (HTTP ${res.status})`)
            const blob = await res.blob()
            const storagePath = `${userId}/start-ai-${Date.now()}-${crypto.randomUUID()}.png`
            const { error: upErr } = await supabase.storage
              .from(FRAMES_BUCKET)
              .upload(storagePath, blob, { contentType: blob.type || 'image/png', upsert: false })
            if (upErr) throw new Error(upErr.message)
            const { data } = supabase.storage.from(FRAMES_BUCKET).getPublicUrl(storagePath)
            const displayUrl = await signFramesUrl(storagePath).catch(() => data.publicUrl)
            setUploadedFiles((current) =>
              current.map((f) =>
                f.id === seedId
                  ? { ...f, status: 'ready', url: displayUrl, size: blob.size, error: null }
                  : f,
              ),
            )
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Could not stage image as frame'
            setUploadedFiles((current) =>
              current.map((f) =>
                f.id === seedId ? { ...f, status: 'failed', error: msg } : f,
              ),
            )
          }
        }}
      />

      <ProductAdDialog
        open={isProductAdOpen}
        onOpenChange={setIsProductAdOpen}
        defaultDuration={durationSeconds === 30 || durationSeconds === 45 || durationSeconds === 135 ? durationSeconds : (durationSeconds as 5 | 10 | 15)}
        userId={userId}
        initialProduct={
          selectedProduct
            ? { url: selectedProduct.url, title: selectedProduct.title, description: selectedProduct.description }
            : null
        }
        initialCharacter={
          selectedCharacter ? { url: selectedCharacter.url, title: selectedCharacter.title } : null
        }
        onUseAsPrompt={async (text, imageUrl, duration, identity) => {
          if (duration) setDurationSeconds(duration)
          setPromptText(text)
          // Pin identities first so they survive even if frame staging fails.
          if (identity?.productRefUrl) {
            pinProductFromImageUrl(identity.productRefUrl, identity.productName)
          }
          if (identity?.characterRefUrl && !selectedCharacter) {
            // Prefer the composer's existing character; only adopt the dialog's
            // reference when no character is already selected.
            const character: ProjectCharacter = {
              id: `character-${identity.characterRefUrl.slice(-24)}`,
              url: identity.characterRefUrl,
              title: identity.characterName ?? null,
            }
            setSelectedCharacter(character)
            updateContinuity({ characterRef: character })
          }
          if (imageUrl) {
            // The composed product+character frame is the Start frame ONLY.
            // It must never be pinned as Product Identity. Await staging so the
            // dialog stays open (spinner) until the frame is actually ready.
            setUploadTarget('Start')
            await stageProductAdStartFrame(imageUrl, handleUseImageAsStart)
          }
        }}
        onSendScenes={async (scenes, imageUrl, duration, identity) => {
          if (duration) setDurationSeconds(duration)
          const tagged = scenes
            .map((s, i) => `=== Scene ${i + 1} ===\n${s.trim()}`)
            .join('\n\n')
          setPromptText(tagged)
          // Pin identities first so they survive even if frame staging fails.
          if (identity?.productRefUrl) {
            pinProductFromImageUrl(identity.productRefUrl, identity.productName)
          }
          if (identity?.characterRefUrl && !selectedCharacter) {
            const character: ProjectCharacter = {
              id: `character-${identity.characterRefUrl.slice(-24)}`,
              url: identity.characterRefUrl,
              title: identity.characterName ?? null,
            }
            setSelectedCharacter(character)
            updateContinuity({ characterRef: character })
          }
          if (imageUrl) {
            // Start frame only — never Product Identity (see onUseAsPrompt).
            setUploadTarget('Start')
            await stageProductAdStartFrame(imageUrl, handleUseImageAsStart)
          }
          await submitScenesAsJobs(scenes, imageUrl ?? undefined)
        }}
      />

      <CharacterSheetDialog
        open={isCharacterSheetOpen}
        onOpenChange={setIsCharacterSheetOpen}
        userId={userId}
        onUseCharacter={(c) => {
          const character: ProjectCharacter = { id: c.id, url: c.url, title: c.title }
          setSelectedCharacter(character)
          updateContinuity({ characterRef: character })
          setCharacterList((prev) =>
            prev.some((p) => p.id === character.id) ? prev : [character, ...prev],
          )
          setIsCharacterSheetOpen(false)
        }}
      />








      {/* Soundtrack source chooser (Audit #18): upload a new file, or pick a
          track already saved in Storage › Audio. */}
      <Dialog open={isMusicSourceOpen} onOpenChange={setIsMusicSourceOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto border-border bg-background text-foreground sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add soundtrack</DialogTitle>
            <DialogDescription>
              Upload a music file, or use a track you already saved in Storage › Audio.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => { setIsMusicSourceOpen(false); musicFileInputRef.current?.click() }}
              className="flex w-full items-center gap-2 rounded-md border border-action-yellow/40 bg-action-yellow/[0.08] px-3 py-2.5 text-sm font-medium text-action-yellow transition hover:bg-action-yellow/[0.15]"
            >
              <Music className="h-4 w-4" aria-hidden="true" />
              Upload a music file
            </button>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                From Storage › Audio
              </p>
              {(() => {
                const tracks = archiveAudio.filter((a) => a.kind === 'music')
                if (archiveLoading && tracks.length === 0) {
                  return (
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Loading your saved audio…
                    </p>
                  )
                }
                if (tracks.length === 0) {
                  return <p className="text-xs text-muted-foreground">No saved music yet — uploads you make are saved here automatically.</p>
                }
                return (
                  <ul className="divide-y divide-border rounded-md border border-border">
                    {tracks.map((a) => (
                      <li key={a.id} className="flex items-center gap-3 px-3 py-2">
                        <Music2 className="h-4 w-4 shrink-0 text-action-emerald" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground/90" title={a.name ?? undefined}>
                            {a.name || 'Music'}
                          </p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">{formatCreatedAt(a.created_at)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => { void handlePickStorageMusic(a) }}
                          className="shrink-0 rounded-full border border-action-emerald/40 bg-action-emerald/[0.08] px-3 py-1 text-xs font-medium text-action-emerald transition hover:bg-action-emerald/[0.15]"
                        >
                          Use
                        </button>
                      </li>
                    ))}
                  </ul>
                )
              })()}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isMusicDialogOpen} onOpenChange={setIsMusicDialogOpen}>
        {/* max-h + scroll: this dialog is taller than short viewports; without
            it the fixed-centered panel clips top/bottom and content can render
            past the panel border. overflow-x-hidden keeps any over-wide child
            (e.g. the waveform) clipped inside the rounded frame. */}
        <DialogContent className="max-h-[85vh] overflow-y-auto overflow-x-hidden border-border bg-background text-foreground sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Soundtrack for Final Film</DialogTitle>
            <DialogDescription>
              Pick a section of the audio. It will replace the audio of every clip
              in the merged Final Film.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-md border border-border bg-surface-2/60 px-3 py-2 text-xs text-foreground/80">
              <div className="break-all font-medium">{musicName ?? '—'}</div>
              <div className="mt-0.5 text-muted-foreground">
                Duration: {formatTimeMS(musicDuration)}
              </div>
            </div>

            {musicUrl ? (
              <SoundtrackWaveform
                ref={musicWaveformRef}
                url={musicUrl}
                range={musicRange[1] > musicRange[0] ? musicRange : [0, Math.max(0.1, musicDuration)]}
                onReady={(d) => {
                  setMusicDuration(d)
                  if (musicRange[1] <= musicRange[0]) {
                    setMusicRange([0, d])
                  }
                }}
                onRangeChange={(r) => {
                  if (r[1] > r[0]) setMusicRange([r[0], r[1]])
                }}
              />
            ) : (
              <p className="text-xs text-muted-foreground">Loading audio…</p>
            )}

            {musicDuration > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs text-muted-foreground">
                <span>Selection</span>
                <span className="tabular-nums text-foreground/90">
                  {formatTimeMS(musicRange[0])} – {formatTimeMS(musicRange[1])}
                </span>
              </div>
            ) : null}

            {/* Placement on the video timeline */}
            <div className="space-y-3 rounded-md border border-border bg-surface-2/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs text-foreground/80">
                <span className="font-medium">Play on video from … to</span>
                <span className="tabular-nums text-foreground/90">
                  {formatTimeMS(musicTimeline[0])} – {formatTimeMS(musicTimeline[1] > musicTimeline[0] ? musicTimeline[1] : mergedDurationSec)}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 text-[11px] text-muted-foreground">
                  <span>Start</span>
                  <span className="tabular-nums text-foreground/90">{formatTimeMS(musicTimeline[0])}</span>
                </div>
                <Slider
                  value={[Math.round(musicTimeline[0])]}
                  min={0}
                  max={mergedDurationSec}
                  step={1}
                  onValueChange={(v) => {
                    const s = Math.min(v[0] ?? 0, (musicTimeline[1] || mergedDurationSec) - 1)
                    setMusicTimeline([Math.max(0, s), musicTimeline[1] || mergedDurationSec])
                  }}
                />
                <div className="flex flex-wrap items-center justify-between gap-x-2 text-[11px] text-muted-foreground">
                  <span>End</span>
                  <span className="tabular-nums text-foreground/90">{formatTimeMS(musicTimeline[1] > musicTimeline[0] ? musicTimeline[1] : mergedDurationSec)}</span>
                </div>
                <Slider
                  value={[Math.round(musicTimeline[1] > musicTimeline[0] ? musicTimeline[1] : mergedDurationSec)]}
                  min={0}
                  max={mergedDurationSec}
                  step={1}
                  onValueChange={(v) => {
                    const e = Math.max(v[0] ?? mergedDurationSec, musicTimeline[0] + 1)
                    setMusicTimeline([musicTimeline[0], Math.min(mergedDurationSec, e)])
                  }}
                />
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Outside this window the music is silent. Total film ≈ {formatTimeMS(mergedDurationSec)}.
              </p>
            </div>

            {/* Music gain envelope on the active video-timeline window. */}
            <div className="space-y-3 rounded-md border border-border bg-surface-2/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs text-foreground/80">
                <span className="font-medium">Music fades</span>
                <span className="text-[11px] text-muted-foreground">Smooth start and finish</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 text-[11px] text-muted-foreground">
                  <span>Fade in</span>
                  <span className="tabular-nums text-foreground/90">
                    {musicFadeInSec > 0 ? `${musicFadeInSec.toFixed(1)}s` : 'Off'}
                  </span>
                </div>
                <Slider
                  aria-label="Music fade in duration"
                  value={[Math.min(musicFadeInSec, musicFadeLimitSec)]}
                  min={0}
                  max={Math.max(0.5, musicFadeLimitSec)}
                  step={0.5}
                  disabled={musicFadeLimitSec <= 0}
                  onValueChange={(v) => setMusicFadeInSec(Math.min(v[0] ?? 0, musicFadeLimitSec))}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 text-[11px] text-muted-foreground">
                  <span>Fade out</span>
                  <span className="tabular-nums text-foreground/90">
                    {musicFadeOutSec > 0 ? `${musicFadeOutSec.toFixed(1)}s` : 'Off'}
                  </span>
                </div>
                <Slider
                  aria-label="Music fade out duration"
                  value={[Math.min(musicFadeOutSec, musicFadeLimitSec)]}
                  min={0}
                  max={Math.max(0.5, musicFadeLimitSec)}
                  step={0.5}
                  disabled={musicFadeLimitSec <= 0}
                  onValueChange={(v) => setMusicFadeOutSec(Math.min(v[0] ?? 0, musicFadeLimitSec))}
                />
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Fade durations apply to the selected playback window in Preview and Final Film.
              </p>
            </div>


            {/* Audio mode: music-only vs mix */}
            <div className="space-y-3 rounded-md border border-border bg-surface-2/60 p-3">
              <div className="flex items-center">
                <div
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-emerald-500/60 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-action-emerald"
                >
                  <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
                  <span>Mix audio</span>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 text-[11px] text-muted-foreground">
                    <span>Clip audio</span>
                    <span className="tabular-nums text-foreground/90">{Math.round(clipVolume * 100)}%</span>
                  </div>
                  <Slider
                    value={[Math.round(clipVolume * 100)]}
                    min={0}
                    max={100}
                    step={1}
                    onValueChange={(v) => setClipVolume((v[0] ?? 0) / 100)}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 text-[11px] text-muted-foreground">
                    <span>Music</span>
                    <span className="tabular-nums text-foreground/90">{Math.round(musicVolume * 100)}%</span>
                  </div>
                  <Slider
                    value={[Math.round(musicVolume * 100)]}
                    min={0}
                    max={100}
                    step={1}
                    onValueChange={(v) => setMusicVolume((v[0] ?? 0) / 100)}
                  />
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Both audio sources are mixed and applied to the Final Film at render time.
                </p>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            <Button type="button" variant="ghost" onClick={handleClearMusic}>
              Remove
            </Button>
            <Button
              type="button"
              onClick={() => setIsMusicDialogOpen(false)}
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>

      <main
        ref={previewWorkspaceRef}
        className="grid place-items-center px-4"
        aria-live="polite"
        style={{ minHeight: `${previewMaxHeightPx + 76}px`, paddingTop: '76px' }}
      >
        {previewItem ? (
          <DraggablePreview position={previewPosition} frameRef={previewFrameRef}>
          {previewItem.kind === 'sequence' ? (
            <SequentialClipPlayer
              clips={previewItem.clips.map((c) => {
                if (c.kind === 'image') {
                  return {
                    kind: 'image' as const,
                    id: c.id,
                    src: c.image.storage_path,
                    ratio: imageRatioPreset(
                      c.image.width,
                      c.image.height,
                      lockedProjectRatio ?? aspectRatio,
                    ),
                    durationSec: Math.max(1, c.image.still_duration_seconds || 3),
                    label: 'Uploaded image',
                  }
                }
                const src = getCardVideoSrc(c.job.id, c.job.video?.storage_path) ?? c.job.video?.storage_path ?? ''
                return {
                  kind: 'video' as const,
                  id: c.id,
                  src,
                  ratio: getRatioFor(c.job),
                  label: c.job.input_prompt,
                }
              })}
              ratioToCss={ratioToCss}
              ratioToHeight={ratioToHeight}
              ratioToWidth={ratioToWidth}
              maxHeightPx={previewMaxHeightPx}
              autoPlayAttemptId={previewItem.autoPlayAttemptId}
              onClose={closePreview}
              frameRef={setContactBoxRef}
              overlay={renderContactPreviewOverlay()}
              onActiveClipChange={(id) => { /* highlight handled by HISTORY via previewVideoId on click */ void id }}
              musicUrl={musicUrl}
              musicRange={musicRange}
              musicVolume={musicVolume}
              musicFadeInSec={musicFadeInSec}
              musicFadeOutSec={musicFadeOutSec}
              musicTimeline={musicTimeline}
              voiceoverUrl={voiceoverUrl}
              voiceoverVolume={voiceoverVolume}
              voiceoverRange={voiceoverRange}
              voiceoverTimeline={voiceoverTimeline}
              clipVolume={
                musicUrl && musicRange[1] > musicRange[0]
                  ? (soundtrackMode === 'music-only' ? 0 : clipVolume)
                  : (voiceoverUrl ? voiceoverClipVolume : 1)
              }
            />
          ) : previewItem.kind === 'image' ? (
            <div className="flex w-full justify-center">
              <div
                className="overflow-hidden rounded-[22px] border border-border bg-surface/95 shadow-[0_24px_80px_rgba(0,0,0,0.42)] backdrop-blur"
                style={{
                  width: previewImageWidth,
                  maxWidth: 'calc(100vw - 56rem)',
                  maxHeight: `${previewMaxHeightPx}px`,
                }}
              >
                <div
                  ref={setContactBoxRef}
                  className="relative overflow-hidden bg-black"
                  style={{
                    aspectRatio: previewImageAspect,
                    width: '100%',
                    maxHeight: `${previewMaxHeightPx}px`,
                    maxWidth: 'calc(100vw - 56rem)',
                  }}
                >
                  <UserImageView
                    imageKey={previewItem.image.id}
                    src={previewItem.image.storage_path}
                    alt="Uploaded reference"
                    className="h-full w-full bg-black object-contain"
                    onIntrinsicSize={previewImageDimensions ? undefined : (dimensions) => {
                      void recoverLegacyImageDimensions(previewItem.image, dimensions)
                    }}
                  />
                  {renderContactPreviewOverlay()}
                  <button
                    type="button"
                    onClick={closePreview}
                    aria-label="Close preview"
                    title="Close preview"
                    className="absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full border border-border bg-surface-2/80 text-foreground/90 backdrop-blur transition hover:border-action-rose/40 hover:bg-rose-500/20 hover:text-action-rose-strong"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-h-12 min-w-0 flex-1 overflow-hidden whitespace-normal break-words text-sm font-medium leading-6 text-foreground/90">
                    Uploaded image · {previewItem.image.still_duration_seconds}s in Final Film
                  </p>
                  <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-accent/40 px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                    Image
                  </span>
                </div>
              </div>
            </div>
          ) : (
          <div className="flex w-full justify-center">
            <div
              className="overflow-hidden rounded-[22px] border border-border bg-surface/95 shadow-[0_24px_80px_rgba(0,0,0,0.42)] backdrop-blur"
              style={{
                width: 'fit-content',
                maxWidth: 'calc(100vw - 56rem)',
                maxHeight: `${previewMaxHeightPx}px`,
              }}
            >
              {previewItem.job.video?.storage_path ? (() => {
                const src = getCardVideoSrc(previewItem.job.id, previewItem.job.video.storage_path) ?? previewItem.job.video.storage_path
                return (
                  <div className="relative" ref={setContactBoxRef}>
                    {!transcriptOpen && (
                      <>
                        <button
                          type="button"
                          onClick={closePreview}
                          aria-label="Close preview"
                          title="Close preview"
                          className="absolute right-2 top-2 z-30 grid h-8 w-8 place-items-center rounded-full border border-border bg-surface-2/80 text-foreground/90 backdrop-blur transition hover:border-action-rose/40 hover:bg-rose-500/20 hover:text-action-rose-strong"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void openTranscript(src)}
                          aria-label="Show transcript"
                          title="Transcript"
                          className="absolute left-2 top-2 z-30 grid h-8 w-8 place-items-center rounded-full border border-border bg-surface-2/80 text-foreground/90 backdrop-blur transition hover:border-accent-cool/40 hover:bg-accent-cool/20 hover:text-accent-cool"
                        >
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </>
                    )}
                    <VideoWithSoundtrack
                      videoKey={`${previewItem.job.id}:${src}`}
                      videoBoxClassName="overflow-hidden bg-black"
                      videoBoxStyle={{
                        aspectRatio: ratioToCss(getRatioFor(previewItem.job)),
                        height: ratioToHeight(getRatioFor(previewItem.job)),
                        maxHeight: `${previewMaxHeightPx}px`,
                        maxWidth: 'calc(100vw - 56rem)',
                      }}
                      className="h-full w-full bg-black object-contain"
                      src={src}
                      controls
                      playsInline
                      preload="metadata"
                      musicUrl={musicUrl}
                      musicRange={musicRange}
                      musicVolume={musicVolume}
                      musicFadeInSec={musicFadeInSec}
                      musicFadeOutSec={musicFadeOutSec}
                      musicTimeline={musicTimeline}
                      voiceoverUrl={voiceoverUrl}
                      voiceoverVolume={voiceoverVolume}
                      voiceoverRange={voiceoverRange}
                      voiceoverTimeline={voiceoverTimeline}
                      clipVolume={
                        musicUrl && musicRange[1] > musicRange[0]
                          ? (soundtrackMode === 'music-only' ? 0 : clipVolume)
                          : (voiceoverUrl ? voiceoverClipVolume : 1)
                      }
                    />
                    {!isMergedFinalPreview ? renderContactPreviewOverlay() : null}


                    {transcriptOpen && !transcriptResolving && transcriptVideoUrl ? (
                      <TranscriptPanel
                        videoUrl={transcriptVideoUrl}
                        onClose={() => { setTranscriptOpen(false); setTranscriptVideoUrl(null) }}
                      />
                    ) : null}
                  </div>
                )
              })() : (
                <div
                  className="relative overflow-hidden bg-black"
                  style={{
                    aspectRatio: ratioToCss(getRatioFor(previewItem.job)),
                    height: ratioToHeight(getRatioFor(previewItem.job)),
                    maxWidth: 'calc(100vw - 56rem)',
                  }}
                >
                  <button
                    type="button"
                    onClick={closePreview}
                    aria-label="Close preview"
                    title="Close preview"
                    className="absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full border border-border bg-surface-2/80 text-foreground/90 backdrop-blur transition hover:border-action-rose/40 hover:bg-rose-500/20 hover:text-action-rose-strong"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <div className="grid h-full place-items-center px-6 text-center">
                    {(() => {
                      const status = normalizeStatus(previewItem.job.status)
                      const isRendering = status === 'processing' || status === 'pending'
                      const startedAt = Date.parse(previewItem.job.created_at)
                      const longRender = Number.isFinite(startedAt) && Date.now() - startedAt > 240_000
                      return (
                        <LiveJobProgress job={previewItem.job}>
                          {(livePct) => {
                            const pct = isRendering ? (livePct ?? 0) : 0
                            return (
                        <div className="w-full max-w-sm">
                          {isRendering ? (
                            (() => {
                              const radius = 52
                              const circumference = 2 * Math.PI * radius
                              const dash = (Math.max(0, Math.min(100, pct)) / 100) * circumference
                              return (
                                <div
                                  className="relative mx-auto h-32 w-32"
                                  role="progressbar"
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-valuenow={pct}
                                >
                                  <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
                                    <circle
                                      cx="60" cy="60" r={radius}
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="8"
                                      className="text-foreground/10"
                                    />
                                    <circle
                                      cx="60" cy="60" r={radius}
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="8"
                                      strokeLinecap="round"
                                      strokeDasharray={`${dash} ${circumference}`}
                                      className="text-accent-warm transition-[stroke-dasharray] duration-500"
                                    />
                                  </svg>
                                  <div className="absolute inset-0 grid place-items-center">
                                    <span className="text-2xl font-semibold tabular-nums text-foreground">{pct}%</span>
                                  </div>
                                </div>
                              )
                            })()
                          ) : (
                            <Clapperboard className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
                          )}
                          <p className="mt-4 text-sm font-semibold text-foreground/80">{formatStatusLabel(previewItem.job.status)}</p>
                          {isRendering ? (
                            <p className="mt-2 text-xs leading-5 text-muted-foreground">
                              {previewItem.job.status_message
                                ?? (longRender
                                  ? 'Still rendering — provider is taking longer than usual.'
                                  : `About ${Math.max(0, 100 - pct)}% remaining`)}
                            </p>
                          ) : (
                            <p className="mt-2 text-xs leading-5 text-muted-foreground">
                              {previewItem.job.status_message ?? 'Waiting for render output.'}
                            </p>
                          )}
                          {isRendering && (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm('Cancel this rendering job?')) {
                                  void deleteCard(previewItem.job.id)
                                }
                              }}
                              className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-border bg-accent/40 px-3 py-1.5 text-xs uppercase tracking-[0.18em] text-foreground/80 transition hover:border-red-400/40 hover:bg-red-500/10 hover:text-danger"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Cancel rendering</span>
                            </button>
                          )}

                        </div>
                            )
                          }}
                        </LiveJobProgress>
                      )
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
          )
          }
          </DraggablePreview>
        ) : (
          <div className="-translate-y-10 text-center sm:-translate-y-8">
            <div className="relative mx-auto mb-4 grid h-14 w-14 place-items-center text-foreground" aria-hidden="true">
              <Hammer className="h-10 w-10 -rotate-12 stroke-[1.7]" />
              <Sparkles className="absolute right-0 top-0 h-5 w-5 text-accent-warm stroke-[1.8]" />
            </div>
            <p className="m-0 text-base font-medium text-muted-foreground sm:text-lg">{emptyStateLabel}</p>
          </div>
        )}
      </main>

      <aside
        ref={previewRightSidebarRef}
        className="fixed bottom-3 right-3 top-3 z-30 flex w-[min(22rem,calc(100vw-1.5rem))] flex-col rounded-[22px] border border-border bg-card p-3 shadow-[0_22px_70px_rgba(0,0,0,0.36)] backdrop-blur-xl sm:bottom-5 sm:right-4 sm:top-5 sm:w-80 lg:w-80 xl:right-5 xl:w-96 2xl:w-[26rem]"
        aria-label="Pending"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="inline-flex items-center gap-2">
            <History className="h-4 w-4 text-accent-warm" aria-hidden="true" />
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Pending</p>
            <span className="grid h-6 min-w-6 place-items-center rounded-full border border-border px-2 text-xs font-semibold text-foreground/80">
              {displayedClips.length}
            </span>
          </div>
        </div>

        {selectedProjectId ? (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-action-emerald/20 bg-action-emerald/[0.05] px-3 py-2">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-action-emerald/70">Showing project</p>
              <p className="truncate text-xs font-medium text-foreground">
                {visibleVideos.find((v) => v.id === selectedProjectId)?.input_prompt ?? 'Project'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedProjectId(null)}
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-foreground/80 transition hover:border-border hover:bg-accent/80"
              aria-label="Clear project filter"
              title="Clear project filter"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <div className="mt-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Working clips</p>
            <h2 className="text-sm font-semibold text-foreground">Pending</h2>
          </div>
          {!isReadOnlyProject && (
          <div className="flex items-center gap-2">
            <input
              ref={imageUploadInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageSelected}
            />
            <button
              type="button"
              onClick={handlePickImage}
              disabled={isUploadingImage}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-action-cyan/25 bg-action-cyan/[0.06] px-3 text-xs font-medium text-action-cyan transition hover:border-action-cyan-strong/50 hover:bg-action-cyan/15 hover:text-action-cyan-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-cyan/50 active:bg-action-cyan/20 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-action-cyan/25 disabled:hover:bg-action-cyan/[0.06] disabled:hover:text-action-cyan"
              aria-label="Upload image"
              title="Upload image"
            >
              {isUploadingImage ? (
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Image</span>
            </button>
            <button
              type="button"
              onClick={() => { setAiDialogMode('cover'); setIsAiImageDialogOpen(true) }}
              disabled={!coverScopeKey}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-action-violet/25 bg-action-violet/[0.06] px-3 text-xs font-medium text-action-violet transition hover:border-action-violet-strong/50 hover:bg-action-violet/15 hover:text-action-violet-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-violet/50 active:bg-action-violet/20 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-action-violet/25 disabled:hover:bg-action-violet/[0.06] disabled:hover:text-action-violet"
              aria-label="Generate film cover with AI"
              title={coverScopeKey ? 'Generate film cover with AI' : 'Open or create a project first'}
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Cover</span>
            </button>
            <input
              ref={uploadVideoInputRef}
              id="upload-film-input"
              type="file"
              accept="video/*"
              className="sr-only"
              onChange={handleUploadVideoFile}
              disabled={isUploadingVideo}
            />
            <label
              htmlFor="upload-film-input"
              role="button"
              aria-label="Upload film"
              aria-disabled={isUploadingVideo}
              title="Upload film"
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-accent-warm/25 bg-accent-warm/[0.06] px-3 text-xs font-medium text-accent-warm transition hover:border-accent-warm/50 hover:bg-accent-warm/15 hover:text-accent-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50 active:bg-accent-warm/20 ${isUploadingVideo ? 'pointer-events-none opacity-40' : ''}`}
            >
              {isUploadingVideo ? (
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Film</span>
            </label>

          </div>

          )}
        </div>

        {videoColumnMessage ? (
          <div className="mt-3 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs leading-5 text-action-rose-strong">
            {videoColumnMessage}
          </div>
        ) : null}

        <div className="mt-3 flex-1 overflow-y-auto overflow-x-hidden pr-1">
          {currentCover ? (
            <div className="mb-3">
              <article
                className="w-full min-w-0 rounded-2xl border border-accent-warm/30 bg-amber-300/[0.04] p-3 shadow-[0_8px_30px_rgba(252,211,77,0.08)]"
                aria-label="Film cover"
              >
                <div
                  className="relative w-full min-w-0 overflow-hidden rounded-xl border border-accent-warm/20 bg-surface-2"
                  style={{ aspectRatio: (lockedProjectRatio ?? aspectRatio) === '9:16' ? '9 / 16' : (lockedProjectRatio ?? aspectRatio) === '16:9' ? '16 / 9' : '1 / 1' }}
                >
                  <img
                    src={currentCover.storage_path}
                    alt="Film cover"
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-amber-300/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-950 shadow-md">
                    Cover
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <p className="min-w-0 flex-1 truncate text-sm font-medium text-accent-warm">
                    Film cover
                  </p>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => { setAiDialogMode('cover'); setIsAiImageDialogOpen(true) }}
                      className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-surface-2 px-2 text-[11px] font-medium text-foreground/90 transition hover:border-accent-warm/40 hover:bg-accent-warm/10 hover:text-accent-warm"
                      aria-label="Regenerate cover"
                      title="Regenerate cover"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCoverImages((prev) => {
                          const next = { ...prev }
                          delete next[coverScopeKey]
                          persistCoverImages(next)
                          return next
                        })
                      }}
                      className="grid h-7 w-7 place-items-center rounded-full border border-border bg-surface-2 text-muted-foreground transition hover:border-action-rose/40 hover:bg-action-rose/10 hover:text-action-rose"
                      aria-label="Remove cover"
                      title="Remove cover"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-amber-300/15 pt-3">
                  <label className="text-[11px] font-medium text-accent-warm/80" htmlFor="cover-duration">
                    Cover duration (seconds at start of film)
                  </label>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (!coverScopeKey) return
                        const nextVal = Math.max(1, currentCoverDuration - 1)
                        setCoverDurations((prev) => { const n = { ...prev, [coverScopeKey]: nextVal }; persistCoverDurations(n); return n })
                      }}
                      className="grid h-7 w-7 place-items-center rounded-full border border-border bg-surface-2 text-foreground/90 transition hover:border-accent-warm/40 hover:bg-accent-warm/10"
                      aria-label="Decrease cover duration"
                    >
                      −
                    </button>
                    <input
                      id="cover-duration"
                      type="number"
                      min={1}
                      max={10}
                      value={currentCoverDuration}
                      onChange={(e) => {
                        if (!coverScopeKey) return
                        const v = Math.max(1, Math.min(10, Math.round(Number(e.target.value) || DEFAULT_COVER_DURATION)))
                        setCoverDurations((prev) => { const n = { ...prev, [coverScopeKey]: v }; persistCoverDurations(n); return n })
                      }}
                      className="h-7 w-12 rounded-md border border-border bg-surface-2 text-center text-[12px] font-semibold text-accent-warm outline-none focus:border-accent-warm/40"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!coverScopeKey) return
                        const nextVal = Math.min(10, currentCoverDuration + 1)
                        setCoverDurations((prev) => { const n = { ...prev, [coverScopeKey]: nextVal }; persistCoverDurations(n); return n })
                      }}
                      className="grid h-7 w-7 place-items-center rounded-full border border-border bg-surface-2 text-foreground/90 transition hover:border-accent-warm/40 hover:bg-accent-warm/10"
                      aria-label="Increase cover duration"
                    >
                      +
                    </button>
                  </div>
                </div>
              </article>

            </div>
          ) : null}
          {displayedClips.length > 0 ? (
            <div className="grid min-w-0 gap-3">

              {displayedClips.map((clip, index) => {
                const isLast = index === displayedClips.length - 1
                const isDragging = draggingId === clip.id

                if (clip.kind === 'image') {
                  const img = clip.image
                  const isPreviewSelected = previewVideoId === clip.id
                  const transitionId: TransitionId = transitions[clip.id]?.id ?? 'cut'
                  return (
                    <Fragment key={`img-${img.id}`}>
                      <article
                        draggable
                        onDragStart={handleCardDragStart(clip.id)}
                        onDragOver={handleCardDragOver(clip.id)}
                        onDrop={handleCardDrop(clip.id)}
                        onDragEnd={handleCardDragEnd}
                        className={`w-full min-w-0 cursor-pointer rounded-2xl border p-3 transition hover:border-border hover:bg-accent/55 ${
                          isPreviewSelected ? 'border-border bg-accent/60' : 'border-border bg-accent/35'
                        } ${isDragging ? 'opacity-50' : ''} ${
                          dragOverId === clip.id ? 'border-accent-cool ring-1 ring-accent-cool/70' : ''
                        }`}
                        role="button"
                        tabIndex={0}
                        aria-label="Preview uploaded image"
                        onClick={() => setPreviewVideoId(clip.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            setPreviewVideoId(clip.id)
                          }
                        }}
                      >
                        <div
                          className="relative w-full min-w-0 overflow-hidden rounded-xl border border-border bg-surface-2"
                          style={{
                            aspectRatio: imageAspectCss(
                              img.width,
                              img.height,
                              ratioToCss(lockedProjectRatio ?? aspectRatio),
                            ),
                          }}
                        >
                          <UserImageView
                            src={img.storage_path}
                            alt="Uploaded reference"
                            className="h-full w-full object-contain"
                            loading="lazy"
                            onIntrinsicSize={validImageDimensions(img.width, img.height) ? undefined : (dimensions) => {
                              void recoverLegacyImageDimensions(img, dimensions)
                            }}
                          />
                          <span
                            className="pointer-events-none absolute left-2 top-2 grid h-6 min-w-6 place-items-center rounded-full bg-surface-2 px-1.5 text-xs font-semibold tabular-nums text-foreground shadow-md ring-1 ring-foreground/15"
                            aria-label={`Card ${index + 1}`}
                          >
                            {index + 1}
                          </span>
                        </div>
                        <div className="mt-3 flex items-start justify-between gap-2">
                          <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground/90">
                            Uploaded image
                          </p>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span
                              draggable
                              data-card-drag-handle="true"
                              onClick={(event) => event.stopPropagation()}
                              onPointerDown={(event) => event.stopPropagation()}
                              onMouseDown={(event) => event.stopPropagation()}
                              className="grid h-7 w-5 shrink-0 cursor-grab place-items-center text-muted-foreground transition hover:text-foreground/90 active:cursor-grabbing"
                              title="Drag to reorder"
                              aria-label="Drag to reorder"
                            >
                              <GripVertical className="h-4 w-4" aria-hidden="true" />
                            </span>
                            {!isReadOnlyProject && (
                            <>
                            <button
                              type="button"
                              draggable={false}
                              onClick={(event) => {
                                event.stopPropagation()
                                handleUseImageAsStart(img.storage_path)
                              }}
                              aria-label="Use as Start frame"
                              title="Use as Start frame"
                              className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-accent/30 text-muted-foreground transition hover:border-accent-cool/40 hover:bg-accent-cool/10 hover:text-accent-cool"
                            >
                              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              draggable={false}
                              onClick={(event) => {
                                event.stopPropagation()
                                handleDeleteUserImage(img.id)
                              }}
                              aria-label="Delete image"
                              title="Delete image"
                              className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-accent/30 text-muted-foreground transition hover:border-action-rose/40 hover:bg-action-rose/10 hover:text-action-rose"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            </>
                            )}
                          </div>
                        </div>
                        <div
                          className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground"
                          onClick={(event) => event.stopPropagation()}
                          onPointerDown={(event) => event.stopPropagation()}
                          onMouseDown={(event) => event.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-2">
                            <label htmlFor={`img-dur-${img.id}`}>Duration</label>
                            <div className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-1 text-[11px] font-semibold text-foreground/90">
                              <ImageDurationInput
                                id={`img-dur-${img.id}`}
                                value={img.still_duration_seconds || 3}
                                onCommit={(sec) => updateImageDuration(img.id, sec)}
                              />
                              <span className="text-muted-foreground">s</span>
                            </div>
                          </div>
                          <span>{formatCreatedAt(img.created_at)}</span>
                        </div>
                      </article>
                      {!isLast ? (
                        <div
                          className="flex items-center gap-2 px-1 text-xs text-muted-foreground"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <span className="h-px flex-1 bg-accent" aria-hidden="true" />
                          <TransitionPicker
                            value={transitionId}
                            durationMs={transitions[clip.id]?.durationMs ?? DEFAULT_TRANSITION_DURATION[transitionId] ?? 0}
                            gapCount={displayedClips.length - 1}
                            onSelect={(spec) =>
                              setTransitions((current) => ({ ...current, [clip.id]: spec }))
                            }
                            onApplyToAll={(spec) =>
                              setTransitions((current) =>
                                applyTransitionToAll(
                                  current,
                                  displayedClips.slice(0, -1).map((c) => c.id),
                                  spec,
                                ),
                              )
                            }
                            onReset={() =>
                              setTransitions((current) => ({
                                ...current,
                                [clip.id]: { id: 'cut', durationMs: 0 },
                              }))
                            }
                          />
                          <span className="h-px flex-1 bg-accent" aria-hidden="true" />
                        </div>
                      ) : null}
                    </Fragment>
                  )
                }

                const video = clip.job
                const status = normalizeStatus(video.status)
                const isPreviewSelected = previewVideo?.id === video.id
                const transitionId: TransitionId = transitions[video.id]?.id ?? 'cut'

                return (
                  <Fragment key={video.id}>
                  <article
                    draggable
                    onDragStart={handleCardDragStart(video.id)}
                    onDragOver={handleCardDragOver(video.id)}
                    onDrop={handleCardDrop(video.id)}
                    onDragEnd={handleCardDragEnd}
                    className={`relative w-full min-w-0 cursor-pointer rounded-2xl border p-3 transition hover:border-border hover:bg-accent/55 ${
                      isPreviewSelected ? 'border-border bg-accent/60' : 'border-border bg-accent/35'
                    } ${isDragging ? 'opacity-50' : ''} ${
                      dragOverId === video.id ? 'border-accent-cool ring-1 ring-accent-cool/70' : ''
                    }`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Preview ${video.input_prompt}`}
                    onClick={() => setPreviewVideoId(video.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setPreviewVideoId(video.id)
                      }
                    }}
                  >
                    <div
                      draggable={false}
                      onPointerDown={(event) => event.stopPropagation()}
                      onMouseDown={(event) => event.stopPropagation()}
                      className="relative w-full min-w-0 overflow-hidden rounded-xl border border-border bg-surface-2"
                      style={{ aspectRatio: ratioToCss(getRatioFor(video)) }}
                    >
                      {video.video?.storage_path ? (
                        <PlayableVideo
                          draggable={false}
                          thumbnail
                          className="h-full w-full max-w-full bg-black object-contain"
                          src={getCardVideoSrc(video.id, video.video.storage_path)}
                          poster={video.video.thumbnail_url ?? undefined}
                          controls
                          muted
                          playsInline
                          preload="metadata"
                          onLoadedMetadata={(event) => {
                            const el = event.currentTarget
                            try {
                              if (el.currentTime === 0) {
                                const dur = Number.isFinite(el.duration) ? el.duration : 0
                                el.currentTime = dur > 0 ? Math.min(4, Math.max(0, dur - 0.05)) : 0.05
                              }
                            } catch { /* ignore */ }
                          }}
                        />
                      ) : (
                        <div className="grid h-full w-full place-items-center text-muted-foreground">
                          <Clapperboard className="h-8 w-8" aria-hidden="true" />
                        </div>
                      )}
                      <span
                        className="pointer-events-none absolute left-2 top-2 grid h-6 min-w-6 place-items-center rounded-full bg-surface-2 px-1.5 text-xs font-semibold tabular-nums text-foreground shadow-md ring-1 ring-foreground/15"
                        aria-label={`Card ${index + 1}`}
                      >
                        {index + 1}
                      </span>
                    </div>

                    <div className="mt-3 flex items-start justify-between gap-2">
                      <button
                        type="button"
                        draggable={false}
                        onPointerDown={(event) => event.stopPropagation()}
                        onMouseDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation()
                          if (isReadOnlyProject || video.id.startsWith('merged-')) {
                            setPromptViewer(video.input_prompt)
                          } else {
                            setEditPromptText(video.input_prompt ?? '')
                            setEditPromptJob(video)
                          }
                        }}
                        title={isReadOnlyProject ? video.input_prompt : 'Edit prompt & regenerate'}
                        className="max-h-12 min-w-0 flex-1 cursor-pointer overflow-hidden whitespace-normal break-words text-left text-sm font-medium leading-6 text-foreground/90 transition hover:text-foreground"
                      >
                        {video.input_prompt}
                      </button>
                      <div
                        className="flex shrink-0 flex-wrap items-center justify-end gap-1"
                        onPointerDown={(event) => event.stopPropagation()}
                        onMouseDown={(event) => event.stopPropagation()}
                      >
                        <span
                          draggable
                          data-card-drag-handle="true"
                          onClick={(event) => event.stopPropagation()}
                          className="grid h-7 w-5 shrink-0 cursor-grab place-items-center text-muted-foreground transition hover:text-foreground/90 active:cursor-grabbing"
                          title="Drag to reorder"
                          aria-label="Drag to reorder"
                        >
                          <GripVertical className="h-4 w-4" aria-hidden="true" />
                        </span>
                        {!isReadOnlyProject && (
                        <>
                        {status === 'processing' ? (
                          <LoaderCircle className="mt-1 h-4 w-4 shrink-0 animate-spin text-accent-warm" aria-hidden="true" />
                        ) : status === 'completed' && video.video?.storage_path ? (
                          (() => {
                            const isApproved = approvedIds.has(video.id)
                            return (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  toggleApproved(video.id, video)
                                }}
                                aria-pressed={isApproved}
                                aria-label={isApproved ? 'Remove from library' : 'Save to library'}
                                title={isApproved ? 'Saved in library — click to remove' : 'Save to library'}
                                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition ${
                                  isApproved
                                    ? 'border-action-emerald/40 bg-action-emerald/10 text-action-emerald hover:bg-action-emerald/15'
                                    : 'border-border bg-accent/30 text-muted-foreground hover:border-border hover:text-foreground'
                                }`}
                              >
                                {isApproved ? (
                                  <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </button>
                            )
                          })()
                        ) : null}
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            editAndReuseJob(video)
                          }}
                          aria-label="Edit prompt and regenerate"
                          title="Edit prompt and regenerate"
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-accent/30 text-muted-foreground transition hover:border-action-emerald/40 hover:bg-action-emerald/10 hover:text-action-emerald"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {!video.id.startsWith('merged-') ? (
                          (() => {
                            const isRegenerating = regeneratingIds.has(video.id)
                            const hasFrame = Boolean(video.first_frame_url || video.last_frame_url)
                            const mode: 't2v' | 'i2v' = hasFrame ? 'i2v' : 't2v'
                            const choices = pickerModels.filter((c) => c.supports.includes(mode))
                            const currentModel = video.model_key
                            return (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button
                                    type="button"
                                    disabled={isRegenerating}
                                    onClick={(event) => event.stopPropagation()}
                                    aria-label="Regenerate this card"
                                    title="Regenerate this card — choose provider"
                                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-accent/30 text-muted-foreground transition hover:border-accent-cool/40 hover:bg-accent-cool/10 hover:text-accent-cool disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    <RefreshCw
                                      className={`h-3.5 w-3.5 ${isRegenerating ? 'animate-spin' : ''}`}
                                      aria-hidden="true"
                                    />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-64">
                                  <DropdownMenuLabel>Regenerate with…</DropdownMenuLabel>
                                  <DropdownMenuSeparator />
                                  {choices.length === 0 ? (
                                    <DropdownMenuItem disabled>No compatible provider</DropdownMenuItem>
                                  ) : (
                                    choices.map((choice) => {
                                      const isCurrent = choice.model === currentModel
                                      return (
                                        <DropdownMenuItem
                                          key={choice.id}
                                          onClick={(event) => {
                                            event.stopPropagation()
                                            regenerateCard(video, {
                                              providerKey: choice.providerKey,
                                              requestedModel: choice.model,
                                            })
                                          }}
                                          className="flex flex-col items-start gap-0.5"
                                        >
                                          <span className="text-sm">
                                            {choice.label}
                                            {isCurrent ? (
                                              <span className="ml-1 text-[10px] text-action-emerald">(Current)</span>
                                            ) : null}
                                          </span>
                                          <span className="text-[11px] text-muted-foreground">{choice.description}</span>
                                        </DropdownMenuItem>
                                      )
                                    })
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )
                          })()
                        ) : null}
                        {(video.video?.storage_path || editedClips[video.id]?.url) ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              setTrimmingJobId(video.id)
                            }}
                            aria-label="Trim clip"
                            title="Trim clip"
                            className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-accent/30 text-muted-foreground transition hover:border-accent-warm/40 hover:bg-accent-warm/10 hover:text-accent-warm"
                          >
                            <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        ) : null}
                        {(video.video?.storage_path || editedClips[video.id]?.url) ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              setV2vJobId(video.id)
                            }}
                            aria-label="Video-to-Video Editing"
                            title="Video-to-Video Editing (AI prompt)"
                            className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-rose-400/40 bg-rose-500/15 text-action-rose transition hover:border-action-rose/60 hover:bg-rose-500/30 hover:text-action-rose-strong"
                          >
                            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            deleteCard(video.id)
                          }}
                          aria-label="Delete card"
                          title="Delete card"
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-accent/30 text-muted-foreground transition hover:border-action-rose/40 hover:bg-action-rose/10 hover:text-action-rose"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        </>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-2">
                        <span className={`h-1.5 w-1.5 rounded-full ${getStatusDotClassName(video.status)}`} />
                        {formatStatusLabel(video.status)}
                        {(status === 'processing' || status === 'pending') ? (
                          <LiveJobProgress job={video}>
                            {(pct) => (pct !== null ? <span className="tabular-nums text-accent-warm">{pct}%</span> : null)}
                          </LiveJobProgress>
                        ) : null}
                      </span>
                      <span>{formatCreatedAt(video.created_at)}</span>
                    </div>
                    {(status === 'processing' || status === 'pending') ? (
                      <LiveJobProgress job={video}>
                        {(livePct) => {
                          const pct = livePct ?? 0
                          return (
                            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-accent">
                              <div className="h-full rounded-full bg-amber-300 transition-all duration-500" style={{ width: `${pct}%` }} />
                            </div>
                          )
                        }}
                      </LiveJobProgress>
                    ) : null}
                  </article>
                  {!isLast ? (
                    <div
                      className="flex items-center gap-2 px-1 text-xs text-muted-foreground"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <span className="h-px flex-1 bg-accent" aria-hidden="true" />
                      <TransitionPicker
                        value={transitionId}
                        durationMs={transitions[video.id]?.durationMs ?? DEFAULT_TRANSITION_DURATION[transitionId] ?? 0}
                        gapCount={displayedClips.length - 1}
                        onSelect={(spec) =>
                          setTransitions((current) => ({ ...current, [video.id]: spec }))
                        }
                        onApplyToAll={(spec) =>
                          setTransitions((current) =>
                            applyTransitionToAll(
                              current,
                              displayedClips.slice(0, -1).map((c) => c.id),
                              spec,
                            ),
                          )
                        }
                        onReset={() =>
                          setTransitions((current) => ({
                            ...current,
                            [video.id]: { id: 'cut', durationMs: 0 },
                          }))
                        }
                      />
                      <span className="h-px flex-1 bg-accent" aria-hidden="true" />
                    </div>
                  ) : null}
                  </Fragment>
                )
              })}
            </div>
          ) : (
            <div className="grid h-full place-items-center rounded-2xl border border-dashed border-border px-5 text-center">
              <div>
                <Film className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-foreground/80">No renders yet</p>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">New video generations will collect here.</p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Left library panel — only opens via the Library icon. Shows approved videos. */}
      <button
        type="button"
        aria-label="Close library"
        className={`fixed inset-0 z-20 bg-black/35 transition lg:bg-transparent ${
          isApprovedPanelOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setIsApprovedPanelOpen(false)}
      />

      <aside
        ref={previewLeftSidebarRef}
        className={`fixed bottom-3 left-3 top-3 z-40 flex w-[min(24rem,calc(100vw-1.5rem))] flex-col rounded-[22px] border border-border bg-card p-3 shadow-[0_22px_70px_rgba(0,0,0,0.4)] backdrop-blur-xl transition duration-300 sm:bottom-5 sm:left-16 sm:top-5 sm:w-96 lg:w-[26rem] xl:w-[30rem] 2xl:w-[34rem] ${
          isApprovedPanelOpen
            ? 'pointer-events-auto visible translate-x-0 opacity-100'
            : 'pointer-events-none invisible -translate-x-[calc(100%+1.25rem)] opacity-0'
        }`}
        aria-label="Library"
        aria-hidden={!isApprovedPanelOpen}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border pb-3 pt-12 sm:pt-14">
          <div className="inline-flex items-center gap-2">
            <Library className="h-4 w-4 text-action-emerald" aria-hidden="true" />
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Library</p>
            <span className="grid h-5 min-w-5 place-items-center rounded-full border border-border bg-accent/40 px-1.5 text-[11px] font-semibold text-foreground/80">
              {libraryItems.length}
            </span>
          </div>
          <button
            type="button"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-border hover:bg-accent/60 hover:text-foreground"
            aria-label="Close library"
            onClick={() => setIsApprovedPanelOpen(false)}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4">
          <p className="text-xs font-medium text-muted-foreground">Saved videos</p>
          <h2 className="text-sm font-semibold text-foreground">Your library</h2>
          <input
            type="search"
            value={libraryQuery}
            onChange={(e) => setLibraryQuery(e.target.value)}
            placeholder="Search by name or date…"
            aria-label="Search your library"
            className="mt-2 h-8 w-full rounded-full border border-border bg-surface-2 px-3 text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-emerald/50"
          />
        </div>

        <div className="mt-3 flex-1 overflow-y-auto pr-1">
          {(() => {
            const renderCard = (video: JobDetail, variant: 'final' | 'draft') => {
              const isPreviewSelected = previewVideo?.id === video.id
              // For drafts, resolve the real preview from the snapshot maps so
              // a stale/empty entry.video never shows a blank card. New finals
              // persist their own poster (video.thumbnail_url) so the card shows
              // a real preview even if the heavy merged file later disappears.
              const display: LibraryCardPreviewAsset | null =
                variant === 'draft'
                  ? resolveDraftLibraryPreview(
                      video.id,
                      draftSourceJobs[video.id] ?? [],
                      draftSourceImages[video.id] ?? [],
                      video,
                    )
                  : video.video?.storage_path
                    ? { kind: 'video', video: video.video }
                    : null
              const selectMode = variant === 'final' ? finalSelectMode : draftSelectMode
              const isChecked = (variant === 'final' ? selectedFinalIds : selectedDraftIds).has(video.id)
              // Status-only theming: Draft = soft yellow, Final Film = soft green.
              // Kept subtle to stay coherent with the dark theme; the existing
              // DRAFT / Saved text badges remain the accessible, non-color cue.
              const variantTheme =
                variant === 'draft'
                  ? {
                      base: 'border-amber-300/25 bg-amber-300/[0.05]',
                      hover: 'hover:border-accent-warm/40 hover:bg-amber-300/[0.09]',
                    }
                  : {
                      base: 'border-action-emerald/25 bg-action-emerald/[0.05]',
                      hover: 'hover:border-action-emerald/40 hover:bg-action-emerald/[0.09]',
                    }
              return (
                <article
                  key={video.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-2.5 transition ${variantTheme.hover} ${
                    selectMode && isChecked
                      ? 'border-action-rose/40 bg-action-rose/[0.06]'
                      : isPreviewSelected ? 'border-action-emerald/30 bg-action-emerald/[0.04]' : variantTheme.base
                  }`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Preview ${video.input_prompt}`}
                  onClick={() => {
                    if (selectMode) toggleSelectId(variant, video.id)
                    else openLibraryEntry(video)
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      if (selectMode) toggleSelectId(variant, video.id)
                      else openLibraryEntry(video)
                    }
                  }}
                >
                  {selectMode ? (
                    <button
                      type="button"
                      onClick={(event) => { event.stopPropagation(); toggleSelectId(variant, video.id) }}
                      aria-label={isChecked ? 'Deselect' : 'Select'}
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${
                        isChecked ? 'border-action-rose/60 bg-action-rose/20 text-action-rose' : 'border-border text-muted-foreground'
                      }`}
                    >
                      {isChecked ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                    </button>
                  ) : null}
                  <LibraryCardPreview
                    preview={display}
                    videoSrc={
                      display?.kind === 'video'
                        ? getCardVideoSrc(video.id, display.video.storage_path)
                        : undefined
                    }
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 min-w-0 flex-1 text-xs font-medium leading-5 text-foreground/90">
                        {video.input_prompt}
                      </p>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {variant === 'final' && video.video?.storage_path ? (
                          <>
                          <DropdownMenu>
                             <DropdownMenuTrigger asChild>
                               <button
                                 type="button"
                                 disabled={downloadingId === video.id}
                                 onClick={(event) => event.stopPropagation()}
                                 aria-label="Download video"
                                 title="Download"
                                 className="grid h-8 min-w-8 shrink-0 place-items-center rounded-full border border-action-emerald/20 px-1.5 text-action-emerald/70 transition hover:border-action-emerald/50 hover:bg-action-emerald/10 hover:text-action-emerald disabled:opacity-60"
                               >
                                 {downloadingId === video.id ? (
                                   downloadProgress !== null ? (
                                     <span className="text-[9px] font-semibold tabular-nums text-action-emerald">{downloadProgress}%</span>
                                   ) : (
                                     <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                                   )
                                 ) : (
                                   <Download className="h-4 w-4" aria-hidden="true" />
                                 )}
                               </button>
                             </DropdownMenuTrigger>
                             <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
                               <DropdownMenuLabel>Download as</DropdownMenuLabel>
                               <DropdownMenuSeparator />
                               <DropdownMenuItem
                                 onClick={(event) => {
                                   event.stopPropagation()
                                   void downloadAsMp4(video.id, video.video!.storage_path, 'final-film')
                                 }}
                               >
                                 MP4 (compatible)
                               </DropdownMenuItem>
                               <DropdownMenuItem
                                 onClick={(event) => {
                                   event.stopPropagation()
                                   void downloadDirect(video.id, video.video!.storage_path, 'final-film')
                                 }}
                               >
                                 Original (fast)
                               </DropdownMenuItem>
                             </DropdownMenuContent>
                           </DropdownMenu>
                          </>
                        ) : null}
                        {variant === 'draft' && display?.kind === 'video' && display.video.storage_path ? (
                          <button
                            type="button"
                            disabled={downloadingId === video.id}
                            onClick={(event) => {
                              event.stopPropagation()
                              void downloadAsMp4(video.id, display.video.storage_path, 'draft')
                            }}
                            aria-label="Download draft video"
                            title="Download draft (MP4)"
                            className="grid h-8 min-w-8 shrink-0 place-items-center rounded-full border border-action-emerald/20 px-1.5 text-action-emerald/70 transition hover:border-action-emerald/50 hover:bg-action-emerald/10 hover:text-action-emerald disabled:opacity-60"
                          >
                            {downloadingId === video.id ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <Download className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        ) : null}
                        {(() => {
                          const audio = projectAudio[video.id]
                          const hasAny = Boolean(audio?.music || audio?.voiceover)
                          return (
                            <Popover>
                              <PopoverTrigger asChild>
                                <button
                                  type="button"
                                  onClick={(event) => event.stopPropagation()}
                                  aria-label="Project audio"
                                  title="Music & voiceover"
                                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border transition ${
                                    hasAny
                                      ? 'border-accent-cool/20 text-accent-cool/70 hover:border-accent-cool/50 hover:bg-accent-cool/10 hover:text-accent-cool'
                                      : 'border-border text-muted-foreground hover:border-border hover:text-muted-foreground'
                                  }`}
                                >
                                  <Music2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </PopoverTrigger>
                              <PopoverContent
                                align="end"
                                className="w-72 space-y-3"
                                onClick={(event) => event.stopPropagation()}
                              >
                                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                  Project audio
                                </p>
                                {!hasAny ? (
                                  <p className="text-xs text-muted-foreground">
                                    No music or voiceover for this project.
                                  </p>
                                ) : (
                                  <div className="space-y-3">
                                    {audio?.music ? (
                                      <ProjectAudioTrackRow
                                        id={`music-${video.id}`}
                                        track={audio.music}
                                        accent="sky"
                                        Icon={Music2}
                                        label="Music"
                                        signUrl={signStorageUrl}
                                        onDownload={(id, url, name) => { void downloadAudioFile(id, url, name) }}
                                        downloading={downloadingId === `music-${video.id}`}
                                      />
                                    ) : null}
                                    {audio?.voiceover ? (
                                      <ProjectAudioTrackRow
                                        id={`voice-${video.id}`}
                                        track={audio.voiceover}
                                        accent="amber"
                                        Icon={Mic}
                                        label="Voiceover"
                                        signUrl={signStorageUrl}
                                        onDownload={(id, url, name) => { void downloadAudioFile(id, url, name) }}
                                        downloading={downloadingId === `voice-${video.id}`}
                                      />
                                    ) : null}
                                  </div>
                                )}
                              </PopoverContent>
                            </Popover>
                          )
                        })()}
                        {variant === 'final' && video.video?.storage_path ? (() => {
                          const review = copyrightReviews[video.id]
                          const checking = copyrightChecking.has(video.id)
                          const verdict = review?.verdict
                          const tone = verdict === 'approved'
                            ? { border: 'border-action-emerald/40 bg-action-emerald/10 text-action-emerald', Icon: ShieldCheck, label: 'Content check: Approved' }
                            : verdict === 'rejected'
                              ? { border: 'border-action-rose/40 bg-action-rose/10 text-action-rose', Icon: ShieldX, label: 'Content check: Rejected' }
                              : verdict === 'caution'
                                ? { border: 'border-accent-warm/40 bg-accent-warm/10 text-accent-warm', Icon: ShieldAlert, label: 'Content check: Needs review' }
                                : { border: 'border-action-violet/20 text-action-violet/70 hover:border-action-violet/50 hover:bg-action-violet/10 hover:text-action-violet', Icon: Shield, label: 'Run content check' }
                          const Icon = tone.Icon
                          return (
                            <button
                              type="button"
                              disabled={checking}
                              onClick={(event) => {
                                event.stopPropagation()
                                if (review) {
                                  setCopyrightJob(video)
                                  setCopyrightError(null)
                                  setCopyrightLoading(false)
                                  setCopyrightResult(review)
                                } else {
                                  void runCopyrightCheck(video)
                                }
                              }}
                              aria-label={tone.label}
                              title={tone.label}
                              className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border transition disabled:opacity-70 ${tone.border}`}
                            >
                              {checking ? (
                                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                              ) : (
                                <Icon className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>
                          )
                        })() : null}

                        {variant === 'final' ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              reopenFinalAsDraft(video)
                            }}
                            aria-label="Reopen as new draft"
                            title="Reopen as new draft — copies this film's project into a new draft; the final film stays unchanged"
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-accent-warm/20 text-accent-warm/70 transition hover:border-accent-warm/50 hover:bg-accent-warm/10 hover:text-accent-warm"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            deleteCard(video.id)
                          }}
                          aria-label="Delete card"
                          title="Delete card"
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-action-rose/20 text-action-rose/70 transition hover:border-action-rose/50 hover:bg-action-rose/10 hover:text-action-rose"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      {variant === 'final' ? (
                        <span className="inline-flex items-center gap-1.5">
                          <BookmarkCheck className="h-3 w-3 text-action-emerald" aria-hidden="true" />
                          Saved
                        </span>
                      ) : (() => {
                        const clipCount = (draftSourceJobs[video.id]?.length ?? 0) + (draftSourceImages[video.id]?.length ?? 0)
                        return (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-warm/30 bg-accent-warm/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-warm">
                            Draft{clipCount > 0 ? ` · ${clipCount} clip${clipCount === 1 ? '' : 's'}` : ''}
                          </span>
                        )
                      })()}
                      <span className="tabular-nums">{formatCreatedAt(video.created_at)}</span>
                    </div>
                  </div>
                </article>
              )
            }

            const visibleFinalizedItems = filterLibraryItems(finalizedItems, libraryQuery)
            const visibleDraftItems = filterLibraryItems(draftItems, libraryQuery)

            if (visibleFinalizedItems.length === 0 && visibleDraftItems.length === 0) {
              return (
                <div className="grid h-full place-items-center rounded-2xl border border-dashed border-border px-5 text-center">
                  <div>
                    <Library className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
                    <p className="mt-3 text-sm font-medium text-foreground/80">
                      {libraryQuery.trim() ? 'No videos match your search' : 'No saved videos yet'}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">
                      {libraryQuery.trim()
                        ? 'Try a different name or date.'
                        : 'Approve a render from the right panel to keep it here.'}
                    </p>
                  </div>
                </div>
              )
            }

            return (
              <div className="grid gap-5">
                <section className="grid gap-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Final videos</h3>
                    <span className="grid h-5 min-w-5 place-items-center rounded-full border border-border px-1.5 text-[10px] font-semibold text-foreground/80">
                      {visibleFinalizedItems.length}
                    </span>
                    {visibleFinalizedItems.length > 0 ? (
                      <div className="ml-auto flex items-center gap-1.5">
                        {finalSelectMode ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setSelectedFinalIds((prev) => prev.size === visibleFinalizedItems.length ? new Set() : new Set(visibleFinalizedItems.map((v) => v.id)))}
                              className="rounded-full border border-border px-2 py-1 text-[10px] font-semibold text-foreground/80 transition hover:border-border hover:text-foreground"
                            >
                              {selectedFinalIds.size === visibleFinalizedItems.length ? 'Deselect all' : 'Select all'}
                            </button>
                            <button
                              type="button"
                              disabled={selectedFinalIds.size === 0}
                              onClick={() => void bulkDeleteSelected('final')}
                              className="inline-flex items-center gap-1 rounded-full border border-action-rose/30 bg-action-rose/10 px-2 py-1 text-[10px] font-semibold text-action-rose transition hover:bg-action-rose/20 disabled:opacity-40"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              Delete ({selectedFinalIds.size})
                            </button>
                            <button
                              type="button"
                              onClick={() => { setFinalSelectMode(false); setSelectedFinalIds(new Set()) }}
                              aria-label="Cancel selection"
                              className="grid h-6 w-6 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-border hover:text-foreground"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setFinalSelectMode(true)}
                            aria-label="Select final videos"
                            title="Select multiple to delete"
                            className="grid h-6 w-6 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-border hover:text-foreground"
                          >
                            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ) : null}
                  </div>
                  {visibleFinalizedItems.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border px-3 py-3 text-[11px] text-muted-foreground">
                      No final videos yet. Use Final Film to merge clips.
                    </p>
                  ) : (
                    <div className="grid gap-3">
                      {visibleFinalizedItems.map((v) => renderCard(v, 'final'))}
                    </div>
                  )}
                </section>

                <section className="grid gap-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Drafts</h3>
                    <span className="grid h-5 min-w-5 place-items-center rounded-full border border-border px-1.5 text-[10px] font-semibold text-foreground/80">
                      {visibleDraftItems.length}
                    </span>
                    {visibleDraftItems.length > 0 ? (
                      <div className="ml-auto flex items-center gap-1.5">
                        {draftSelectMode ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setSelectedDraftIds((prev) => prev.size === visibleDraftItems.length ? new Set() : new Set(visibleDraftItems.map((v) => v.id)))}
                              className="rounded-full border border-border px-2 py-1 text-[10px] font-semibold text-foreground/80 transition hover:border-border hover:text-foreground"
                            >
                              {selectedDraftIds.size === visibleDraftItems.length ? 'Deselect all' : 'Select all'}
                            </button>
                            <button
                              type="button"
                              disabled={selectedDraftIds.size === 0}
                              onClick={() => void bulkDeleteSelected('draft')}
                              className="inline-flex items-center gap-1 rounded-full border border-action-rose/30 bg-action-rose/10 px-2 py-1 text-[10px] font-semibold text-action-rose transition hover:bg-action-rose/20 disabled:opacity-40"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              Delete ({selectedDraftIds.size})
                            </button>
                            <button
                              type="button"
                              onClick={() => { setDraftSelectMode(false); setSelectedDraftIds(new Set()) }}
                              aria-label="Cancel selection"
                              className="grid h-6 w-6 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-border hover:text-foreground"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDraftSelectMode(true)}
                            aria-label="Select drafts"
                            title="Select multiple to delete"
                            className="grid h-6 w-6 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-border hover:text-foreground"
                          >
                            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ) : null}
                  </div>
                  {visibleDraftItems.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border px-3 py-3 text-[11px] text-muted-foreground">
                      No drafts. Saved clips that aren't merged yet show here.
                    </p>
                  ) : (
                    <div className="grid gap-3">
                      {visibleDraftItems.map((v) => renderCard(v, 'draft'))}
                    </div>
                  )}
                </section>
              </div>
            )
          })()}
        </div>
      </aside>





      {!isReadOnlyProject && (
      <form
        ref={composerRef}
        className="fixed bottom-4 left-1/2 z-30 grid w-[min(96rem,calc(100vw-2rem))] -translate-x-1/2 gap-3 rounded-[22px] border border-border bg-surface/95 p-3 shadow-[0_22px_70px_rgba(0,0,0,0.48)] backdrop-blur-xl sm:bottom-[clamp(1rem,4.8vh,3.4rem)] sm:w-[min(100rem,calc(100vw-8rem))] sm:p-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (isSubmitting || hasUploadingFiles || isEnhancingPrompt) return
          if (submitConfirmedRef.current) {
            submitConfirmedRef.current = false
            void handleSubmit({ preventDefault: () => {} } as FormEvent<HTMLFormElement>)
            return
          }
          // Money guard (Audit #3): never open the cost confirm for a job
          // that cannot be submitted — an empty prompt with no start frame
          // must not reach a spend prompt. Surface the reason instead.
          if (!canSubmit) {
            setComposerError(blockedReason ?? 'Add a prompt and Start/End frames before rendering.')
            return
          }
          setConfirmCostOpen(true)
        }}
      >
        <div className="flex flex-wrap items-center gap-2" aria-label="Generation mode">
          <div role="tablist" aria-label="Choose generation mode" className="inline-flex rounded-full border border-border bg-muted/60 p-1 text-xs font-semibold">
            <button
              type="button"
              role="tab"
              aria-selected={isTextToVideo}
              onClick={() => {
                setGenerationMode('text-to-video')
                setComposerError(null)
              }}
              className={`rounded-full px-3 py-1.5 transition ${isTextToVideo ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground/90'}`}
            >
              Text to Video
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isTextToVideo}
              onClick={() => {
                setGenerationMode('image-to-video')
                setComposerError(null)
              }}
              className={`rounded-full px-3 py-1.5 transition ${!isTextToVideo ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground/90'}`}
            >
              Image to Video
            </button>
          </div>
          <div role="radiogroup" aria-label="Clip duration" className="inline-flex rounded-full border border-border bg-muted/60 p-1 text-xs font-semibold">
            {([5, 10, 15, 30, 45, 135] as const).map((sec) => {
              const active = durationSeconds === sec
              // Local RTX models (Wan 2.1 / LTX) only support 5/10/15s clips.
              const disabled = selectedModel?.providerKey === 'local' && sec > 15
              return (
                <button
                  key={sec}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={disabled}
                  title={disabled ? 'Local models support up to 15s clips' : undefined}
                  onClick={() => setDurationSeconds(sec)}
                  className={`rounded-full px-3 py-1.5 transition ${active ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground/90'} ${disabled ? 'cursor-not-allowed opacity-30' : ''}`}
                >
                  {sec}s
                </button>
              )
            })}
          </div>

          <div role="radiogroup" aria-label="Aspect ratio" className="inline-flex items-center rounded-full border border-border bg-muted/60 p-1 text-xs font-semibold">
            {([
              { value: '9:16', label: '9:16', hint: 'Reels', icon: RectangleVertical },
              { value: '1:1', label: '1:1', hint: 'Post', icon: Square },
              { value: '16:9', label: '16:9', hint: 'YouTube', icon: RectangleHorizontal },
            ] as const).map((opt) => {
              const active = aspectRatio === opt.value
              const isLocked = lockedRatio !== null && opt.value !== lockedRatio
              const isLockedActive = lockedRatio !== null && opt.value === lockedRatio
              const lockTitle = isLocked
                ? `Locked — this chain is ${lockedRatio}. Start Over to change aspect ratio.`
                : isLockedActive
                  ? `Locked to match the first clip in this chain (${lockedRatio}). Start Over to change.`
                  : `${opt.label} — ${opt.hint}`
              const Icon = opt.icon
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-disabled={isLocked}
                  disabled={isLocked}
                  onClick={() => {
                    if (isLocked) return
                    setAspectRatio(opt.value)
                    if (selectedProduct && canRestageProductStartFrame()) {
                      setUploadTarget('Start')
                      void handleUseImageAsStart(selectedProduct.url, opt.value)
                    }
                  }}
                  title={lockTitle}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition ${
                    active
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:text-foreground/90'
                  } ${isLocked ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''}`}
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  <span>{opt.label}</span>
                  <span className={`text-[10px] uppercase tracking-wide ${active ? 'text-muted-foreground' : 'text-muted-foreground'}`}>{opt.hint}</span>
                  {(isLocked || isLockedActive) ? (
                    <Lock className="h-3 w-3 opacity-70" aria-hidden="true" />
                  ) : null}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={() => setIsReframeOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-gradient-to-br from-sky-400 via-cyan-400 to-teal-400 px-3 text-white shadow-[0_4px_14px_rgba(34,211,238,0.45)] transition hover:from-sky-300 hover:via-cyan-300 hover:to-teal-300 hover:shadow-[0_6px_18px_rgba(34,211,238,0.6)]"
            aria-label="Reframe an image to a target aspect ratio"
            title="Reframe an image (9:16 / 1:1 / 16:9) with Nano Banana"
          >
            <Crop className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-semibold">Reframe</span>
          </button>
          <button
            type="button"
            onClick={() => { setAiDialogMode('frame'); setIsAiImageDialogOpen(true) }}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-gradient-to-br from-fuchsia-500 via-purple-500 to-pink-500 px-3 text-white shadow-[0_4px_14px_rgba(217,70,239,0.45)] transition hover:from-fuchsia-400 hover:via-purple-400 hover:to-pink-400 hover:shadow-[0_6px_18px_rgba(217,70,239,0.6)]"
            aria-label="Generate image with AI"
            title="Generate image with AI (Nano Banana)"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-semibold">AI Image</span>
          </button>

        </div>

        {/* Continuity Mode is automatic for multi-card durations (30s/45s/135s) —
            no visible controls; the system links the cards' content internally. */}






        {!isTextToVideo ? (
          <div id="composer-start-frame" className="flex min-h-11 items-center gap-2 sm:min-h-12 sm:gap-3" aria-label="Prompt path">
            <button
              className="inline-flex h-11 min-w-12 items-center justify-center gap-2 rounded-md border border-border bg-muted/40 px-3 text-xs font-semibold text-foreground/70 transition hover:border-border hover:bg-accent/45 sm:h-12 sm:min-w-[3.25rem]"
              type="button"
              onClick={() => openFileUpload('Start')}
            >
              {startContext}
              {startUploadCount > 0 ? (
                <span className="grid h-4 min-w-4 place-items-center rounded-full bg-amber-300 px-1 text-[10px] text-zinc-950">
                  {startUploadCount}
                </span>
              ) : (
                <FileUp className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              )}
            </button>
            <ChevronsRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <button
              className="inline-flex h-11 min-w-12 items-center justify-center gap-2 rounded-md border border-border bg-muted/40 px-3 text-xs font-semibold text-foreground/70 transition hover:border-border hover:bg-accent/45 sm:h-12 sm:min-w-[3.25rem]"
              type="button"
              onClick={() => openFileUpload('End')}
            >
              {endGoal}
              {endUploadCount > 0 ? (
                <span className="grid h-4 min-w-4 place-items-center rounded-full bg-amber-300 px-1 text-[10px] text-zinc-950">
                  {endUploadCount}
                </span>
              ) : (
                <FileUp className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              )}
            </button>
          </div>
        ) : null}

        <div className="grid gap-3">
          <div className="grid gap-3">
            <label className="sr-only" htmlFor="prompt-input">
              Prompt
            </label>
            <textarea
              id="prompt-input"
              ref={promptInputRef}
              value={promptText}
              onChange={(event) => setPromptText(event.target.value)}
              placeholder="What do you want to forge?"
              rows={2}
              dir="auto"
              className="min-h-20 max-h-40 w-full resize-y overflow-y-auto whitespace-pre-wrap break-words text-justify border-0 bg-transparent py-2 text-[15px] leading-6 text-foreground outline-none placeholder:text-muted-foreground/70"
            />

            {uploadedFiles.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {uploadedFiles.map((file) => {
                  const canPreview = file.status === 'ready' && Boolean(file.url)
                  return (
                    <span
                      key={file.id}
                      className="relative inline-block"
                      title={file.status === 'failed' ? file.error ?? undefined : file.name}
                    >
                      <button
                        type="button"
                        onClick={() => { if (canPreview && file.url) setPreviewImageUrl(file.url) }}
                        disabled={!canPreview}
                        aria-label={canPreview ? `Preview ${file.name}` : file.name}
                        className={`grid h-12 w-12 place-items-center overflow-hidden rounded-md border bg-accent/40 ${
                          file.status === 'failed' ? 'border-rose-400/40' : 'border-border'
                        } ${canPreview ? 'cursor-zoom-in hover:border-border' : 'cursor-default'}`}
                      >
                        {file.status === 'ready' && file.url ? (
                          <img src={file.url} alt="" className="h-full w-full object-cover" />
                        ) : file.status === 'uploading' ? (
                          <LoaderCircle className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
                        ) : (
                          <Paperclip className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full border border-border bg-surface-2 text-foreground/80 shadow transition hover:text-foreground"
                        aria-label={`Remove ${file.name}`}
                        onClick={() => removeUploadedFile(file.id)}
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  )
                })}
              </div>
            ) : null}

            {composerError ? (
              <p className="text-xs leading-5 text-action-rose">{composerError}</p>
            ) : blockedReason && hasComposerInput ? (
              <p className="text-xs leading-5 text-muted-foreground">{blockedReason}</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <span
              title={`Estimated cost for ${durationSeconds}s on ${selectedModel.label}${costEstimate.clips > 1 ? ` (${costEstimate.clips} × ${costEstimate.perClipSec}s clips)` : ''}`}
              className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-full border border-accent-warm/20 bg-amber-300/[0.06] px-3 text-[11px] font-semibold text-accent-warm/90"
            >
              ≈ ${costEstimate.usd.toFixed(2)} · {costEstimate.credits} cr
            </span>
            <Popover open={isModelMenuOpen} onOpenChange={setIsModelMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Choose video model"
                  title={`Model: ${selectedModel.label}`}
                  className="inline-flex h-10 max-w-[14rem] items-center justify-center gap-2 truncate rounded-full border border-border bg-muted/60 px-3 text-xs font-semibold text-foreground/80 transition hover:border-accent-warm/60 hover:bg-accent/50 hover:text-accent-warm"
                >
                  <Cpu className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{selectedModel.label}</span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                side="top"
                align="end"
                className="w-72 border-border bg-card p-2 text-foreground/90 shadow-[0_22px_70px_rgba(0,0,0,0.5)] backdrop-blur-xl"
              >
                {pickerModels.map((choice) => {
                  const needed: 't2v' | 'i2v' = isTextToVideo ? 't2v' : 'i2v'
                  const compatible = choice.supports.includes(needed)
                  const isActive = choice.id === selectedModel.id
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={!compatible}
                      onClick={() => {
                        setSelectedModelId(choice.id)
                        setIsModelMenuOpen(false)
                      }}
                      className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-accent/50 disabled:cursor-not-allowed disabled:opacity-40 ${isActive ? 'bg-accent/50' : ''}`}
                    >
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-accent/40 text-foreground/80">
                        {isActive ? <Check className="h-4 w-4" aria-hidden="true" /> : <Cpu className="h-4 w-4" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold text-foreground">{choice.label}</span>
                          {compatible && choice.badges.map((badge) => (
                            <span
                              key={badge.kind}
                              className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                                badge.kind === 'recommended'
                                  ? 'bg-accent-warm/20 text-accent-warm'
                                  : badge.kind === 'fast'
                                    ? 'bg-accent-cool/15 text-accent-cool'
                                    : badge.kind === 'best-quality'
                                      ? 'bg-violet-400/15 text-action-violet'
                                      : 'bg-emerald-400/15 text-action-emerald'
                              }`}
                            >
                              {badge.label}
                            </span>
                          ))}
                        </span>
                        <span className="block text-xs leading-5 text-muted-foreground">
                          {compatible
                            ? `${choice.description} ${choice.costHint}`
                            : `Not available in ${isTextToVideo ? 'Text to Video' : 'Image to Video'} mode.`}
                        </span>
                      </span>
                    </button>
                  )
                })}
                {selectedModel?.providerKey === 'local' && (
                  <div
                    className={`mt-1 rounded-lg border px-3 py-2 text-xs leading-5 ${
                      localStatusLoading
                        ? 'border-border bg-accent/30 text-muted-foreground'
                        : localStatus?.status === 'configured'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-action-emerald'
                          : 'border-accent-warm/30 bg-accent-warm/10 text-accent-warm'
                    }`}
                  >
                    {localStatusLoading
                      ? 'Checking local video router…'
                      : localStatus?.status === 'configured'
                        ? 'Local video router: connected.'
                        : localStatus?.message ?? 'Local video router is not configured. Add LOCAL_VIDEO_ROUTER_URL or choose a cloud model.'}
                  </div>
                )}
                {selectedModel?.providerKey === 'local' && (
                  <div className="mt-2 rounded-lg border border-border bg-accent/30 p-2">
                    <div className="px-1 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Local prompt planner
                    </div>
                    <div className="grid gap-2">
                      {LOCAL_PLANNER_MODEL_CHOICES.map((choice) => {
                        const active = choice.id === localPlannerModel
                        return (
                          <button
                            key={choice.id}
                            type="button"
                            onClick={() => setLocalPlannerModel(choice.id)}
                            className={`flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-accent/50 ${
                              active ? 'bg-accent/50' : ''
                            }`}
                          >
                            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-muted/60 text-[10px] font-bold text-foreground/90">
                              {active ? '•' : '·'}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold text-foreground">{choice.label}</span>
                              <span className="block text-xs leading-5 text-muted-foreground">{choice.description}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

              </PopoverContent>
            </Popover>

            <button
              type="button"
              onClick={() => setIsProductAdOpen(true)}
              aria-label="Create a product advertising scenario"
              title="Create a product advertising scenario"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 px-4 text-sm font-bold text-zinc-950 shadow-[0_8px_24px_rgba(251,146,60,0.35)] transition hover:from-amber-300 hover:via-orange-300 hover:to-pink-400 hover:shadow-[0_10px_28px_rgba(251,146,60,0.5)]"
            >
              <Heart className="h-5 w-5 animate-heartbeat" aria-hidden="true" />
              Product Ad
            </button>

            <Popover open={contactMenuOpen} onOpenChange={setContactMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Add company contact info as an overlay on the film"
                  title="Add company contact info (address, phone, website) as an overlay on the film"
                  className={`inline-flex h-11 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${
                    contactActive
                      ? 'border-emerald-400/60 bg-emerald-500/10 text-action-emerald-strong'
                      : 'border-border bg-accent/40 text-foreground/90 hover:border-border'
                  }`}
                >
                  <Contact className="h-5 w-5" aria-hidden="true" />
                  <span>Contact</span>
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">Contact overlay</span>
                  <button
                    type="button"
                    onClick={() => updateContact({ website: '', phone: '', address: '' })}
                    className="text-[11px] text-muted-foreground hover:text-action-rose"
                  >
                    Clear
                  </button>
                </div>
                <p className="mb-3 text-xs leading-5 text-muted-foreground">
                  This text is shown as a layer on top of the generated film.
                </p>
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Website</label>
                      <button
                        type="button"
                        onClick={() => updateContact({ websiteEnabled: !contactOverlay.websiteEnabled })}
                        title={contactOverlay.websiteEnabled ? 'Hide on video' : 'Show on video'}
                        className={`grid h-6 w-6 place-items-center rounded-md transition ${contactOverlay.websiteEnabled ? 'text-action-emerald hover:text-action-emerald' : 'text-muted-foreground hover:text-muted-foreground'}`}
                      >
                        {contactOverlay.websiteEnabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <Input
                      value={contactOverlay.website}
                      onChange={(e) => updateContact({ website: e.target.value })}
                      placeholder="www.example.com"
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Phone</label>
                      <button
                        type="button"
                        onClick={() => updateContact({ phoneEnabled: !contactOverlay.phoneEnabled })}
                        title={contactOverlay.phoneEnabled ? 'Hide on video' : 'Show on video'}
                        className={`grid h-6 w-6 place-items-center rounded-md transition ${contactOverlay.phoneEnabled ? 'text-action-emerald hover:text-action-emerald' : 'text-muted-foreground hover:text-muted-foreground'}`}
                      >
                        {contactOverlay.phoneEnabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <Input
                      value={contactOverlay.phone}
                      onChange={(e) => updateContact({ phone: e.target.value })}
                      placeholder="+1 555 000 0000"
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Address</label>
                      <button
                        type="button"
                        onClick={() => updateContact({ addressEnabled: !contactOverlay.addressEnabled })}
                        title={contactOverlay.addressEnabled ? 'Hide on video' : 'Show on video'}
                        className={`grid h-6 w-6 place-items-center rounded-md transition ${contactOverlay.addressEnabled ? 'text-action-emerald hover:text-action-emerald' : 'text-muted-foreground hover:text-muted-foreground'}`}
                      >
                        {contactOverlay.addressEnabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <Input
                      value={contactOverlay.address}
                      onChange={(e) => updateContact({ address: e.target.value })}
                      placeholder="123 Main St, City"
                      className="h-9"
                    />
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Theme</label>
                  <div className="grid grid-cols-3 gap-2">
                    {CONTACT_THEMES.map((theme) => {
                      const active =
                        (contactOverlay.textColor ?? '#ffffff').toLowerCase() === theme.textColor.toLowerCase() &&
                        contactOverlay.fontFamily === theme.fontFamily &&
                        contactOverlay.panelEnabled === theme.panelEnabled &&
                        (contactOverlay.panelColor ?? '#000000').toLowerCase() === theme.panelColor.toLowerCase() &&
                        (contactOverlay.panelOpacity ?? 0.45) === theme.panelOpacity
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => updateContact({
                            textColor: theme.textColor,
                            fontFamily: theme.fontFamily,
                            panelEnabled: theme.panelEnabled,
                            panelColor: theme.panelColor,
                            panelOpacity: theme.panelOpacity,
                          })}
                          className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                            active
                              ? 'border-emerald-400/60 bg-emerald-500/10 text-action-emerald-strong'
                              : 'border-border bg-accent/30 text-foreground/80 hover:border-border'
                          }`}
                          style={{ fontFamily: theme.fontFamily }}
                        >
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-border"
                            style={{ backgroundColor: theme.swatch }}
                          />
                          <span className="truncate">{theme.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>


                <div className="mt-3 space-y-2">
                  <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Logo</label>
                  <div className="flex items-center gap-2">
                    {contactOverlay.logoUrl ? (
                      <img
                        src={contactOverlay.logoUrl}
                        alt="Company logo"
                        className="h-10 w-10 rounded-md border border-border bg-accent/50 object-contain p-0.5"
                      />
                    ) : (
                      <div className="grid h-10 w-10 place-items-center rounded-md border border-dashed border-border bg-accent/30 text-muted-foreground">
                        <ImageIcon className="h-4 w-4" aria-hidden="true" />
                      </div>
                    )}
                    <label className="cursor-pointer rounded-lg border border-border bg-accent/30 px-3 py-1.5 text-xs font-medium text-foreground/90 transition hover:border-border">
                      {contactOverlay.logoUrl ? 'Replace' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => { onContactLogoFile(e.target.files?.[0]); e.currentTarget.value = '' }}
                      />
                    </label>
                    {contactOverlay.logoUrl ? (
                      <button
                        type="button"
                        onClick={() => updateContactLogo('')}
                        className="text-[11px] text-muted-foreground hover:text-action-rose"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                  {contactOverlay.logoUrl ? (
                    <div className="flex items-center justify-between rounded-lg border border-border bg-accent/30 px-3 py-2">
                      <span className="text-xs font-medium text-foreground/90">Show logo on video</span>
                      <Switch
                        checked={contactOverlay.logoEnabled}
                        onCheckedChange={(v) => updateContact({ logoEnabled: v })}
                      />
                    </div>
                  ) : null}
                </div>
                <div className="mt-3 flex items-center justify-between rounded-lg border border-border bg-accent/30 px-3 py-2">
                  <span className="text-xs font-medium text-foreground/90">Show contact text on video</span>
                  <Switch
                    checked={contactOverlay.enabled}
                    onCheckedChange={(v) => updateContact({ enabled: v })}
                  />
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['top', 'center', 'bottom'] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => updateContact({ position: pos, offset: null })}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition ${
                        !contactOverlay.offset && contactOverlay.position === pos
                          ? 'border-emerald-400/60 bg-emerald-500/10 text-action-emerald-strong'
                          : 'border-border bg-accent/30 text-foreground/80 hover:border-border'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">
                    {contactOverlay.offset ? 'Custom position (drag on video)' : 'Tip: drag the overlay on the video'}
                  </span>
                  {contactOverlay.offset ? (
                    <button
                      type="button"
                      onClick={() => updateContact({ offset: null })}
                      className="rounded-md border border-border bg-accent/30 px-2 py-1 font-medium text-foreground/80 transition hover:border-border"
                    >
                      Reset position
                    </button>
                  ) : null}
                </div>
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground/90">Size</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{Math.round((contactOverlay.scale ?? 1) * 100)}%</span>
                      {(contactOverlay.scale ?? 1) !== 1 ? (
                        <button
                          type="button"
                          onClick={() => updateContact({ scale: 1 })}
                          className="rounded-md border border-border bg-accent/30 px-2 py-1 font-medium text-foreground/80 transition hover:border-border"
                        >
                          Reset
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <Slider
                    value={[contactOverlay.scale ?? 1]}
                    min={0.5}
                    max={2}
                    step={0.05}
                    onValueChange={(v) => updateContact({ scale: v[0] })}
                  />
                </div>

                <div className="mt-3 space-y-2 rounded-lg border border-border bg-accent/40 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-foreground/90">Background layer</span>
                    <Switch
                      checked={contactOverlay.panelEnabled}
                      onCheckedChange={(v) => updateContact({ panelEnabled: v })}
                    />
                  </div>
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    The shaded layer behind contact text. Logo-only mode stays transparent.
                  </p>
                  {contactOverlay.panelEnabled ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-foreground/80">Color</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={contactOverlay.panelColor ?? '#000000'}
                            onChange={(e) => updateContact({ panelColor: e.target.value })}
                            className="h-7 w-10 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
                            aria-label="Background color"
                          />
                          {(contactOverlay.panelColor ?? '#000000').toLowerCase() !== '#000000' ? (
                            <button
                              type="button"
                              onClick={() => updateContact({ panelColor: '#000000' })}
                              className="rounded-md border border-border bg-accent/30 px-2 py-1 text-[11px] font-medium text-foreground/80 transition hover:border-border"
                            >
                              Reset
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-foreground/80">Opacity</span>
                          <span className="text-muted-foreground">{Math.round((contactOverlay.panelOpacity ?? 0.45) * 100)}%</span>
                        </div>
                        <Slider
                          value={[contactOverlay.panelOpacity ?? 0.45]}
                          min={0}
                          max={1}
                          step={0.05}
                          onValueChange={(v) => updateContact({ panelOpacity: v[0] })}
                        />
                      </div>
                    </>
                  ) : null}
                </div>
              </PopoverContent>
            </Popover>




            <Popover
              open={characterMenuOpen}
              onOpenChange={(open) => {
                setCharacterMenuOpen(open)
                if (open) void loadCharacterList()
              }}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Manage project character"
                  title="Choose, create, or upload a project character"
                  className={`inline-flex h-11 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${
                    selectedCharacter
                      ? 'border-action-violet/60 bg-fuchsia-500/10 text-action-violet-strong'
                      : 'border-border bg-accent/40 text-foreground/90 hover:border-border'
                  }`}
                >
                  {selectedCharacter ? (
                    <>
                      <img
                        src={selectedCharacter.url}
                        alt="Character"
                        className="h-6 w-6 rounded-full object-cover"
                      />
                      <span>Character</span>
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label="Remove character"
                        title="Remove character"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setSelectedCharacter(null)
                          updateContinuity({ characterRef: null })
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            e.stopPropagation()
                            setSelectedCharacter(null)
                            updateContinuity({ characterRef: null })
                          }
                        }}
                        className="ml-0.5 grid h-5 w-5 place-items-center rounded-full text-action-violet/80 transition hover:bg-fuchsia-500/20 hover:text-action-violet-strong"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </>
                  ) : (
                    <>
                      <UserRound className="h-5 w-5" aria-hidden="true" />
                      <span>Character</span>
                    </>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-72 p-2">
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-foreground/80">Project character</span>
                  {selectedCharacter ? (
                    <button
                      type="button"
                      onClick={() => { setSelectedCharacter(null); updateContinuity({ characterRef: null }); setCharacterMenuOpen(false) }}
                      className="text-[11px] text-muted-foreground hover:text-action-rose"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCharacterMenuOpen(false)
                    setIsCharacterSheetOpen(true)
                  }}
                  className="mb-2 flex w-full items-center gap-2 rounded-lg border border-action-violet/40 bg-fuchsia-500/10 px-3 py-2 text-left text-xs font-semibold text-action-violet-strong transition hover:border-action-violet/70 hover:bg-fuchsia-500/15"
                >
                  <Drama className="h-4 w-4" aria-hidden="true" />
                  <span>Create or upload character</span>
                </button>
                {characterListLoading ? (
                  <div className="flex items-center justify-center py-6 text-muted-foreground">
                    <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
                  </div>
                ) : characterList.length === 0 ? (
                  <div className="px-1 py-4 text-center text-xs text-muted-foreground">
                    No characters yet. Create or upload one above.
                  </div>
                ) : (
                  <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto p-1">
                    {characterList.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => { setSelectedCharacter(c); updateContinuity({ characterRef: c }); setCharacterMenuOpen(false) }}
                        className={`group relative aspect-square overflow-hidden rounded-lg border transition ${
                          selectedCharacter?.id === c.id
                            ? 'border-action-violet'
                            : 'border-border hover:border-border'
                        }`}
                        title={c.title ?? 'Character'}
                      >
                        <img src={c.url} alt={c.title ?? 'Character'} className="h-full w-full object-cover" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
                {selectedCharacter ? (
                  <div className="mt-2 border-t border-border px-1 pt-2">
                    <p className="mb-1 text-[11px] font-medium text-muted-foreground">
                      Start-frame view (baked from the sheet)
                    </p>
                    <div className="grid grid-cols-4 gap-1">
                      {(['auto', 'front', 'side', 'back'] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setCharacterView(v)}
                          className={`rounded-md border px-1.5 py-1 text-[11px] capitalize transition ${
                            characterView === v
                              ? 'border-action-violet/70 bg-fuchsia-500/10 text-action-violet'
                              : 'border-border bg-accent/30 text-foreground/80 hover:border-border'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      A clean single-view frame is generated from the Character Sheet so the
                      character stays consistent (Image-to-Video).
                    </p>
                  </div>
                ) : null}
              </PopoverContent>
            </Popover>

            {selectedProduct ? (
              <div className="inline-flex h-11 items-center gap-2 rounded-full border border-accent-warm/60 bg-accent-warm/10 px-3 text-sm font-semibold text-accent-warm">
                <UserImageView
                  src={selectedProduct.url}
                  alt="Product"
                  className="h-6 w-6 rounded-md object-cover"
                  loading="eager"
                />
                <span className="max-w-[9rem] truncate" title={selectedProduct.title ?? 'Product'}>
                  {selectedProduct.title || 'Product'}
                </span>
                <button
                  type="button"
                  onClick={() => { setProductMenuOpen(true); void loadProductImages() }}
                  className="rounded-full border border-accent-warm/50 px-2 py-0.5 text-[11px] font-semibold transition hover:bg-accent-warm/20"
                >
                  Change
                </button>
                <button
                  type="button"
                  onClick={() => clearProductFromCurrentProject()}
                  className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-muted-foreground transition hover:text-action-rose"
                >
                  Clear
                </button>
              </div>
            ) : (
              <button
                type="button"
                aria-label="Pin a product for this project"
                title="Pin the product so it stays identical in every card"
                onClick={() => { setProductMenuOpen(true); void loadProductImages() }}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-accent/40 px-4 text-sm font-semibold text-foreground/90 transition hover:border-border"
              >
                <Package className="h-5 w-5" aria-hidden="true" />
                <span>Add product</span>
              </button>
            )}

            <ChooseProductDialog
              open={productMenuOpen}
              onOpenChange={(open) => {
                setProductMenuOpen(open)
                if (open) void loadProductImages()
              }}
              categories={availableProductPickerCategories}
              activeCategory={productPickerCategory}
              onCategoryChange={setProductPickerCategory}
              status={
                archiveLoading && archiveProductGroups.length === 0 ? (
                  <div className="flex items-center justify-center py-10 text-muted-foreground">
                    <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
                  </div>
                ) : archiveProductGroups.length === 0 ? (
                  <div className="py-10 text-center text-sm text-muted-foreground">
                    No products yet. Add one in Product AD.
                  </div>
                ) : null
              }
            >
              {visibleArchiveProductGroups.map((group) => {
                const primary = group.photos[0]
                const urls = approvedProductViewUrls(
                  primary?.storage_path,
                  group.photos.map((photo) => photo.storage_path),
                )
                const product: ProjectProduct | null = primary && urls.length > 0
                  ? {
                      id: group.id,
                      url: urls[0],
                      urls,
                      category: productIdentityCategory(group),
                      title: group.name,
                      description: primary.description ?? null,
                    }
                  : null
                return (
                  <button
                    key={group.id}
                    type="button"
                    disabled={!product}
                    onClick={() => {
                      if (!product) return
                      assignProductToCurrentProject(product)
                      setProductMenuOpen(false)
                      if (canRestageProductStartFrame()) {
                        setUploadTarget('Start')
                        void handleUseImageAsStart(product.url, aspectRatio)
                      }
                    }}
                    className={`group overflow-hidden rounded-lg border text-left transition ${
                      selectedProduct?.id === group.id
                        ? 'border-amber-400'
                        : 'border-border hover:border-border'
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                    title={group.name}
                  >
                    <div className={`grid aspect-[4/3] gap-0.5 bg-accent/30 ${urls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      {urls.slice(0, 4).map((url, index) => (
                        <UserImageView
                          key={`${group.id}:${url}`}
                          src={url}
                          alt={index === 0 ? group.name : `${group.name} angle ${index + 1}`}
                          className="h-full min-h-0 w-full object-cover"
                          loading="lazy"
                        />
                      ))}
                    </div>
                    <div className="px-2 py-1.5">
                      <div className="truncate text-[11px] font-medium text-foreground/90">{group.name}</div>
                      <div className="text-[10px] text-muted-foreground">{urls.length} view{urls.length === 1 ? '' : 's'}</div>
                    </div>
                  </button>
                )
              })}
            </ChooseProductDialog>






            <PromptOptimizerPopover
              open={isPromptMenuOpen}
              onOpenChange={setIsPromptMenuOpen}
              initialPrompt={promptText}
              durationSeconds={durationSeconds}
              disabled={isSubmitting}
              optimizing={isEnhancingPrompt}
              onOptimize={runEnhancePrompt}
            />

            <button
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-foreground text-background transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
              type="submit"
              disabled={isSubmitting || hasUploadingFiles || isEnhancingPrompt || isPlanningPrompt}
              aria-label="Generate video"
            >
              {isSubmitting ? (
                <LoaderCircle className="h-5 w-5 animate-spin stroke-[2.2]" aria-hidden="true" />
              ) : (
                <ArrowRight className="h-5 w-5 stroke-[2.2]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </form>
      )}


      {isReadOnlyProject && (
        <div className="fixed bottom-4 left-1/2 z-30 flex w-[min(96rem,calc(100vw-2rem))] -translate-x-1/2 items-center justify-center gap-2 rounded-[22px] border border-border bg-surface/95 p-4 text-center text-xs text-muted-foreground shadow-[0_22px_70px_rgba(0,0,0,0.48)] backdrop-blur-xl sm:bottom-[clamp(1rem,4.8vh,3.4rem)] sm:w-[min(96rem,calc(100vw-56rem))]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>This final video is read-only. Use Start over to create a new project.</span>
          {(() => {
            const finalVideo = selectedProjectId
              ? mergedEntries.find((v) => v.id === selectedProjectId)
              : undefined
            if (!finalVideo) return null
            return (
              <button
                type="button"
                onClick={() => reopenFinalAsDraft(finalVideo)}
                className="ml-2 shrink-0 rounded-full border border-border bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
              >
                Reopen as new draft
              </button>
            )
          })()}
        </div>
      )}

      <Dialog open={!!previewImageUrl} onOpenChange={(o) => { if (!o) setPreviewImageUrl(null) }}>
        <DialogContent className="w-fit max-w-[95vw] border-border bg-card p-3">
          <DialogHeader className="sr-only">
            <DialogTitle>Image preview</DialogTitle>
          </DialogHeader>
          {previewImageUrl ? (
            <img
              src={previewImageUrl}
              alt="Attachment preview"
              className="mx-auto max-h-[80vh] w-auto object-contain"
            />
          ) : null}
        </DialogContent>
      </Dialog>
      <Dialog open={promptViewer !== null} onOpenChange={(o) => { if (!o) setPromptViewer(null) }}>
        <DialogContent className="max-w-2xl border-border bg-card">
          <DialogHeader>
            <DialogTitle>Prompt</DialogTitle>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap break-words text-sm leading-6 text-foreground/90">
            {promptViewer}
          </div>
        </DialogContent>
      </Dialog>




      <Dialog
        open={editPromptJob !== null}
        onOpenChange={(o) => {
          if (!o) {
            setEditPromptJob(null)
            setEditPromptText('')
          }
        }}
      >
        <DialogContent className="max-w-2xl border-border bg-card">
          <DialogHeader>
            <DialogTitle>Edit prompt & regenerate</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Change the prompt and regenerate. The old card is permanently replaced by the new one.
            </DialogDescription>
          </DialogHeader>
          <textarea
            value={editPromptText}
            onChange={(e) => setEditPromptText(e.target.value)}
            rows={8}
            className="w-full resize-y rounded-lg border border-border bg-surface-2/60 p-3 text-sm leading-6 text-foreground outline-none focus:border-accent-cool/40"
            placeholder="Describe what you want to generate…"
          />
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                setEditPromptJob(null)
                setEditPromptText('')
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={
                !editPromptText.trim() ||
                (editPromptJob ? regeneratingIds.has(editPromptJob.id) : true)
              }
              onClick={() => {
                const target = editPromptJob
                if (!target) return
                const nextPrompt = editPromptText.trim()
                setEditPromptJob(null)
                setEditPromptText('')
                regenerateCard(target, { prompt: nextPrompt })
              }}
            >
              Regenerate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={copyrightJob !== null}
        onOpenChange={(o) => {
          if (!o) {
            setCopyrightJob(null)
            setCopyrightResult(null)
            setCopyrightError(null)
            setCopyrightLoading(false)
            setCopyrightLang('')
            setCopyrightTranslations({})
          }
        }}
      >
        <DialogContent className="max-w-lg border-border bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-action-violet" aria-hidden="true" />
              Copyright check
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              An AI review of the final video and its music/voiceover for copyright risk.
            </DialogDescription>
          </DialogHeader>

          {copyrightResult && !copyrightLoading && !copyrightError ? (
            <div className="flex items-center justify-end gap-2 pb-1">
              {copyrightTranslating ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin text-action-violet" aria-hidden="true" />
              ) : null}
              <Languages className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              <select
                value={copyrightLang}
                onChange={(e) => {
                  const next = e.target.value
                  setCopyrightLang(next)
                  if (next) void translateCopyrightResult(next)
                }}
                disabled={copyrightTranslating}
                className="h-8 rounded-md border border-border bg-accent/40 px-2 text-xs text-foreground/90 outline-none focus:border-action-violet/40"
              >
                {COPYRIGHT_LANGS.map((l) => (
                  <option key={l.value} value={l.value} className="bg-card">
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {copyrightLoading ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <LoaderCircle className="h-7 w-7 animate-spin text-action-violet" aria-hidden="true" />
              <p className="text-sm text-foreground/80">Analyzing video and music…</p>
              <p className="text-xs text-muted-foreground">This can take up to a minute.</p>
            </div>
          ) : copyrightError ? (
            <div className="space-y-3 py-2">
              <p className="text-sm text-action-rose">{copyrightError}</p>
              <Button
                variant="outline"
                className="border-border"
                onClick={() => { if (copyrightJob) void runCopyrightCheck(copyrightJob) }}
              >
                Try again
              </Button>
            </div>
          ) : copyrightResult ? (
            (() => {
              const tone = (status: string | undefined) =>
                status === 'approved'
                  ? { text: 'text-action-emerald', bg: 'bg-action-emerald/10 border-action-emerald/30', Icon: ShieldCheck, label: 'Approved' }
                  : status === 'rejected'
                    ? { text: 'text-action-rose', bg: 'bg-action-rose/10 border-action-rose/30', Icon: ShieldX, label: 'Rejected' }
                    : status === 'not_provided'
                      ? { text: 'text-muted-foreground', bg: 'bg-accent/50 border-border', Icon: Shield, label: 'Not provided' }
                      : { text: 'text-accent-warm', bg: 'bg-accent-warm/10 border-accent-warm/30', Icon: ShieldAlert, label: 'Caution' }
              const Section = ({ title, section }: { title: string; section?: CopyrightSection }) => {
                const t = tone(section?.status)
                return (
                  <div className={`rounded-xl border p-3 ${t.bg}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-foreground/80">{title}</span>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${t.text}`}>
                        <t.Icon className="h-3.5 w-3.5" aria-hidden="true" /> {t.label}
                      </span>
                    </div>
                    {section?.reason ? (
                      <p className="mt-2 text-xs leading-5 text-foreground/80">{section.reason}</p>
                    ) : null}
                    {section?.risks && section.risks.length > 0 ? (
                      <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-muted-foreground">
                        {section.risks.map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    ) : null}
                  </div>
                )
              }
              const display = (copyrightLang && copyrightTranslations[copyrightLang]) || copyrightResult
              const isRtl = COPYRIGHT_LANGS.find((l) => l.value === copyrightLang)?.rtl ?? false
              const overall = tone(display.verdict)
              return (
                <div className="space-y-3" dir={isRtl ? 'rtl' : 'ltr'}>
                  <div className={`flex items-center gap-3 rounded-xl border p-3 ${overall.bg}`}>
                    <overall.Icon className={`h-6 w-6 shrink-0 ${overall.text}`} aria-hidden="true" />
                    <div>
                      <p className={`text-sm font-semibold ${overall.text}`}>{overall.label}</p>
                      {display.summary ? (
                        <p className="text-xs leading-5 text-foreground/80">{display.summary}</p>
                      ) : null}
                    </div>
                  </div>
                  <Section title="Video" section={display.video} />
                  <Section title="Music & voiceover" section={display.music} />
                  <p className="text-[11px] leading-5 text-muted-foreground">
                    This is an AI-based estimate, not legal advice or definitive song matching.
                  </p>
                </div>
              )
            })()
          ) : null}
        </DialogContent>
      </Dialog>




      <Dialog open={confirmCostOpen} onOpenChange={setConfirmCostOpen}>
        <DialogContent className="max-w-md border-border bg-card text-foreground">
          <DialogHeader>
            <DialogTitle>Confirm generation cost</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Review the estimated cost before generating. Credits are deducted only if generation succeeds.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5 rounded-lg border border-border bg-surface-2 p-4 text-sm">
            <div className="flex items-start justify-between gap-4">
              <span className="shrink-0 text-muted-foreground">Making</span>
              <span className="text-right font-semibold">
                {isTextToVideo ? 'Text to Video' : 'Image to Video'}
                {promptText.trim()
                  ? <> — &ldquo;{promptText.trim().length > 80 ? `${promptText.trim().slice(0, 80)}…` : promptText.trim()}&rdquo;</>
                  : null}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Model</span>
              <span className="font-semibold">{selectedModel.label}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Duration</span>
              <span className="font-semibold">
                {costEstimate.clips > 1
                  ? `${costEstimate.clips} × ${costEstimate.perClipSec}s = ${durationSeconds}s`
                  : `${durationSeconds}s`}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Per clip</span>
              <span className="font-semibold">
                ${costEstimate.perClipUsd.toFixed(2)} ({Math.round(costEstimate.perClipUsd * 100)} cr)
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between border-t border-border pt-2.5">
              <span className="text-foreground/80">Estimated total</span>
              <span className="text-base font-bold text-accent-warm">
                ≈ ${costEstimate.usd.toFixed(2)} · {costEstimate.credits} credits
              </span>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <button
              type="button"
              onClick={() => setConfirmCostOpen(false)}
              className="inline-flex h-9 items-center justify-center rounded-full border border-border px-4 text-xs font-semibold text-foreground/90 hover:bg-accent/50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmCostOpen(false)
                submitConfirmedRef.current = true
                if (composerRef.current) composerRef.current.requestSubmit()
              }}
              className="inline-flex h-9 items-center justify-center rounded-full bg-amber-300 px-4 text-xs font-bold text-zinc-950 hover:bg-amber-200"
            >
              Generate (${costEstimate.usd.toFixed(2)})
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
