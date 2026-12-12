import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDownCircle, HandCoins, MessagesSquare, Radio, Store, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { hasPermission } from '@/core/auth/auth'
import { useAlertsStore } from '@/features/alerts/alerts-store'
import { ALERT_META } from '@/features/alerts/alert-meta'
import { formatRelative } from '@/utils/helpers/date'

interface TickerItem { id: string; icon: LucideIcon; tone: string; title: string; text: string; when?: string; link: string; waiting?: boolean }

const WAITING: { key: 'withdrawals' | 'menuChanges' | 'vendors' | 'redemptions' | 'supportChats'; one: string; many: string; link: string; icon: LucideIcon; tone: string; section: string }[] = [
  { key: 'supportChats', one: 'customer chat waiting for a reply', many: 'customer chats waiting for a reply', link: '/support', icon: MessagesSquare, tone: 'from-emerald-400 to-green-600', section: 'SEC_SUPPORT' },
  { key: 'withdrawals', one: 'withdrawal to pay', many: 'withdrawals to pay', link: '/withdrawals', icon: ArrowDownCircle, tone: 'from-rose-500 to-red-600', section: 'SEC_WITHDRAWALS' },
  { key: 'menuChanges', one: 'menu change to approve', many: 'menu changes to approve', link: '/menus', icon: UtensilsCrossed, tone: 'from-amber-400 to-orange-600', section: 'SEC_MENUS' },
  { key: 'vendors', one: 'vendor waiting for approval', many: 'vendors waiting for approval', link: '/vendors', icon: Store, tone: 'from-violet-500 to-fuchsia-600', section: 'SEC_VENDORS' },
  { key: 'redemptions', one: 'redemption waiting at a store', many: 'redemptions waiting at stores', link: '/redemptions', icon: HandCoins, tone: 'from-sky-400 to-indigo-600', section: 'SEC_REDEMPTIONS' },
]

/** Latest happenings (and anything waiting on an admin), one at a time, sliding through every few seconds. */
export function ActivityTicker() {
  const alerts = useAlertsStore((s) => s.alerts)
  const waiting = useAlertsStore((s) => s.waiting)
  const navigate = useNavigate()
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)

  const items = useMemo<TickerItem[]>(() => {
    const live = alerts.slice(0, 6).map((a) => ({
      id: a.id, icon: ALERT_META[a.type]?.icon ?? Radio, tone: ALERT_META[a.type]?.tone ?? 'from-zinc-400 to-zinc-600',
      title: a.title, text: a.message, when: a.createdAt, link: a.link,
    }))
    const todo = WAITING.filter((w) => Number(waiting[w.key] ?? 0) > 0 && hasPermission(w.section)).map((w) => {
      const n = Number(waiting[w.key])
      return { id: `w-${w.key}-${n}`, icon: w.icon, tone: w.tone, title: `${n} ${n === 1 ? w.one : w.many}`, text: 'tap to open', link: w.link, waiting: true }
    })
    return [...todo, ...live]
  }, [alerts, waiting])

  useEffect(() => {
    if (paused || items.length < 2) return
    const t = window.setInterval(() => setI((n) => (n + 1) % items.length), 4500)
    return () => window.clearInterval(t)
  }, [paused, items.length])

  if (items.length === 0) {
    return (
      <span className="hidden h-9 items-center gap-2 rounded-xl border border-border bg-card/70 px-3 text-xs text-muted-foreground xl:flex">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />All quiet — nothing waiting
      </span>
    )
  }
  const a = items[i % items.length]
  const Icon = a.icon

  return (
    <button type="button" onClick={() => void navigate({ to: a.link })} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      title={a.waiting ? 'Waiting for an admin — click to open' : 'Latest activity — click to open'}
      className="group relative hidden h-9 w-[min(24vw,300px)] items-center gap-2 overflow-hidden rounded-xl border border-border bg-card/70 pl-2 pr-3 text-left shadow-sm transition-colors hover:bg-card xl:flex">
      <span className="relative flex h-2 w-2 shrink-0">
        <span className={cn('absolute inset-0 animate-ping rounded-full opacity-60', a.waiting ? 'bg-amber-400' : 'bg-emerald-400')} />
        <span className={cn('relative h-2 w-2 rounded-full', a.waiting ? 'bg-amber-500' : 'bg-emerald-500')} />
      </span>
      <div className="relative h-full min-w-0 flex-1">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={a.id} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="absolute inset-0 flex items-center gap-2">
            <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white', a.tone)}><Icon className="h-3.5 w-3.5" /></span>
            <span className="min-w-0 flex-1 truncate text-xs">
              <span className="font-semibold text-foreground">{a.title}</span>
              <span className="text-muted-foreground"> · {a.text}</span>
            </span>
            {a.when && <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">{formatRelative(a.when)}</span>}
          </motion.div>
        </AnimatePresence>
      </div>
      {items.length > 1 && (
        <span className="flex shrink-0 gap-0.5">
          {items.map((x, n) => <span key={x.id} className={cn('h-1 rounded-full transition-all', n === i % items.length ? 'w-3 bg-[#ff6a00]' : 'w-1 bg-muted-foreground/30')} />)}
        </span>
      )}
    </button>
  )
}
