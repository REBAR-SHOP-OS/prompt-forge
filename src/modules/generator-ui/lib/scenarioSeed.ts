// Calendar scenario seed (Audit #19).
//
// Before this, calendar scenarios were generic ("A cinematic scene about
// X") with no business context — the Make Full Film wizard honoured the
// business profile, the calendar did not. The seed now carries the user's
// saved business profile (business info, phone, address) so occasion films
// come out branded for THIS business.

export interface ScenarioBusinessContext {
  businessInfo?: string | null
  contactPhone?: string | null
  contactAddress?: string | null
}

export function buildScenarioSeed(input: {
  occasionTitle: string
  category: string
  about?: string | null
  durationSeconds: number
  business?: ScenarioBusinessContext | null
}): string {
  const base = `A cinematic ${input.durationSeconds}-second scene about "${input.occasionTitle}" (${input.category}). ${(input.about ?? '').trim()}`.trim()
  const b = input.business
  if (!b) return base
  const parts: string[] = []
  const info = b.businessInfo?.trim()
  if (info) parts.push(`Made for this business: ${info}`)
  const address = b.contactAddress?.trim()
  if (address) parts.push(`Location: ${address}`)
  const phone = b.contactPhone?.trim()
  if (phone) parts.push(`End the film with the business name and phone number ${phone} shown on screen.`)
  if (parts.length === 0) return base
  return `${base} ${parts.join(' ')}`
}
