// Compact credit balance chip for the studio top bar (Audit #2).
//
// The full usage picture lives in the Account Center (useUsageStats), but
// before this chip the balance was visible nowhere in the working view — a
// user could not see credits remaining without hunting through a dialog.
// The chip reads the same two RLS-scoped rows the Account Center reads
// (core_user_profiles.credits_balance + billing_user_quotas) and refreshes
// on mount, on window focus, and every 60s. It deliberately does NOT reuse
// useUsageStats: that hook owns a realtime channel named per-user, and a
// second always-on subscriber with the same channel name would collide
// with the Account Center's own subscription when both are mounted.
import { useCallback, useEffect, useState } from 'react'
import { Coins, LoaderCircle } from 'lucide-react'
import { useAuth } from '@/core/auth/auth-context'
import { supabase } from '@/integrations/supabase/client'

interface CreditBalanceChipProps {
  onOpenAccountCenter: () => void
}

export function CreditBalanceChip({ onOpenAccountCenter }: CreditBalanceChipProps) {
  const { user } = useAuth()
  const [balance, setBalance] = useState<number | null>(null)
  const [dailyLeft, setDailyLeft] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    if (!user) return
    const [profileRes, quotaRes] = await Promise.all([
      supabase.from('core_user_profiles').select('credits_balance').eq('id', user.id).maybeSingle(),
      supabase.from('billing_user_quotas')
        .select('daily_limit_credits,used_today,last_reset_day')
        .eq('user_id', user.id).maybeSingle(),
    ])
    if (profileRes.error || quotaRes.error) {
      setFailed(true)
      return
    }
    setFailed(false)
    setBalance(profileRes.data?.credits_balance ?? 0)
    const quota = quotaRes.data
    if (quota) {
      const today = new Date()
      const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
      const usedToday = quota.last_reset_day && quota.last_reset_day < todayIso ? 0 : (quota.used_today ?? 0)
      setDailyLeft(Math.max(0, (quota.daily_limit_credits ?? 0) - usedToday))
    } else {
      setDailyLeft(null)
    }
  }, [user])

  useEffect(() => {
    void load()
    const onFocus = () => { void load() }
    window.addEventListener('focus', onFocus)
    const timer = window.setInterval(() => { void load() }, 60_000)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.clearInterval(timer)
    }
  }, [load])

  const label = failed
    ? 'Credits unavailable'
    : balance === null
      ? 'Loading credits…'
      : `${balance.toLocaleString()} credits${dailyLeft !== null ? ` · ${dailyLeft.toLocaleString()} left today` : ''}`

  return (
    <button
      type="button"
      onClick={onOpenAccountCenter}
      className="flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/[0.08] px-3 text-xs uppercase tracking-[0.18em] text-amber-300 transition hover:border-amber-300/60 hover:bg-amber-400/[0.15] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/55 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      aria-label="Credit balance — open Account Center for usage and limits"
      title={failed ? 'Could not load your credit balance. Open Account Center to retry.' : 'Credit balance — open Account Center for usage and limits'}
    >
      {balance === null && !failed
        ? <LoaderCircle className="h-[14px] w-[14px] animate-spin" aria-hidden="true" />
        : <Coins className="h-[14px] w-[14px]" aria-hidden="true" />}
      <span className="hidden tabular-nums xl:inline">{label}</span>
    </button>
  )
}
