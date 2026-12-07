import { describe, expect, it } from 'vitest'
import { buildScenarioSeed } from './scenarioSeed'

describe('buildScenarioSeed (Audit #19)', () => {
  it('without a business profile, keeps the generic seed', () => {
    const seed = buildScenarioSeed({
      occasionTitle: 'Canada Day',
      category: 'national',
      about: 'Fireworks.',
      durationSeconds: 15,
      business: null,
    })
    expect(seed).toContain('Canada Day')
    expect(seed).not.toContain('Made for this business')
  })

  it('with a business profile, carries business info, location, and phone', () => {
    const seed = buildScenarioSeed({
      occasionTitle: 'Canada Day',
      category: 'national',
      about: '',
      durationSeconds: 15,
      business: {
        businessInfo: 'Rebar.shop — rebar fabrication and supply',
        contactPhone: '(647) 260-9403',
        contactAddress: 'Markham, Ontario',
      },
    })
    expect(seed).toContain('Rebar.shop')
    expect(seed).toContain('Markham, Ontario')
    expect(seed).toContain('(647) 260-9403')
  })

  it('empty profile fields add nothing', () => {
    const seed = buildScenarioSeed({
      occasionTitle: 'Canada Day',
      category: 'national',
      durationSeconds: 15,
      business: { businessInfo: '  ', contactPhone: null, contactAddress: '' },
    })
    expect(seed).not.toContain('Made for this business')
    expect(seed).not.toContain('Location:')
  })
})
