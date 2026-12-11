import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Sparkles, Wand2, RefreshCw, Check, X, Brush, Eraser, ImagePlus, Download, Palette, Package, Clapperboard, ShieldCheck, ShieldAlert, Languages } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { supabase } from '@/integrations/supabase/client'
import { normalizeImageAspect } from '@/modules/generator-ui/lib/normalizeImageAspect'
import { AI_IMAGE_COST_NOTE } from '@/modules/generator-ui/lib/generationCostNotes'
import { proxiedVideoUrl } from '@/modules/generator-ui/lib/proxiedVideoUrl'
import { chooseDriveImages, getDrivePickerConfig, prepareDrivePicker } from '@/modules/generator-ui/lib/googleDriveReference'

import themeMinimalist from '@/assets/theme-previews/minimalist.jpg'
import themeDarkMoody from '@/assets/theme-previews/dark-moody.jpg'
import themeCinematic from '@/assets/theme-previews/cinematic.jpg'
import themeEditorial from '@/assets/theme-previews/editorial.jpg'
import themeLuxury from '@/assets/theme-previews/luxury.jpg'
import themeCorporate from '@/assets/theme-previews/corporate.jpg'
import themePopArt from '@/assets/theme-previews/pop-art.jpg'
import themeVintage from '@/assets/theme-previews/vintage.jpg'
import themeNeon from '@/assets/theme-previews/neon.jpg'
import themeEarthy from '@/assets/theme-previews/earthy.jpg'
import themeBlackWhite from '@/assets/theme-previews/black-white.jpg'
import themeMetallic from '@/assets/theme-previews/metallic.jpg'
import themeGlassmorphism from '@/assets/theme-previews/glassmorphism.jpg'
import themePastel from '@/assets/theme-previews/pastel.jpg'
import themeIndustrialGrunge from '@/assets/theme-previews/industrial-grunge.jpg'
import themeGoldenHour from '@/assets/theme-previews/golden-hour.jpg'
import themeStudioGradient from '@/assets/theme-previews/studio-gradient.jpg'
import themeNatureFresh from '@/assets/theme-previews/nature-fresh.jpg'
import themeTechFuturistic from '@/assets/theme-previews/tech-futuristic.jpg'
import themeBoldTypographic from '@/assets/theme-previews/bold-typographic.jpg'
import themeWarmMinimal from '@/assets/theme-previews/warm-minimal.jpg'
import themeDramaticSpotlight from '@/assets/theme-previews/dramatic-spotlight.jpg'

type ThemeOption = { id: string; enLabel: string; descriptor: string; image: string }

const THEME_OPTIONS: ThemeOption[] = [
  { id: 'minimalist', enLabel: 'Minimalist Studio', descriptor: 'minimalist studio style, clean seamless background, lots of negative space, soft even studio lighting, premium product look', image: themeMinimalist },
  { id: 'dark-moody', enLabel: 'Dark & Moody', descriptor: 'dark moody atmosphere, dramatic low-key lighting, deep shadows, single rim light, luxurious mysterious mood', image: themeDarkMoody },
  { id: 'cinematic', enLabel: 'Cinematic', descriptor: 'cinematic film look, anamorphic widescreen feel, dramatic teal and orange color grading, atmospheric haze, film-still quality', image: themeCinematic },
  { id: 'editorial', enLabel: 'Editorial / Magazine', descriptor: 'magazine editorial layout, refined high-fashion photography, elegant composition, premium glossy print look', image: themeEditorial },
  { id: 'luxury', enLabel: 'Luxury / Premium', descriptor: 'luxury premium aesthetic, gold accents, marble surfaces, soft glamorous lighting, opulent high-end look', image: themeLuxury },
  { id: 'corporate', enLabel: 'Corporate Clean', descriptor: 'corporate clean style, bright crisp professional commercial lighting, polished modern business aesthetic', image: themeCorporate },
  { id: 'pop-art', enLabel: 'Vibrant Pop', descriptor: 'vibrant pop-art style, bold saturated colors, high contrast, playful energetic backdrop, punchy advertising look', image: themePopArt },
  { id: 'vintage', enLabel: 'Vintage / Retro', descriptor: 'vintage retro aesthetic, faded warm film tones, nostalgic grain, muted amber palette', image: themeVintage },
  { id: 'neon', enLabel: 'Neon / Cyberpunk', descriptor: 'neon cyberpunk style, vibrant neon glow, pink and cyan luminous accents, dark futuristic background, reflective wet surface', image: themeNeon },
  { id: 'earthy', enLabel: 'Earthy / Organic', descriptor: 'earthy organic style, natural stone and linen, dried botanicals, warm natural light, sustainable aesthetic', image: themeEarthy },
  { id: 'black-white', enLabel: 'Monochrome (B&W)', descriptor: 'black and white, high-contrast grayscale, dramatic monochrome studio lighting, fine art photography', image: themeBlackWhite },
  { id: 'metallic', enLabel: 'Metallic / Chrome', descriptor: 'metallic chrome finish, glossy reflective silver surfaces, studio reflections, sleek futuristic premium look', image: themeMetallic },
  { id: 'glassmorphism', enLabel: 'Glassmorphism', descriptor: 'glassmorphism style, frosted translucent glass, soft blur, light refractions, pastel gradient background, clean modern look', image: themeGlassmorphism },
  { id: 'pastel', enLabel: 'Pastel Soft', descriptor: 'soft pastel palette, gentle muted blush pink, lilac and sky blue tones, airy dreamy diffused light', image: themePastel },
  { id: 'industrial-grunge', enLabel: 'Industrial Grunge', descriptor: 'raw industrial grunge style, exposed concrete and steel, pipes and machinery, gritty workshop, hard directional light, moody utilitarian mood', image: themeIndustrialGrunge },
  { id: 'golden-hour', enLabel: 'Golden Hour', descriptor: 'golden hour aesthetic, warm sunset glow, long soft shadows, backlit rim light, cinematic warmth and amber tones', image: themeGoldenHour },
  { id: 'studio-gradient', enLabel: 'Studio Gradient', descriptor: 'smooth colored gradient studio backdrop, soft spotlight, vibrant modern commercial pop, clean product staging', image: themeStudioGradient },
  { id: 'nature-fresh', enLabel: 'Nature Fresh', descriptor: 'fresh nature style, lush green foliage, water droplets, dewy daylight, clean organic freshness', image: themeNatureFresh },
  { id: 'tech-futuristic', enLabel: 'Tech / Futuristic', descriptor: 'futuristic high-tech style, holographic UI accents, dark glass surfaces, blue luminous glow, sleek sci-fi product feel', image: themeTechFuturistic },
  { id: 'bold-typographic', enLabel: 'Bold Typographic', descriptor: 'bold typographic poster style, strong geometric color blocks, Swiss Bauhaus layout, flat vivid shapes, punchy advertising energy', image: themeBoldTypographic },
  { id: 'warm-minimal', enLabel: 'Warm Minimal', descriptor: 'warm minimal style, beige and sand tones, soft natural shadows, cozy minimalist studio composition', image: themeWarmMinimal },
  { id: 'dramatic-spotlight', enLabel: 'Dramatic Spotlight', descriptor: 'dramatic spotlight style, single hard spotlight, deep black background, theatrical product reveal, strong contrast', image: themeDramaticSpotlight },
]


const USER_IMAGES_BUCKET = 'user-images'

// Strips trailing identifier codes/numbers from a product name so they are not
// baked onto generated images, e.g. "wire_mesh 002" -> "wire mesh",
// "Rebar Stirrup 008" -> "Rebar Stirrup", "Product #12" -> "Product".
function stripProductCode(name: string): string {
  const cleaned = name
    .replace(/[\s_#-]*\d[\d\s_#-]*$/g, '')
    .replace(/[_]+/g, ' ')
    .replace(/[\s#-]+$/g, '')
    .trim()
  return cleaned.length > 0 ? cleaned : name.trim()
}

export type AiImageAspect = '1:1' | '9:16' | '16:9'

export type AiImageSavedRow = {
  id: string
  storage_path: string
  created_at: string
  still_duration_seconds: number
  width?: number | null
  height?: number | null
}

type AiProductOption = {
  id: string
  url: string
  title: string | null
  description?: string | null
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string | null
  defaultAspect: AiImageAspect
  onSaved: (row: AiImageSavedRow) => void
  /** Existing image to preload into the refine editor. */
  initialImageUrl?: string | null
  products?: AiProductOption[]
  productsLoading?: boolean
  onProductsRefresh?: () => Promise<AiProductOption[] | unknown> | AiProductOption[] | unknown
  /** Playable URL of the current project's film opening clip, used to grab its first frame. */
  filmFrameSourceUrl?: string | null
}

type AiReferenceImage = {
  name: string
  dataUrl: string
  isProduct?: boolean
}

const MAX_REFERENCE_IMAGES = 4

const ASPECT_OPTIONS: { value: AiImageAspect; label: string; sub: string; box: string }[] = [
  { value: '1:1', label: '1:1', sub: 'Square', box: 'aspect-square' },
  { value: '9:16', label: '9:16', sub: 'Reels', box: 'aspect-[9/16]' },
  { value: '16:9', label: '16:9', sub: 'YouTube', box: 'aspect-video' },
]

function aspectBoxClass(a: AiImageAspect) {
  return ASPECT_OPTIONS.find((o) => o.value === a)?.box ?? 'aspect-square'
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl)
  return await res.blob()
}

/**
 * Loads a (same-origin / proxied) video URL into an offscreen element, seeks to
 * the first frame, and returns it as a PNG data URL. The URL must be CORS-safe
 * (via the video-proxy) or the canvas readback will throw a SecurityError.
 */
async function captureFirstFrame(url: string): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    const video = document.createElement('video')
    video.crossOrigin = 'anonymous'
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.src = url

    let settled = false
    const cleanup = () => {
      video.removeAttribute('src')
      try { video.load() } catch { /* ignore */ }
    }
    const fail = (msg: string) => {
      if (settled) return
      settled = true
      cleanup()
      reject(new Error(msg))
    }
    const timer = window.setTimeout(() => fail('Timed out reading the film frame.'), 15000)

    const grab = () => {
      if (settled) return
      try {
        const w = video.videoWidth
        const h = video.videoHeight
        if (!w || !h) { fail('The film clip has no readable frame.'); return }
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) { fail('Could not create a drawing surface.'); return }
        ctx.drawImage(video, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/png')
        settled = true
        window.clearTimeout(timer)
        cleanup()
        resolve(dataUrl)
      } catch {
        fail("Couldn't read the film frame (the clip may not allow frame capture).")
      }
    }

    video.onloadeddata = () => {
      try {
        if (video.currentTime === 0) {
          // Nudge to force a decoded frame on browsers that won't paint t=0.
          video.currentTime = 0.001
        } else {
          video.currentTime = 0
        }
      } catch { grab() }
    }
    video.onseeked = grab
    video.onerror = () => fail('Could not load the film clip.')
  })
}

async function fileToDataUrl(file: File): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
        return
      }
      reject(new Error('Failed to read image.'))
    }
    reader.onerror = () => reject(new Error('Failed to read image.'))
    reader.readAsDataURL(file)
  })
}

async function extractFnError(fnErr: unknown, fallback: string): Promise<string> {
  try {
    const ctx = (fnErr as { context?: { json?: () => Promise<unknown>; text?: () => Promise<string> } })?.context
    if (ctx && typeof ctx.json === 'function') {
      const body = await ctx.json() as { error?: string } | null
      if (body?.error) return String(body.error)
    }
    if (ctx && typeof ctx.text === 'function') {
      const txt = await ctx.text()
      try {
        const parsed = JSON.parse(txt) as { error?: string }
        if (parsed?.error) return String(parsed.error)
      } catch { /* noop */ }
      if (txt) return txt
    }
  } catch { /* noop */ }
  if (fnErr instanceof Error && fnErr.message) return fnErr.message
  return fallback
}

type CoverTextInspection = {
  hasText: boolean
  text: string
  language: string
  isAppropriate: boolean
  isAdSuitable: boolean
  reason: string
  suggestions: string[]
}

const GUARDIAN_LANGS: { code: string; label: string }[] = [
  { code: 'en', label: 'English' },
]

export default function AiImageDialog({
  open,

  onOpenChange,
  userId,
  defaultAspect,
  onSaved,
  initialImageUrl = null,
  products = [],
  productsLoading = false,
  onProductsRefresh,
  filmFrameSourceUrl = null,
}: Props) {
  const [aspect, setAspect] = useState<AiImageAspect>(defaultAspect)
  const [prompt, setPrompt] = useState('')
  const [editPrompt, setEditPrompt] = useState('')
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null)
  const [referenceImages, setReferenceImages] = useState<AiReferenceImage[]>([])
  const [refineReferenceImages, setRefineReferenceImages] = useState<AiReferenceImage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isReadingReference, setIsReadingReference] = useState(false)
  const [driveReady, setDriveReady] = useState(false)
  const [isChoosingDrive, setIsChoosingDrive] = useState(false)
  const [driveStatus, setDriveStatus] = useState<string | null>(null)
  const driveOperation = useRef<AbortController | null>(null)
  const driveConfig = getDrivePickerConfig()
  const [error, setError] = useState<string | null>(null)
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null)
  const [themeMenuOpen, setThemeMenuOpen] = useState(false)
  const [productMenuOpen, setProductMenuOpen] = useState(false)
  const [productLoadingId, setProductLoadingId] = useState<string | null>(null)
  const [brokenProductIds, setBrokenProductIds] = useState<Set<string>>(new Set())
  const [isWritingPrompt, setIsWritingPrompt] = useState(false)
  const [promptTextMenuOpen, setPromptTextMenuOpen] = useState(false)
  const [isOptimizingPrompt, setIsOptimizingPrompt] = useState(false)
  const [optimizeError, setOptimizeError] = useState<string | null>(null)
  const [optimizedPrompt, setOptimizedPrompt] = useState<string | null>(null)
  const [taglines, setTaglines] = useState<string[]>([])
  const [isLoadingTaglines, setIsLoadingTaglines] = useState(false)
  const [taglineError, setTaglineError] = useState<string | null>(null)
  const [isGrabbingFrame, setIsGrabbingFrame] = useState(false)

  // Guardian: inspects the on-image text (OCR), judges ad/cover suitability,
  // and can translate the extracted text without replacing the original.
  const [isInspecting, setIsInspecting] = useState(false)
  const [inspection, setInspection] = useState<CoverTextInspection | null>(null)
  const [inspectError, setInspectError] = useState<string | null>(null)
  const [translateLang, setTranslateLang] = useState('fa')
  const [translatedText, setTranslatedText] = useState<string | null>(null)
  const [isTranslating, setIsTranslating] = useState(false)

  // Reset the guardian panel whenever the displayed image changes.
  useEffect(() => {
    setInspection(null)
    setInspectError(null)
    setTranslatedText(null)
  }, [imageDataUrl])


  const [isMaskMode, setIsMaskMode] = useState(false)
  const [brushSize, setBrushSize] = useState(36)
  const [hasMask, setHasMask] = useState(false)
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const referenceInputRef = useRef<HTMLInputElement | null>(null)
  const refineReferenceInputRef = useRef<HTMLInputElement | null>(null)
  const isDrawingRef = useRef(false)
  const referenceReadSession = useRef<{ active: boolean; pending: boolean } | null>(null)

  // File reads belong to this dialog/account/editor session. A late read must
  // never populate a reopened dialog or release a newer session's busy state.
  useEffect(() => {
    const session = { active: open, pending: false }
    referenceReadSession.current = session
    setIsReadingReference(false)
    setIsChoosingDrive(false)
    setDriveStatus(null)
    return () => { session.active = false; driveOperation.current?.abort() }
  }, [open, userId, defaultAspect, initialImageUrl, imageDataUrl])
  const productSignature = products.map((product) => `${product.id}:${product.url}`).join('|')

  useEffect(() => {
    if (open) {
      setAspect(defaultAspect)
      setPrompt('')
      setEditPrompt('')
      setImageDataUrl(initialImageUrl)
      setReferenceImages([])
      setRefineReferenceImages([])
      setError(null)
      setIsLoading(false)
      setIsSaving(false)
      setIsMaskMode(false)
      setHasMask(false)
      setSelectedTheme(null)
      setThemeMenuOpen(false)
      setProductMenuOpen(false)
      setBrokenProductIds(new Set())
      setIsOptimizingPrompt(false)
      setOptimizeError(null)
      setOptimizedPrompt(null)
      if (referenceInputRef.current) {
        referenceInputRef.current.value = ''
      }
      if (refineReferenceInputRef.current) {
        refineReferenceInputRef.current.value = ''
      }
    }
  }, [open, userId, defaultAspect, initialImageUrl])

  useEffect(() => {
    setBrokenProductIds(new Set())
  }, [productSignature])

  useEffect(() => {
    setHasMask(false)
    setIsMaskMode(false)
    const c = maskCanvasRef.current
    if (c) c.getContext('2d')?.clearRect(0, 0, c.width, c.height)
  }, [imageDataUrl])

  function syncCanvasSize() {
    const c = maskCanvasRef.current
    const img = imgRef.current
    if (!c || !img) return
    const w = img.naturalWidth || img.clientWidth
    const h = img.naturalHeight || img.clientHeight
    if (c.width !== w || c.height !== h) {
      const ctx = c.getContext('2d')
      const prev = ctx && c.width > 0 && c.height > 0
        ? ctx.getImageData(0, 0, c.width, c.height)
        : null
      c.width = w
      c.height = h
      if (prev && ctx) ctx.putImageData(prev, 0, 0)
    }
  }

  function pointerToCanvas(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = maskCanvasRef.current
    if (!c) return null
    const rect = c.getBoundingClientRect()
    const sx = c.width / rect.width
    const sy = c.height / rect.height
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy, scale: sx }
  }

  function paintAt(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = maskCanvasRef.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const p = pointerToCanvas(e)
    if (!p) return
    ctx.fillStyle = 'rgba(244, 63, 94, 0.85)'
    ctx.beginPath()
    ctx.arc(p.x, p.y, (brushSize * p.scale) / 2, 0, Math.PI * 2)
    ctx.fill()
    setHasMask(true)
  }

  function handleClearMask() {
    const c = maskCanvasRef.current
    if (!c) return
    c.getContext('2d')?.clearRect(0, 0, c.width, c.height)
    setHasMask(false)
  }

  function handleRemoveReference(index: number) {
    setReferenceImages((prev) => prev.filter((_, i) => i !== index))
    if (referenceInputRef.current) {
      referenceInputRef.current.value = ''
    }
  }

  async function handleReferenceFiles(event: React.ChangeEvent<HTMLInputElement>, refine = false) {
    const files = Array.from(event.currentTarget.files ?? [])
    // Reset synchronously, including failure/cancel paths, so the same file can
    // be selected again. Do not retain a DOM event across the asynchronous read.
    event.currentTarget.value = ''
    const session = referenceReadSession.current
    if (files.length === 0 || !session?.active || session.pending || isLoading || isSaving ||
      productLoadingId || isGrabbingFrame || (refine && isMaskMode)) return

    const imageFiles = files.filter((file) => file.type.startsWith('image/'))
    if (imageFiles.length === 0) {
      setError('Please choose image files.')
      return
    }
    const current = refine ? refineReferenceImages : referenceImages
    const remaining = MAX_REFERENCE_IMAGES - current.length
    if (remaining <= 0) {
      setError(`You can add up to ${MAX_REFERENCE_IMAGES} reference images.`)
      return
    }

    session.pending = true
    setIsReadingReference(true)
    setError(null)
    try {
      const added = await Promise.all(imageFiles.slice(0, remaining).map(async (file) => ({
        name: file.name, dataUrl: await fileToDataUrl(file),
      })))
      if (!session.active || referenceReadSession.current !== session) return
      const update = (previous: AiReferenceImage[]) => [...previous, ...added].slice(0, MAX_REFERENCE_IMAGES)
      if (refine) setRefineReferenceImages(update)
      else setReferenceImages(update)
      if (imageFiles.length > remaining) {
        setError(`Only ${MAX_REFERENCE_IMAGES} reference images are allowed. Extra files were ignored.`)
      }
    } catch (e) {
      if (session.active && referenceReadSession.current === session) {
        setError(e instanceof Error ? e.message : 'Failed to read image.')
      }
    } finally {
      session.pending = false
      if (session.active && referenceReadSession.current === session) setIsReadingReference(false)
    }
  }

  async function handleDriveReference(refine = false) {
    const session = referenceReadSession.current
    const remaining = MAX_REFERENCE_IMAGES - (refine ? refineReferenceImages : referenceImages).length
    if (!driveConfig || !userId || !session?.active || session.pending || remaining <= 0 ||
      isLoading || isSaving || productLoadingId || isGrabbingFrame || (refine && isMaskMode)) return
    const controller = new AbortController()
    driveOperation.current = controller
    session.pending = true
    setIsReadingReference(true)
    setError(null)
    setDriveStatus(null)
    try {
      if (!driveReady) {
        await prepareDrivePicker(controller.signal)
        if (!session.active || referenceReadSession.current !== session) return
        setDriveReady(true)
        setDriveStatus('Google picker loaded. Choose from Drive again to connect and select images.')
        return
      }
      setIsChoosingDrive(true)
      // Called before any await in this branch, so OAuth retains user activation.
      const images = await chooseDriveImages(driveConfig, remaining, controller.signal)
      if (!session.active || referenceReadSession.current !== session || controller.signal.aborted) return
      const update = (previous: AiReferenceImage[]) => [...previous, ...images].slice(0, MAX_REFERENCE_IMAGES)
      if (refine) setRefineReferenceImages(update)
      else setReferenceImages(update)
      if (images.length) setDriveStatus('Drive images added as temporary references. Nothing has been uploaded or generated.')
    } catch (e) {
      if (session.active && referenceReadSession.current === session && !controller.signal.aborted) {
        setError(e instanceof Error ? e.message : 'Drive selection failed.')
      }
    } finally {
      session.pending = false
      if (driveOperation.current === controller) driveOperation.current = null
      if (session.active && referenceReadSession.current === session) {
        setIsReadingReference(false)
        setIsChoosingDrive(false)
      }
    }
  }

  function driveReferenceControl(refine = false) {
    const count = refine ? refineReferenceImages.length : referenceImages.length
    return (
      <span className="inline-flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { void handleDriveReference(refine) }}
          disabled={!driveConfig || !userId || isLoading || isSaving || isReadingReference || Boolean(productLoadingId) || isGrabbingFrame || count >= MAX_REFERENCE_IMAGES || (refine && isMaskMode)}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
          title={driveConfig ? 'Select PNG, JPEG, or WebP files directly in the configured Drive folder' : 'Google Drive is not configured or authorized for this app'}
        >
          Choose from Drive
        </button>
        {!driveConfig && <span className="text-[11px] text-muted-foreground">Drive setup required</span>}
      </span>
    )
  }

  async function handleSelectProduct(product: AiProductOption) {
    if (referenceReadSession.current?.pending) return
    setError(null)
    if (referenceImages.length >= MAX_REFERENCE_IMAGES) {
      setError(`You can add up to ${MAX_REFERENCE_IMAGES} reference images.`)
      return
    }
    if (referenceImages.some((r) => r.dataUrl === product.url || r.name === (product.title ?? product.id))) {
      setProductMenuOpen(false)
      return
    }
    setProductLoadingId(product.id)
    try {
      let currentProduct = product
      let res: Response | null = null
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          res = await fetch(currentProduct.url)
          if (res.ok) break
          throw new Error('Could not load the product image.')
        } catch (fetchErr) {
          if (attempt > 0 || !onProductsRefresh) throw fetchErr
          const refreshed = await onProductsRefresh()
          if (Array.isArray(refreshed)) {
            const fresh = refreshed.find((p) => p && typeof p === 'object' && 'id' in p && p.id === product.id) as AiProductOption | undefined
            if (fresh?.url) {
              currentProduct = { ...currentProduct, ...fresh }
              continue
            }
          }
          throw fetchErr
        }
      }
      if (!res?.ok) throw new Error('Could not load the product image.')
      const blob = await res.blob()
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          if (typeof reader.result === 'string') resolve(reader.result)
          else reject(new Error('Failed to read product image.'))
        }
        reader.onerror = () => reject(new Error('Failed to read product image.'))
        reader.readAsDataURL(blob)
      })
      setReferenceImages((prev) =>
        prev.length >= MAX_REFERENCE_IMAGES
          ? prev
          : [...prev, { name: currentProduct.title || 'Product', dataUrl, isProduct: true }],
      )
      setProductMenuOpen(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add product image.')
    } finally {
      setProductLoadingId(null)
    }
  }

  async function handleUseFilmFrame() {
    if (referenceReadSession.current?.pending) return
    setError(null)
    if (!filmFrameSourceUrl) {
      setError('No film clip available yet. Add a clip to your project first.')
      return
    }
    if (referenceImages.length >= MAX_REFERENCE_IMAGES) {
      setError(`You can add up to ${MAX_REFERENCE_IMAGES} reference images.`)
      return
    }
    setIsGrabbingFrame(true)
    try {
      // Resolve through the same-origin video-proxy so the canvas is not tainted.
      const playUrl = await proxiedVideoUrl(filmFrameSourceUrl)
      const dataUrl = await captureFirstFrame(playUrl)
      setReferenceImages((prev) =>
        prev.length >= MAX_REFERENCE_IMAGES
          ? prev
          : [...prev, { name: 'Film first frame', dataUrl }],
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read the film frame.")
    } finally {
      setIsGrabbingFrame(false)
    }
  }

  function handleProductMenuOpenChange(nextOpen: boolean) {
    setProductMenuOpen(nextOpen)
    if (nextOpen) {
      void onProductsRefresh?.()
    }
  }

  function handleProductThumbError(productId: string) {
    setBrokenProductIds((prev) => {
      if (prev.has(productId)) return prev
      const next = new Set(prev)
      next.add(productId)
      return next
    })
    void onProductsRefresh?.()
  }

  function hasPromptInputs(): boolean {
    const theme = selectedTheme ? THEME_OPTIONS.find((t) => t.id === selectedTheme) : null
    return referenceImages.length > 0 || Boolean(theme) || prompt.trim().length > 0
  }

  // Write a prompt, optionally compositing an exact advertising tagline onto the image.
  async function writePromptInternal(opts: { includeAdCopy: boolean; tagline?: string }) {
    setError(null)
    if (!hasPromptInputs()) {
      setError('Add a reference image, a product, or pick a theme first so I can write a prompt.')
      return
    }
    const theme = selectedTheme ? THEME_OPTIONS.find((t) => t.id === selectedTheme) : null
    setIsWritingPrompt(true)
    try {
      const productRef = referenceImages.find((r) => r.isProduct)
      const { data, error: fnError } = await supabase.functions.invoke('write-image-prompt', {
        body: {
          referenceImages: referenceImages.map((r) => r.dataUrl),
          themeDescriptor: theme?.descriptor ?? '',
          themeLabel: theme?.enLabel ?? '',
          existingPrompt: prompt.trim(),
          includeAdCopy: opts.includeAdCopy,
          tagline: opts.tagline ?? '',
          productName: stripProductCode(productRef?.name ?? ''),
        },
      })
      if (fnError) {
        setError(await extractFnError(fnError, 'Could not write a prompt. Try again.'))
        return
      }
      const written = typeof (data as { prompt?: unknown })?.prompt === 'string'
        ? (data as { prompt: string }).prompt.trim()
        : ''
      if (!written) {
        setError('The AI returned an empty prompt. Try again.')
        return
      }
      setPrompt(written)
      setPromptTextMenuOpen(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not write a prompt.')
    } finally {
      setIsWritingPrompt(false)
    }
  }

  // Optimize the user's typed prompt for image generation: rewrites it clearer
  // and more suitable while preserving language, intent, constraints and key
  // details. Runs only on non-empty text, shows a loading state, disables
  // repeat clicks, replaces the text only on success, and lets the user undo.
  async function optimizePrompt() {
    const current = prompt.trim()
    if (!current || isOptimizingPrompt) return
    setOptimizeError(null)
    setOptimizedPrompt(null)
    setIsOptimizingPrompt(true)
    try {
      const { data, error: fnError } = await supabase.functions.invoke('enhance-prompt', {
        body: { prompt: current },
      })
      if (fnError) {
        setOptimizeError(await extractFnError(fnError, 'Could not optimize the prompt. Try again.'))
        return
      }
      const enhanced =
        typeof (data as { enhancedPrompt?: unknown } | null)?.enhancedPrompt === 'string'
          ? (data as { enhancedPrompt: string }).enhancedPrompt.trim()
          : ''
      if (!enhanced) {
        setOptimizeError('The AI returned an empty prompt. Try again.')
        return
      }
      setOptimizedPrompt(current)
      setPrompt(enhanced)
    } catch (e) {
      setOptimizeError(e instanceof Error ? e.message : 'Could not optimize the prompt. Try again.')
    } finally {
      setIsOptimizingPrompt(false)
    }
  }

  // Restore the text that was in the box before the last successful optimize.
  function undoOptimize() {
    if (optimizedPrompt === null) return
    setPrompt(optimizedPrompt)
    setOptimizedPrompt(null)
    setOptimizeError(null)
  }

  // Fetch a fresh batch of promotional taglines for the "with text" path.
  async function loadTaglines() {
    setTaglineError(null)
    setTaglines([])
    const productRef = referenceImages.find((r) => r.isProduct)
    if (!productRef) {
      setTaglineError('Select a product first to generate taglines.')
      return
    }
    const theme = selectedTheme ? THEME_OPTIONS.find((t) => t.id === selectedTheme) : null
    setIsLoadingTaglines(true)
    try {
      const { data, error: fnError } = await supabase.functions.invoke('write-image-prompt', {
        body: {
          mode: 'taglines',
          referenceImages: referenceImages.map((r) => r.dataUrl),
          themeDescriptor: theme?.descriptor ?? '',
          themeLabel: theme?.enLabel ?? '',
          existingPrompt: prompt.trim(),
          productName: stripProductCode(productRef?.name ?? ''),
        },
      })
      if (fnError) {
        setTaglineError(await extractFnError(fnError, 'Could not generate taglines. Try again.'))
        return
      }
      const list = Array.isArray((data as { taglines?: unknown })?.taglines)
        ? ((data as { taglines: unknown[] }).taglines.filter((t): t is string => typeof t === 'string'))
        : []
      if (list.length === 0) {
        setTaglineError('No taglines returned. Try again.')
        return
      }
      setTaglines(list)
    } catch (e) {
      setTaglineError(e instanceof Error ? e.message : 'Could not generate taglines.')
    } finally {
      setIsLoadingTaglines(false)
    }
  }


  // Guardian: read on-image text + judge ad/cover suitability.
  async function handleInspectCover() {
    if (!imageDataUrl) return
    setInspectError(null)
    setInspection(null)
    setTranslatedText(null)
    setIsInspecting(true)
    try {
      const { data, error: fnError } = await supabase.functions.invoke('inspect-cover-text', {
        body: { image: imageDataUrl },
      })
      if (fnError) {
        setInspectError(await extractFnError(fnError, 'Could not inspect the image. Try again.'))
        return
      }
      setInspection(data as CoverTextInspection)
    } catch (e) {
      setInspectError(e instanceof Error ? e.message : 'Could not inspect the image.')
    } finally {
      setIsInspecting(false)
    }
  }

  // Translate the extracted on-image text without replacing the original.
  async function handleTranslateCoverText() {
    const source = inspection?.text?.trim()
    if (!source) return
    setInspectError(null)
    setIsTranslating(true)
    setTranslatedText(null)
    try {
      const { data, error: fnError } = await supabase.functions.invoke('translate-text', {
        body: { text: source, targetLang: translateLang },
      })
      if (fnError) {
        setInspectError(await extractFnError(fnError, 'Could not translate. Try again.'))
        return
      }
      const translated = typeof (data as { translation?: unknown })?.translation === 'string'
        ? (data as { translation: string }).translation.trim()
        : ''
      setTranslatedText(translated || '—')
    } catch (e) {
      setInspectError(e instanceof Error ? e.message : 'Could not translate.')
    } finally {
      setIsTranslating(false)
    }
  }





  function handleRemoveRefineReference(index: number) {
    setRefineReferenceImages((prev) => prev.filter((_, i) => i !== index))
    if (refineReferenceInputRef.current) {
      refineReferenceInputRef.current.value = ''
    }
  }

  function exportMaskDataUrl(): string | null {
    const c = maskCanvasRef.current
    if (!c || !hasMask) return null
    const out = document.createElement('canvas')
    out.width = c.width
    out.height = c.height
    const octx = out.getContext('2d')
    const ictx = c.getContext('2d')
    if (!octx || !ictx) return null
    const src = ictx.getImageData(0, 0, c.width, c.height)
    const dst = octx.createImageData(c.width, c.height)
    for (let i = 0; i < src.data.length; i += 4) {
      const a = src.data[i + 3]
      if (a > 0) {
        dst.data[i] = 255
        dst.data[i + 1] = 255
        dst.data[i + 2] = 255
        dst.data[i + 3] = 255
      } else {
        dst.data[i + 3] = 0
      }
    }
    octx.putImageData(dst, 0, 0)
    return out.toDataURL('image/png')
  }

  function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })
  }

  async function compositeWithMask(originalUrl: string, editedUrl: string): Promise<string> {
    const maskC = maskCanvasRef.current
    if (!maskC || !hasMask) return editedUrl

    const [orig, edit] = await Promise.all([loadImage(originalUrl), loadImage(editedUrl)])
    const W = Math.max(orig.naturalWidth, edit.naturalWidth)
    const H = Math.max(orig.naturalHeight, edit.naturalHeight)

    const featherPx = Math.max(2, Math.round(W * 0.012))
    const maskScaled = document.createElement('canvas')
    maskScaled.width = W
    maskScaled.height = H
    const mctx = maskScaled.getContext('2d')!
    mctx.filter = `blur(${featherPx}px)`
    mctx.drawImage(maskC, 0, 0, W, H)
    mctx.filter = 'none'

    const editLayer = document.createElement('canvas')
    editLayer.width = W
    editLayer.height = H
    const ectx = editLayer.getContext('2d')!
    ectx.drawImage(edit, 0, 0, W, H)
    ectx.globalCompositeOperation = 'destination-in'
    ectx.drawImage(maskScaled, 0, 0)
    ectx.globalCompositeOperation = 'source-over'

    const out = document.createElement('canvas')
    out.width = W
    out.height = H
    const octx = out.getContext('2d')!
    octx.drawImage(orig, 0, 0, W, H)
    octx.drawImage(editLayer, 0, 0)
    return out.toDataURL('image/png')
  }

  const handleGenerate = async () => {
    if (!prompt.trim() || isLoading || referenceReadSession.current?.pending) return
    setIsLoading(true)
    setError(null)
    try {
      let url: string | undefined

      const themeDescriptor = selectedTheme
        ? THEME_OPTIONS.find((t) => t.id === selectedTheme)?.descriptor
        : null
      const finalPrompt = themeDescriptor
        ? `${prompt.trim()}, ${themeDescriptor}`
        : prompt.trim()

      if (referenceImages.length > 0) {
        const { data, error: fnErr } = await supabase.functions.invoke('ai-image-edit', {
          body: { prompt: finalPrompt, imageUrls: referenceImages.map((r) => r.dataUrl), aspectRatio: aspect },
        })
        if (fnErr) {
          const msg = await extractFnError(fnErr, 'Failed to generate image.')
          throw new Error(msg)
        }
        url = (data as { dataUrl?: string } | null)?.dataUrl
      } else {
        const { data, error: fnErr } = await supabase.functions.invoke('ai-image-generate', {
          body: { prompt: finalPrompt, aspectRatio: aspect },
        })
        if (fnErr) {
          const msg = await extractFnError(fnErr, 'Failed to generate image.')
          throw new Error(msg)
        }
        url = (data as { dataUrl?: string } | null)?.dataUrl
      }

      if (!url) throw new Error('No image returned.')
      const normalized = await normalizeImageAspect(url, aspect)
      setImageDataUrl(normalized)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate image.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRefine = async () => {
    if (!editPrompt.trim() || !imageDataUrl || isLoading || referenceReadSession.current?.pending) return
    setIsLoading(true)
    setError(null)
    try {
      const originalUrl = imageDataUrl
      const maskUrl = exportMaskDataUrl()
      // When a mask is painted, the edit is scoped to the masked region of the
      // original only. Otherwise, send any attached reference images alongside.
      const refUrls = refineReferenceImages.map((r) => r.dataUrl)
      const body = maskUrl
        ? { prompt: editPrompt.trim(), imageUrl: originalUrl, aspectRatio: aspect, maskUrl }
        : { prompt: editPrompt.trim(), imageUrls: [originalUrl, ...refUrls], aspectRatio: aspect }
      const { data, error: fnErr } = await supabase.functions.invoke('ai-image-edit', { body })
      if (fnErr) {
        const msg = await extractFnError(fnErr, 'Failed to edit image.')
        throw new Error(msg)
      }
      const url = (data as { dataUrl?: string } | null)?.dataUrl
      if (!url) throw new Error('No image returned.')
      const normalizedEdit = await normalizeImageAspect(url, aspect)
      const finalUrl = maskUrl ? await compositeWithMask(originalUrl, normalizedEdit) : normalizedEdit
      setImageDataUrl(finalUrl)
      setEditPrompt('')
      setRefineReferenceImages([])
      handleClearMask()
      setIsMaskMode(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to edit image.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUse = async () => {
    if (!imageDataUrl || !userId || isSaving || referenceReadSession.current?.pending) return
    setIsSaving(true)
    setError(null)
    try {
      const blob = await dataUrlToBlob(imageDataUrl)
      const path = `${userId}/ai-${crypto.randomUUID()}.png`
      const up = await supabase.storage
        .from(USER_IMAGES_BUCKET)
        .upload(path, blob, { contentType: blob.type || 'image/png', upsert: false })
      if (up.error) throw up.error
      const { data: pub } = supabase.storage.from(USER_IMAGES_BUCKET).getPublicUrl(path)
      const publicUrl = pub.publicUrl
      const { data: row, error: insErr } = await supabase
        .from('generator_user_images')
        .insert({
          user_id: userId,
          storage_path: publicUrl,
          size_bytes: blob.size,
          mime_type: blob.type || 'image/png',
        })
        .select('id, storage_path, created_at, still_duration_seconds, width, height')
        .single()
      if (insErr) throw insErr
      onSaved(row as AiImageSavedRow)
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save image.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDiscard = () => {
    setImageDataUrl(null)
    setEditPrompt('')
    setRefineReferenceImages([])
    setError(null)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal={!isChoosingDrive}>
      <DialogContent className="max-w-xl" onInteractOutside={(event) => { if (isChoosingDrive) event.preventDefault() }}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent-warm" />
            Generate image with AI
          </DialogTitle>
          <DialogDescription>
            Pick an aspect ratio, describe the image, then optionally refine it with another prompt.
          </DialogDescription>
        </DialogHeader>
        {driveStatus && <p role="status" className="text-xs text-muted-foreground">{driveStatus}</p>}
        {isChoosingDrive && (
          <div className="flex items-center justify-between gap-2 text-xs">
            <span role="status">Choose images in Google Drive. Only selected files are imported.</span>
            <button type="button" className="underline" onClick={() => driveOperation.current?.abort()}>Cancel Drive selection</button>
          </div>
        )}

        {!imageDataUrl ? (
          <div className="space-y-4">
            <div>
              <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Aspect ratio</div>
              <div className="grid grid-cols-3 gap-2">
                {ASPECT_OPTIONS.map((opt) => {
                  const active = aspect === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAspect(opt.value)}
                      className={`rounded-xl border px-3 py-3 text-left transition ${
                        active
                          ? 'border-accent-warm/60 bg-accent-warm/10 text-accent-warm'
                          : 'border-border bg-accent/30 text-foreground/80 hover:border-border hover:bg-accent/60'
                      }`}
                    >
                      <div className="text-sm font-medium">{opt.label}</div>
                      <div className="text-[11px] text-muted-foreground">{opt.sub}</div>
                    </button>
                  )
                })}
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Prompt</div>
              <div className="relative">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="A dark industrial workshop with glowing blue rebar stirrups, cinematic lighting…"
                  rows={5}
                  disabled={isLoading || isOptimizingPrompt}
                  aria-describedby="prompt-optimize-status"
                />
                <TooltipProvider delayDuration={150}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => void optimizePrompt()}
                        disabled={!prompt.trim() || isOptimizingPrompt || isLoading}
                        aria-label="Optimize prompt with AI"
                        title="Optimize prompt with AI"
                        className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface-2/80 text-foreground/80 transition hover:border-border hover:bg-accent/80 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isOptimizingPrompt ? (
                          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Sparkles className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      {isOptimizingPrompt ? 'Optimizing prompt…' : 'Optimize prompt with AI'}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              {optimizeError ? (
                <div
                  id="prompt-optimize-status"
                  role="alert"
                  className="mt-2 flex items-start justify-between gap-3 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
                >
                  <span>{optimizeError}</span>
                  <button
                    type="button"
                    onClick={() => setOptimizeError(null)}
                    className="shrink-0 text-rose-300 transition hover:text-rose-200"
                    aria-label="Dismiss error"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : optimizedPrompt !== null ? (
                <div
                  id="prompt-optimize-status"
                  className="mt-2 flex items-center justify-between gap-3 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200"
                >
                  <span>Prompt optimized.</span>
                  <button
                    type="button"
                    onClick={undoOptimize}
                    disabled={isOptimizingPrompt}
                    className="inline-flex items-center gap-1 rounded border border-border bg-accent/50 px-2 py-0.5 font-medium text-emerald-100 transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    Undo
                  </button>
                </div>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label
                  className={`relative inline-flex items-center gap-2 rounded-full border border-border bg-surface-2/60 px-3 py-1.5 text-xs font-medium text-foreground/90 transition focus-within:ring-2 focus-within:ring-ring ${isLoading || isReadingReference || productLoadingId || isGrabbingFrame || referenceImages.length >= MAX_REFERENCE_IMAGES ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-accent/80 hover:text-foreground'}`}
                  title="Upload reference images"
                >
                  <input
                    ref={referenceInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    aria-label="Upload reference images"
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                    disabled={isLoading || isReadingReference || Boolean(productLoadingId) || isGrabbingFrame || referenceImages.length >= MAX_REFERENCE_IMAGES}
                    onChange={(event) => { void handleReferenceFiles(event) }}
                  />
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>{isReadingReference ? 'Reading image…' : referenceImages.length > 0 ? 'Add image' : 'Upload image'}</span>
                </label>
                {driveReferenceControl()}
                <Popover open={themeMenuOpen} onOpenChange={setThemeMenuOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      disabled={isLoading}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        selectedTheme
                          ? 'border-accent-warm/60 bg-accent-warm/10 text-accent-warm hover:bg-accent-warm/20'
                          : 'border-border bg-surface-2/60 text-foreground/90 hover:border-border hover:bg-accent/80 hover:text-foreground'
                      }`}
                      title="Pick a visual theme"
                    >
                      <Palette className="h-4 w-4" />
                      <span>
                        {selectedTheme
                          ? THEME_OPTIONS.find((t) => t.id === selectedTheme)?.enLabel ?? 'Theme'
                          : 'Pick a theme'}
                      </span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[24rem] p-3">
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-xs font-medium text-foreground/80">Choose a theme</span>
                      {selectedTheme ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTheme(null)
                            setThemeMenuOpen(false)
                          }}
                          className="text-[11px] text-rose-300 hover:text-rose-200"
                        >
                          Clear
                        </button>
                      ) : null}
                    </div>
                    <div className="grid max-h-96 grid-cols-2 gap-3 overflow-y-auto pr-1">
                      {THEME_OPTIONS.map((t) => {
                        const active = selectedTheme === t.id
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setSelectedTheme(t.id)
                              setThemeMenuOpen(false)
                            }}
                            className={`group relative block overflow-hidden rounded-xl border text-left transition ${
                              active
                                ? 'border-amber-300/80 ring-2 ring-amber-300/50'
                                : 'border-border hover:border-border'
                            }`}
                          >
                            <span className="relative block aspect-[4/5] w-full overflow-hidden">
                              <img
                                src={t.image}
                                alt={t.enLabel}
                                loading="lazy"
                                width={512}
                                height={640}
                                className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                              />
                              <span className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                              {active ? (
                                <span className="absolute right-2 top-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-black shadow">
                                  <Check className="h-3.5 w-3.5" />
                                </span>
                              ) : null}
                              <span
                                className={`absolute inset-x-0 bottom-0 truncate px-2.5 pb-2 pt-6 text-xs font-semibold tracking-tight ${
                                  active ? 'text-accent-warm' : 'text-white'
                                }`}
                              >
                                {t.enLabel}
                              </span>
                            </span>
                          </button>
                        )
                      })}
                    </div>

                  </PopoverContent>
                </Popover>
                <Popover open={productMenuOpen} onOpenChange={handleProductMenuOpenChange}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      disabled={isLoading || isReadingReference || referenceImages.length >= MAX_REFERENCE_IMAGES}
                      className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2/60 px-3 py-1.5 text-xs font-medium text-foreground/90 transition hover:border-border hover:bg-accent/80 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                      title="Use one of your saved products as a reference"
                    >
                      <Package className="h-4 w-4" />
                      <span>Select product</span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[22rem] p-3">
                    <div className="mb-2 px-1 text-xs font-medium text-foreground/80">
                      Choose a product
                    </div>
                    {productsLoading && products.length === 0 ? (
                      <div className="flex items-center justify-center py-6 text-muted-foreground">
                        <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
                      </div>
                    ) : products.length === 0 ? (
                      <p className="px-1 py-4 text-center text-[11px] text-muted-foreground">
                        No saved products yet. Add product photos in Storage → Products first.
                      </p>
                    ) : (
                      <div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1">
                        {products.map((p) => {
                          const busy = productLoadingId === p.id
                          return (
                            <button
                              key={p.id}
                              type="button"
                              disabled={busy || productLoadingId !== null}
                              onClick={() => void handleSelectProduct(p)}
                              className="group flex flex-col gap-1.5 rounded-xl border border-border p-1.5 text-left transition hover:border-border hover:bg-accent/50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <span className="relative block h-20 w-full overflow-hidden rounded-lg border border-border bg-surface-2">
                                {brokenProductIds.has(p.id) ? (
                                  <span className="absolute inset-0 grid place-items-center bg-surface-2 text-muted-foreground">
                                    <Package className="h-5 w-5" aria-hidden="true" />
                                  </span>
                                ) : (
                                  <img
                                    src={p.url}
                                    alt={p.title ?? 'Product'}
                                    className="absolute inset-0 h-full w-full object-cover"
                                    onError={() => handleProductThumbError(p.id)}
                                  />
                                )}
                                {busy ? (
                                  <span className="absolute inset-0 flex items-center justify-center bg-black/50">
                                    <LoaderCircle className="h-5 w-5 animate-spin text-white" />
                                  </span>
                                ) : null}
                              </span>
                              <span className="block truncate text-xs font-medium text-foreground/90">
                                {p.title || 'Product'}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </PopoverContent>
                </Popover>
                <button
                  type="button"
                  onClick={() => void handleUseFilmFrame()}
                  disabled={isLoading || isReadingReference || isGrabbingFrame || !filmFrameSourceUrl || referenceImages.length >= MAX_REFERENCE_IMAGES}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2/60 px-3 py-1.5 text-xs font-medium text-foreground/90 transition hover:border-border hover:bg-accent/80 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  title={filmFrameSourceUrl ? "Use the first frame of your film as a reference" : "No film clip available yet"}
                >
                  {isGrabbingFrame ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Clapperboard className="h-4 w-4" />
                  )}
                  <span>{isGrabbingFrame ? 'Reading…' : 'Use film frame'}</span>
                </button>
                <Popover
                  open={promptTextMenuOpen}
                  onOpenChange={(next) => {
                    setPromptTextMenuOpen(next)
                    if (next) {
                      setTaglines([])
                      setTaglineError(null)
                    }
                  }}
                >
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      disabled={isLoading || isReadingReference || isWritingPrompt}
                      className="inline-flex items-center gap-2 rounded-full border border-accent-warm/40 bg-accent-warm/10 px-3 py-1.5 text-xs font-medium text-accent-warm transition hover:border-accent-warm/70 hover:bg-accent-warm/20 disabled:cursor-not-allowed disabled:opacity-50"
                      title="Write a professional prompt from your references & theme"
                    >
                      {isWritingPrompt ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                      ) : (
                        <Wand2 className="h-4 w-4" />
                      )}
                      <span>{isWritingPrompt ? 'Writing…' : 'Write prompt'}</span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-80 space-y-3">
                    <div>
                      <div className="text-sm font-semibold text-foreground">Add text on the image?</div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Choose whether the generated image should include an advertising tagline.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        disabled={isWritingPrompt || isLoadingTaglines}
                        onClick={() => void writePromptInternal({ includeAdCopy: false })}
                      >
                        Without text
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="flex-1"
                        disabled={isWritingPrompt || isLoadingTaglines || !referenceImages.some((r) => r.isProduct)}
                        title={referenceImages.some((r) => r.isProduct) ? undefined : 'Select a product first'}
                        onClick={() => void loadTaglines()}
                      >
                        {isLoadingTaglines ? (
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                        ) : (
                          'With text'
                        )}
                      </Button>
                    </div>
                    {taglineError ? (
                      <p className="text-xs text-red-400">{taglineError}</p>
                    ) : null}
                    {taglines.length > 0 ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-foreground/80">Pick a tagline</span>
                          <button
                            type="button"
                            onClick={() => void loadTaglines()}
                            disabled={isLoadingTaglines || isWritingPrompt}
                            className="inline-flex items-center gap-1 text-xs text-accent-warm hover:text-accent-warm disabled:opacity-50"
                          >
                            <RefreshCw className={`h-3 w-3 ${isLoadingTaglines ? 'animate-spin' : ''}`} />
                            Regenerate
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          {taglines.map((t, i) => (
                            <button
                              key={`${t}-${i}`}
                              type="button"
                              disabled={isWritingPrompt}
                              onClick={() => void writePromptInternal({ includeAdCopy: true, tagline: t })}
                              className="block w-full rounded-lg border border-border bg-accent/30 px-3 py-2 text-left text-xs text-foreground transition hover:border-accent-warm/50 hover:bg-accent-warm/10 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              “{t}”
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </PopoverContent>
                </Popover>
              </div>
              {referenceImages.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {referenceImages.map((ref, index) => (
                    <div
                      key={`${ref.name}-${index}`}
                      className="flex items-center gap-3 rounded-xl border border-border bg-accent/30 px-3 py-2"
                    >
                      <img
                        src={ref.dataUrl}
                        alt="Reference preview"
                        className="h-11 w-11 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm text-foreground">{ref.name}</div>
                        <div className="text-[11px] text-muted-foreground">Using this image as a reference for generation.</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveReference(index)}
                        disabled={isLoading}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent/80 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                        title="Remove reference image"
                      >
                        <X className="h-4 w-4" />
                        <span className="sr-only">Remove reference image</span>
                      </button>
                    </div>
                  ))}
                  <p className="text-[11px] text-muted-foreground">
                    {referenceImages.length} of {MAX_REFERENCE_IMAGES} reference images added.
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-muted-foreground">
                  Add up to {MAX_REFERENCE_IMAGES} reference images if you want the result to follow existing shots, products, or frames.
                </p>
              )}
            </div>
            {error ? (
              <div role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">
                {error}
              </div>
            ) : null}
            <p className="text-[11px] leading-snug text-muted-foreground">{AI_IMAGE_COST_NOTE}</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button onClick={handleGenerate} disabled={!prompt.trim() || isLoading || isReadingReference}>
                {isLoading ? (
                  <>
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    Generating…
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className={`relative w-full overflow-hidden rounded-xl border border-border bg-black ${aspectBoxClass(
                aspect,
              )}`}
            >
              <img
                ref={imgRef}
                src={imageDataUrl}
                alt="Generated"
                className="absolute inset-0 h-full w-full object-contain"
                onLoad={syncCanvasSize}
              />
              <canvas
                ref={maskCanvasRef}
                className={`absolute inset-0 h-full w-full ${isMaskMode ? 'cursor-crosshair touch-none' : 'pointer-events-none'}`}
                style={{ mixBlendMode: 'normal' }}
                onPointerDown={(e) => {
                  if (!isMaskMode) return
                  const img = imgRef.current
                  if (!img || !img.naturalWidth) return
                  ;(e.target as HTMLCanvasElement).setPointerCapture(e.pointerId)
                  isDrawingRef.current = true
                  syncCanvasSize()
                  paintAt(e)
                }}
                onPointerMove={(e) => {
                  if (!isMaskMode || !isDrawingRef.current) return
                  paintAt(e)
                }}
                onPointerUp={() => { isDrawingRef.current = false }}
                onPointerLeave={() => { isDrawingRef.current = false }}
              />
              {isLoading ? (
                <div className="absolute inset-0 grid place-items-center bg-surface-2/80 backdrop-blur-sm">
                  <LoaderCircle className="h-8 w-8 animate-spin text-white" />
                </div>
              ) : null}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">
                  Refine with AI (Nano Banana edit)
                </div>
                <div className="flex items-center gap-2">
                  <label
                    className={`relative inline-flex items-center gap-1.5 rounded-full border border-border bg-accent/40 px-2.5 py-1 text-[11px] font-medium text-foreground/80 transition focus-within:ring-2 focus-within:ring-ring ${isLoading || isSaving || isReadingReference || isMaskMode || refineReferenceImages.length >= MAX_REFERENCE_IMAGES ? 'cursor-not-allowed opacity-40' : 'cursor-pointer hover:bg-accent/80'}`}
                    title={isMaskMode ? 'Exit edit-area mode to add reference images' : 'Add reference images'}
                  >
                    <input
                      ref={refineReferenceInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      aria-label="Add refinement reference images"
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                      disabled={isLoading || isSaving || isReadingReference || isMaskMode || refineReferenceImages.length >= MAX_REFERENCE_IMAGES}
                      onChange={(event) => { void handleReferenceFiles(event, true) }}
                    />
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isReadingReference ? 'Reading image…' : 'Add image'}</span>
                  </label>
                  {driveReferenceControl(true)}
                  <button
                    type="button"
                    disabled={isReadingReference}
                    onClick={() => { setIsMaskMode((m) => !m); requestAnimationFrame(() => syncCanvasSize()) }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      isMaskMode
                        ? 'border-rose-300/50 bg-rose-400/15 text-rose-100'
                        : 'border-border bg-accent/40 text-foreground/80 hover:border-border hover:bg-accent/80'
                    }`}
                    title={isMaskMode ? 'Exit edit-area mode' : 'Mark an area to edit'}
                  >
                    <Brush className="h-3.5 w-3.5" />
                    {isMaskMode ? 'Editing area' : 'Edit area'}
                  </button>
                  {isMaskMode ? (
                    <>
                      <label className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        Size
                        <input
                          type="range"
                          min={8}
                          max={80}
                          step={2}
                          value={brushSize}
                          onChange={(e) => setBrushSize(Number(e.target.value))}
                          className="h-1 w-20 accent-rose-400"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleClearMask}
                        disabled={!hasMask}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-accent/40 px-2 py-1 text-[11px] text-foreground/80 transition hover:border-border hover:bg-accent/80 disabled:opacity-40"
                        title="Clear mask"
                      >
                        <Eraser className="h-3.5 w-3.5" />
                        Clear
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
              <Textarea
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                placeholder={hasMask ? 'Describe the change for the masked area…' : 'Make the lighting warmer, add subtle dust particles…'}
                rows={3}
                disabled={isLoading || isSaving}
              />
              {refineReferenceImages.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {refineReferenceImages.map((ref, index) => (
                    <div
                      key={`${ref.name}-${index}`}
                      className="group relative h-14 w-14 overflow-hidden rounded-lg border border-border"
                      title={ref.name}
                    >
                      <img src={ref.dataUrl} alt="Reference" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveRefineReference(index)}
                        disabled={isLoading || isSaving}
                        className="absolute right-0.5 top-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-surface-2/80 text-foreground/90 transition hover:bg-surface-2 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                        title="Remove reference image"
                      >
                        <X className="h-3 w-3" />
                        <span className="sr-only">Remove reference image</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">
                  {hasMask ? 'Edit applied only inside the painted area.' : 'Tip: paint an area to edit only that region.'}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={handleRefine}
                  disabled={!editPrompt.trim() || isLoading || isSaving || isReadingReference}
                >
                  <Wand2 className="mr-2 h-4 w-4" />
                  Apply edit
                </Button>
              </div>
            </div>

            {error ? (
              <div role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">
                {error}
              </div>
            ) : null}

            {inspectError ? (
              <div role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">
                {inspectError}
              </div>
            ) : null}

            {inspection ? (
              <div className="space-y-3 rounded-xl border border-amber-300/25 bg-amber-300/[0.04] p-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-accent-warm">
                  <ShieldCheck className="h-4 w-4" />
                  Cover text guardian
                </div>

                {inspection.hasText ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          inspection.isAppropriate
                            ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/30'
                            : 'bg-rose-500/15 text-rose-200 border border-rose-400/30'
                        }`}
                      >
                        {inspection.isAppropriate ? <ShieldCheck className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}
                        {inspection.isAppropriate ? 'Appropriate' : 'Inappropriate'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          inspection.isAdSuitable
                            ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/30'
                            : 'bg-amber-500/15 text-accent-warm border border-accent-warm/30'
                        }`}
                      >
                        {inspection.isAdSuitable ? 'Ad / cover suitable' : 'Not cover-suitable'}
                      </span>
                      {inspection.language ? (
                        <span className="inline-flex items-center rounded-full border border-border bg-accent/40 px-2 py-0.5 text-[11px] text-foreground/80">
                          {inspection.language}
                        </span>
                      ) : null}
                    </div>

                    <div>
                      <div className="mb-1 text-[11px] uppercase tracking-wide text-muted-foreground">Text on image</div>
                      <p className="select-text whitespace-pre-wrap rounded-md border border-border bg-surface-2 px-2.5 py-2 text-sm text-foreground">
                        {inspection.text}
                      </p>
                    </div>

                    {inspection.reason ? (
                      <p className="text-xs text-foreground/80">{inspection.reason}</p>
                    ) : null}

                    {inspection.suggestions.length > 0 ? (
                      <div>
                        <div className="mb-1 text-[11px] uppercase tracking-wide text-muted-foreground">Better tagline ideas</div>
                        <ul className="list-disc space-y-0.5 pl-5 text-xs text-foreground/90">
                          {inspection.suggestions.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Languages className="h-3.5 w-3.5 text-muted-foreground" />
                      <select
                        value={translateLang}
                        onChange={(e) => setTranslateLang(e.target.value)}
                        disabled={isTranslating}
                        className="rounded-md border border-border bg-surface-2/60 px-2 py-1 text-xs text-foreground/90 outline-none"
                      >
                        {GUARDIAN_LANGS.map((l) => (
                          <option key={l.code} value={l.code}>{l.label}</option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleTranslateCoverText()}
                        disabled={isTranslating}
                      >
                        {isTranslating ? <LoaderCircle className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                        Translate
                      </Button>
                    </div>

                    {translatedText ? (
                      <div>
                        <div className="mb-1 text-[11px] uppercase tracking-wide text-muted-foreground">Translation</div>
                        <p
                          dir="auto"
                          className="select-text whitespace-pre-wrap rounded-md border border-border bg-surface-2 px-2.5 py-2 text-sm text-foreground"
                        >
                          {translatedText}
                        </p>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <p className="text-xs text-foreground/80">No readable text was found composited on this image.</p>
                )}
              </div>
            ) : null}



            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDiscard}
                  disabled={isLoading || isSaving}
                >
                  <X className="mr-2 h-4 w-4" />
                  Discard
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleGenerate}
                  disabled={isLoading || isSaving || isReadingReference || !prompt.trim()}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Regenerate
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    if (!imageDataUrl) return
                    try {
                      const blob = await dataUrlToBlob(imageDataUrl)
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = `ai-image-${Date.now()}.png`
                      document.body.appendChild(a)
                      a.click()
                      a.remove()
                      URL.revokeObjectURL(url)
                    } catch {
                      window.open(imageDataUrl, '_blank', 'noopener,noreferrer')
                    }
                  }}
                  disabled={!imageDataUrl || isLoading || isSaving}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleInspectCover()}
                  disabled={!imageDataUrl || isLoading || isSaving || isInspecting}
                  title="Guardian: read the on-image text, translate it, and check it is appropriate for a cover"
                >
                  {isInspecting ? (
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="mr-2 h-4 w-4" />
                  )}
                  {isInspecting ? 'Checking…' : 'Guardian'}
                </Button>
              </div>
              <Button onClick={handleUse} disabled={isLoading || isSaving || isReadingReference || !userId}>
                {isSaving ? (
                  <>
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Use this image
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
