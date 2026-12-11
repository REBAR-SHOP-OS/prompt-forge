import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const dashboardSource = readFileSync(
  resolve(process.cwd(), 'src/modules/generator-ui/pages/DashboardPage.tsx'),
  'utf8',
)
const aiImageSource = readFileSync(
  resolve(process.cwd(), 'src/modules/generator-ui/components/AiImageDialog.tsx'),
  'utf8',
)
const voiceoverSource = readFileSync(
  resolve(process.cwd(), 'src/modules/generator-ui/components/VoiceoverDialog.tsx'),
  'utf8',
)

function section(source: string, startMarker: string, endMarker: string): string {
  const start = source.indexOf(startMarker)
  const end = source.indexOf(endMarker, start + startMarker.length)
  if (start < 0 || end < 0) throw new Error(`Could not find source section: ${startMarker}`)
  return source.slice(start, end)
}

describe('FIX ALL build — money guards (Audit #3/#4/#15)', () => {
  it('never opens the cost confirm for an unsubmittable job', () => {
    const form = section(dashboardSource, 'onSubmit={(e) => {', 'aria-label="Generation mode"')
    const guardAt = form.indexOf('if (!canSubmit)')
    const confirmAt = form.indexOf('setConfirmCostOpen(true)')
    expect(guardAt).toBeGreaterThan(-1)
    expect(confirmAt).toBeGreaterThan(guardAt)
  })

  it('has no "don\'t ask again" bypass left anywhere', () => {
    expect(dashboardSource).not.toContain('dontAskCost')
    expect(dashboardSource).not.toContain('skip-cost-confirm')
    expect(dashboardSource).not.toContain('ask again this session')
  })

  it('shows a cost note on the AI Image and Voiceover generates (Audit #4)', () => {
    expect(aiImageSource).toContain('AI_IMAGE_COST_NOTE')
    expect(voiceoverSource).toContain('VOICEOVER_COST_NOTE')
  })
})

describe('FIX ALL build — credit balance chip (Audit #2)', () => {
  it('renders the balance chip in the studio top bar', () => {
    expect(dashboardSource).toContain('<CreditBalanceChip onOpenAccountCenter={() => setIsAccountCenterOpen(true)} />')
  })
})

describe('FIX ALL build — duplicate-to-edit (Audit #8)', () => {
  const reopen = section(dashboardSource, 'function reopenFinalAsDraft', 'const restoreDraftAudio')

  it('guards a missing snapshot with a plain message instead of an empty project', () => {
    expect(reopen).toContain('has no saved project snapshot')
  })

  it('always mints a fresh draft id for the copy', () => {
    expect(reopen).toContain('const draftId = `draft-${secureRandomId()}`')
  })

  it('never removes the final film or its approvals', () => {
    expect(reopen).not.toContain('setMergedEntries')
    expect(reopen).not.toContain('setApprovedIds')
    expect(reopen).not.toContain('It will move back to Drafts')
  })

  it('surfaces the action in the read-only loaded-film view', () => {
    const banner = section(dashboardSource, '{isReadOnlyProject && (', 'previewImageUrl} onOpenChange')
    expect(banner).toContain('Reopen as new draft')
    expect(banner).toContain('reopenFinalAsDraft(finalVideo)')
  })
})
