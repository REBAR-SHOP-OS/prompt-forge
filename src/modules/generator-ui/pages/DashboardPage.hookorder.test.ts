import { describe, it, expect } from 'vitest'
// ?raw import is resolved by Vite at bundle/transform time — no node:fs, node:path,
// or __dirname needed at runtime. Works identically in jsdom and node environments,
// and is portable across Node versions (no CJS-default-export TDZ in jsdom).
import source from './DashboardPage.tsx?raw'

// History: this block guarded a production TDZ crash ("Cannot access 'Q'
// before initialization") caused by pickerModels' useMemo dep array reading
// const [localStatus] before its declaration. The local video router surface
// (localStatus state + probe) was removed in Dec 2026, so pickerModels no
// longer depends on any later-declared state and the hazard is gone. This
// test now pins the removal: no localStatus state may come back, and
// pickerModels must stay dependency-free of it.
describe('DashboardPage hook declaration order', () => {
  it('has no localStatus state and pickerModels does not depend on it', () => {
    expect(source).not.toContain('const [localStatus, setLocalStatus] = useState')
    expect(source).not.toContain('localStatus?.status')
    expect(source).toContain('const pickerModels = useMemo')
  })
})

describe('DashboardPage Make Full Film identity handoff', () => {
  // Every grouped product angle now reaches ai-image-edit (not a single
  // product + single character pair), so the literal ['product', 'character']
  // array is gone from this call site — buildSceneEditRequestBody (tested in
  // sceneComposition.test.ts) builds one 'product' role entry per angle
  // instead, character always last. This pins that DashboardPage actually
  // routes through that shared builder with the full grouped set and the
  // character-sheet flag, rather than reintroducing an inline single-pair array.
  it('routes the ai-image-edit call through buildSceneEditRequestBody with every grouped angle', () => {
    expect(source).toContain('buildSceneEditRequestBody({')
    expect(source).toContain('productUrls: productUrlList,')
    expect(source).toContain('characterSheet,')
    expect(source).not.toContain("referenceRoles: ['product', 'character']")
  })

  it('does not replace missing wizard snapshot values with current dashboard selections', () => {
    expect(source).toContain('generateFilmSceneImage(sceneText, aspect, productUrls, characterUrl, noText, creative, characterSheet, correction, Boolean(storyboardSheet))')
    expect(source).not.toContain('productUrls ?? selectedProduct?.urls, characterUrl ?? selectedCharacter?.url')
  })

  it('surfaces the ai-image-edit response body instead of a generic non-2xx message', () => {
    expect(source).toContain("extractFunctionError(cErr, 'Could not compose this preview image.')")
    expect(source).toContain("extractFunctionError(iErr, 'Could not generate this preview image.')")
    expect(source).not.toContain('if (cErr) throw cErr')
    expect(source).not.toContain('if (iErr) throw iErr')
  })
})
