// Library naming + search (Audit #17).
//
// Before this, every merged film was saved as "Final Film (N clips)" — 75
// identical names, no search, no filter. New finals get a real auto-name
// (date · product · clip count); the search filter matches names and dates
// so the library stays usable at scale. Existing entries keep their stored
// names (nothing is renamed behind the user's back).

export function finalFilmAutoName(input: {
  createdAt: Date
  productName?: string | null
  clipCount: number
}): string {
  const date = input.createdAt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  const clips = `${input.clipCount} clip${input.clipCount === 1 ? '' : 's'}`
  const product = input.productName?.trim()
  return product
    ? `Final Film — ${date} · ${product} · ${clips}`
    : `Final Film — ${date} · ${clips}`
}

export interface LibrarySearchableItem {
  input_prompt: string
  created_at?: string | null
  updated_at?: string | null
}

/** Case-insensitive match over the item's name and its created date (both
 *  the ISO form and the en-US display form, so "dec 5" and "2026-12" hit). */
export function libraryItemMatchesQuery(item: LibrarySearchableItem, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  if (item.input_prompt.toLowerCase().includes(q)) return true
  const stamp = item.created_at ?? item.updated_at
  if (stamp) {
    if (stamp.toLowerCase().includes(q)) return true
    const d = new Date(stamp)
    if (!Number.isNaN(d.getTime())) {
      const display = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toLowerCase()
      if (display.includes(q)) return true
    }
  }
  return false
}

export function filterLibraryItems<T extends LibrarySearchableItem>(items: T[], query: string): T[] {
  if (!query.trim()) return items
  return items.filter((item) => libraryItemMatchesQuery(item, query))
}
