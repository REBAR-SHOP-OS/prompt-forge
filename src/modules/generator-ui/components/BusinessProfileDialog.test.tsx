import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { BusinessProfileDialog } from './BusinessProfileDialog'

const mocks = vi.hoisted(() => ({
  maybeSingle: vi.fn(),
  upsert: vi.fn(),
}))

// Build a chainable Supabase query mock (same pattern as AccountCenterDialog.test.tsx).
function chain() {
  const b = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: mocks.maybeSingle,
    upsert: mocks.upsert,
  }
  b.select.mockReturnValue(b)
  b.eq.mockReturnValue(b)
  return b
}

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => chain(),
  },
}))

function renderDialog() {
  return render(
    <BusinessProfileDialog open onOpenChange={vi.fn()} userId="user-1" />,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.upsert.mockResolvedValue({ error: null })
})

describe('BusinessProfileDialog load failure handling', () => {
  it('enables the fields and shows an error + retry when the profile load rejects', async () => {
    mocks.maybeSingle.mockRejectedValue(new Error('Network request failed'))

    renderDialog()

    // Error message and Retry affordance appear once the rejection settles.
    expect(await screen.findByText('Network request failed')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()

    // Fields are NOT stuck disabled after the failed load.
    expect(screen.getByPlaceholderText(/Describe your business/)).not.toBeDisabled()
    expect(screen.getByPlaceholderText(/How should the voiceover sound/)).not.toBeDisabled()
    expect(screen.getByPlaceholderText('Website')).not.toBeDisabled()
    expect(screen.getByPlaceholderText('Phone')).not.toBeDisabled()
    expect(screen.getByPlaceholderText('Address')).not.toBeDisabled()
  })

  it('retry re-queries and populates the fields', async () => {
    mocks.maybeSingle
      .mockRejectedValueOnce(new Error('Network request failed'))
      .mockResolvedValue({
        data: {
          business_info: 'Rebar shop in Markham',
          narration_instructions: 'Warm and confident tone',
          contact_website: 'https://rebar.shop',
          contact_phone: '905-555-0100',
          contact_address: 'Markham, ON',
          contact_logo_url: null,
        },
        error: null,
      })

    renderDialog()

    const retry = await screen.findByRole('button', { name: 'Retry' })
    fireEvent.click(retry)

    // The second query's data lands in the fields.
    expect(await screen.findByDisplayValue('Rebar shop in Markham')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Warm and confident tone')).toBeInTheDocument()
    expect(screen.getByDisplayValue('https://rebar.shop')).toBeInTheDocument()
    expect(screen.getByDisplayValue('905-555-0100')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Markham, ON')).toBeInTheDocument()

    // Error + retry are gone after a successful load, and the load ran twice.
    expect(screen.queryByText('Network request failed')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
    expect(mocks.maybeSingle).toHaveBeenCalledTimes(2)
  })

  it('shows an error + retry when the load resolves with an error', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: { message: 'permission denied' } })

    renderDialog()

    expect(await screen.findByText('permission denied')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/Describe your business/)).not.toBeDisabled()
  })
})
