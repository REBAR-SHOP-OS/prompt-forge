import { describe, expect, it } from 'vitest'
import { finalFilmAutoName, filterLibraryItems, libraryItemMatchesQuery } from './libraryNaming'

describe('finalFilmAutoName (Audit #17)', () => {
  it('includes date, product, and clip count', () => {
    const name = finalFilmAutoName({
      createdAt: new Date(2026, 11, 5, 12, 0, 0),
      productName: 'Rebar Stirrup',
      clipCount: 3,
    })
    expect(name).toContain('Dec 5, 2026')
    expect(name).toContain('Rebar Stirrup')
    expect(name).toContain('3 clips')
    expect(name).not.toBe('Final Film (3 clips)')
  })

  it('omits the product segment when no product is pinned', () => {
    const name = finalFilmAutoName({ createdAt: new Date(2026, 11, 5), productName: null, clipCount: 1 })
    expect(name).toContain('1 clip')
    expect(name).not.toContain('·  ·')
  })
})

describe('library search (Audit #17)', () => {
  const items = [
    { input_prompt: 'Final Film — Dec 5, 2026 · Rebar Stirrup · 3 clips', created_at: '2026-12-05T17:00:00.000Z' },
    { input_prompt: 'close-up textured rebar', created_at: '2026-11-20T15:00:00.000Z' },
  ]

  it('matches by name fragment, case-insensitively', () => {
    expect(filterLibraryItems(items, 'stirrup')).toHaveLength(1)
    expect(filterLibraryItems(items, 'TEXTURED')).toHaveLength(1)
  })

  it('matches by display date and by ISO date', () => {
    expect(libraryItemMatchesQuery(items[0], 'dec 5')).toBe(true)
    expect(libraryItemMatchesQuery(items[0], '2026-12')).toBe(true)
    expect(libraryItemMatchesQuery(items[1], 'dec 5')).toBe(false)
  })

  it('empty query returns everything', () => {
    expect(filterLibraryItems(items, '  ')).toHaveLength(2)
  })
})
