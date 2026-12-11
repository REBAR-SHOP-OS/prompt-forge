import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const dashboardSource = readFileSync(
  resolve(process.cwd(), 'src/modules/generator-ui/pages/DashboardPage.tsx'),
  'utf8',
)

function section(startMarker: string, endMarker: string): string {
  const start = dashboardSource.indexOf(startMarker)
  const end = dashboardSource.indexOf(endMarker, start + startMarker.length)
  if (start < 0 || end < 0) throw new Error(`Could not find source section: ${startMarker}`)
  return dashboardSource.slice(start, end)
}

describe('Dashboard cover lifecycle and soundtrack contract', () => {
  it('copies the cover into the reopened draft and keeps it on the final (duplicate-to-edit, Audit #8)', () => {
    const reopen = section('function reopenFinalAsDraft', 'const restoreDraftAudio')
    expect(reopen).toContain('copyCoverBetweenScopes(prev, finalId, draftId)')
    expect(reopen).toContain('copyCoverDurationBetweenScopes(prev, finalId, draftId)')
    // The final film itself is never removed by reopening.
    expect(reopen).not.toContain('setMergedEntries')
  })

  it('moves the draft cover onto the Final Film lifecycle id before resetting the workspace', () => {
    const merge = section('async function handleMergeAllVideos()', 'function resetWorkspace')
    expect(merge).toContain('moveCoverBetweenScopes(prev, coverScopeKey, mergedId)')
    expect(merge).toContain('moveCoverDurationBetweenScopes(prev, coverScopeKey, mergedId)')
  })

  it('seeds Use film frame from the first playable video in Final Film render order', () => {
    // Render order is displayedClips' rule (oldest first, then manual drag order);
    // handleMergeAllVideos documents that it applies the same rule.
    const merge = section('async function handleMergeAllVideos()', 'function resetWorkspace')
    expect(merge).toContain('Apply the same ordering rule as displayedClips')
    const cover = section('const coverFilmFrameUrl', 'type PreviewItem')
    expect(cover).toContain('for (const clip of displayedClips)')
    expect(cover).toContain("clip.kind === 'video' && clip.job.video?.storage_path")
    expect(cover).toContain('}, [displayedClips])')
    // Declared after displayedClips (no temporal-dead-zone access).
    expect(dashboardSource.indexOf('const displayedClips = useMemo'))
      .toBeLessThan(dashboardSource.indexOf('const coverFilmFrameUrl'))
  })

  it('sorts selected-project clips chronologically before applying a persisted manual order', () => {
    const display = section('const displayedClips = useMemo', 'type PreviewItem')
    const chronologicalSort = display.indexOf('const chronoAsc = items.sort')

    expect(chronologicalSort).toBeGreaterThan(-1)
    expect(display).not.toContain('if (selectedProjectId) {\n      return items')
    expect(display).toContain('if (!effectiveManualOrder) return chronoAsc')
    expect(display).toContain('for (const id of effectiveManualOrder)')

    const merge = section('async function handleMergeAllVideos()', 'function resetWorkspace')
    expect(merge).not.toContain('if (selectedProjectId) {\n      eligibleClips = [...baseClips]')
    expect(merge).toContain('let eligibleClips: UnifiedClip[] = chronoAsc')
  })

  it('persists scoped drag order in a synced per-user map, appends new cards, and only starts dragging from a handle', () => {
    const ordering = section('const manualOrderScope', '// Stable key for the current generation chain')
    // Single per-user map key so the library sync layer tracks it across devices.
    expect(ordering).toContain('manual-card-order:${userId}`')
    expect(ordering).toContain('map[manualOrderScope] = manualOrder')
    expect(ordering).toContain('readManualOrderMap(manualOrderStoreKey)')

    const dragHandlers = section('const handleCardDragStart', '// Unified clip list')
    expect(dragHandlers).toContain("target.closest('[data-card-drag-handle=\"true\"]')")
    expect(dragHandlers).toContain('setDragOverId(targetId)')

    const display = section('const displayedClips = useMemo', 'type PreviewItem')
    expect(display).toContain('next.push(id)')
    expect(display).toContain('setManualOrder(next)')

    const cards = section('{displayedClips.map((clip, index)', '{/* Left library panel')
    expect(cards).toContain('data-card-drag-handle="true"')
    expect(cards).not.toContain('draggable={!isReadOnlyProject}')
    expect(cards).toContain("dragOverId === clip.id ? 'border-accent-cool")
    expect(cards).toContain("dragOverId === video.id ? 'border-accent-cool")
  })

  it('keeps a finalized project cover when Start Over leaves a read-only Final view', () => {
    const reset = section('function resetWorkspace', 'async function handleStartOver')
    expect(reset).toContain('if (scopeKey && !isReadOnlyProject) {')
  })

  it('shifts music and voiceover after the cover that was actually rendered', () => {
    const merge = section('async function handleMergeAllVideos()', 'function resetWorkspace')
    expect(merge).toContain('let renderedCoverDuration = 0')
    expect(merge).toContain('renderedCoverDuration = currentCoverDuration')
    expect(merge).toContain('shiftAudioTimelineAfterCover(musicTimeline, renderedCoverDuration)')
    expect(merge).toContain('shiftAudioTimelineAfterCover(voiceoverTimeline, renderedCoverDuration)')
    expect(merge).toContain('timelineStartSec: shiftedMusicTimeline.timelineStartSec')
    expect(merge).toContain('timelineStartSec: shiftedVoiceoverTimeline.timelineStartSec')
  })
})
