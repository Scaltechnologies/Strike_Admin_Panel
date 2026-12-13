import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDownCircle, ChevronLeft, ChevronRight, Construction, HandCoins, Megaphone, MessagesSquare, Radio, ServerCrash, Sparkles,
  Store, UtensilsCrossed, X, type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { hasPermission } from '@/core/auth/auth'
import { useAlertsStore } from '@/features/alerts/alerts-store'
import { ALERT_META } from '@/features/alerts/alert-meta'
import { formatRelative } from '@/utils/helpers/date'
import { useConsoleStatus } from '../console/useConsoleStatus'

type Kind = 'system' | 'action' | 'news' | 'calm'

interface NewsItem {
  id: string
  kind: Kind
  icon: LucideIcon
  title: string
  text: string
  when?: string
  link?: string
}

const KIND_LABEL: Record<Kind, string> = { system: 'Important', action: 'Needs action', news: 'Latest', calm: 'All good' }
const KIND_TAG: Record<Kind, string> = {
  system: 'bg-white text-[#e01a00]',
  action: 'bg-amber-300 text-amber-950',
  news: 'bg-white/20 text-white',
  calm: 'bg-emerald-300 text-emerald-950',
}

const WAITING: { key: 'withdrawals' | 'menuChanges' | 'vendors' | 'redemptions' | 'supportChats'; one: string; many: string; hint: string; link: string; icon: LucideIcon; section: string }[] = [
  { key: 'supportChats', one: 'customer chat is waiting for a reply', many: 'customer chats are waiting for a reply', hint: 'Customers are waiting — reply from the Support inbox.', link: '/support', icon: MessagesSquare, section: 'SEC_SUPPORT' },
  { key: 'withdrawals', one: 'vendor withdrawal to pay', many: 'vendor withdrawals to pay', hint: 'Check the balance and mark them paid with the UTR.', link: '/withdrawals', icon: ArrowDownCircle, section: 'SEC_WITHDRAWALS' },
  { key: 'menuChanges', one: 'menu change to approve', many: 'menu changes to approve', hint: 'Stores are waiting for their new menu to go live.', link: '/menus', icon: UtensilsCrossed, section: 'SEC_MENUS' },
  { key: 'vendors', one: 'new vendor waiting for approval', many: 'new vendors waiting for approval', hint: 'Review their details to let them start selling.', link: '/vendors', icon: Store, section: 'SEC_VENDORS' },
  { key: 'redemptions', one: 'redemption waiting at a store', many: 'redemptions waiting at stores', hint: 'A customer is at the counter right now.', link: '/redemptions', icon: HandCoins, section: 'SEC_REDEMPTIONS' },
]

const SLIDE_MS = 6000
const HIDE_KEY = 'strike.newsbar.hidden'

/** Long, bright "latest news" strip across the top of every page: urgent things first, then what just happened. */
export function NewsBar() {
  const alerts = useAlertsStore((s) => s.alerts)
  const waiting = useAlertsStore((s) => s.waiting)
  const status = useConsoleStatus()
  const navigate = useNavigate()
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(() => sessionStorage.getItem(HIDE_KEY) === '1')
  // Clock for the 'last 24 hours' cut-off, refreshed every minute.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 60_000); return () => window.clearInterval(t) }, [])

  const items = useMemo<NewsItem[]>(() => {
    const out: NewsItem[] = []
    if (status.isError) {
      out.push({ id: 'sys-down', kind: 'system', icon: ServerCrash, title: 'Server isn’t answering', text: 'Some pages may not load. It will reconnect on its own.' })
    }
    if (status.data?.maintenanceMode) {
      out.push({ id: 'sys-maint', kind: 'system', icon: Construction, title: 'Apps are in maintenance mode', text: 'Customers and vendors can’t use the apps until you switch it off.', link: hasPermission('SEC_SETTINGS') ? '/settings' : undefined })
    }
    for (const w of WAITING) {
      const n = Number(waiting[w.key] ?? 0)
      if (n > 0 && hasPermission(w.section)) {
        out.push({ id: `act-${w.key}-${n}`, kind: 'action', icon: w.icon, title: `${n} ${n === 1 ? w.one : w.many}`, text: w.hint, link: w.link })
      }
    }
    const dayAgo = now - 24 * 60 * 60 * 1000
    for (const a of alerts) {
      if (out.filter((x) => x.kind === 'news').length >= 8) break
      const meta = ALERT_META[a.type]
      if (meta && !hasPermission(meta.section)) continue
      if (new Date(a.createdAt).getTime() < dayAgo) continue
      out.push({ id: `news-${a.id}`, kind: 'news', icon: meta?.icon ?? Radio, title: a.title, text: a.message, when: a.createdAt, link: a.link })
    }
    if (out.length === 0) {
      out.push({ id: 'calm', kind: 'calm', icon: Sparkles, title: 'All caught up', text: 'Nothing needs you right now — new sales, chats and requests will appear here the moment they happen.' })
    }
    return out
  }, [alerts, waiting, status.isError, status.data?.maintenanceMode, now])

  const count = items.length
  const idx = i % count
  const item = items[idx]

  useEffect(() => {
    if (paused || count < 2 || hidden) return
    const t = window.setTimeout(() => setI((n) => (n + 1) % count), SLIDE_MS)
    return () => window.clearTimeout(t)
  }, [paused, count, hidden, idx])

  const urgent = items.filter((x) => x.kind === 'system' || x.kind === 'action').length

  const hide = () => { sessionStorage.setItem(HIDE_KEY, '1'); setHidden(true) }
  const show = () => { sessionStorage.removeItem(HIDE_KEY); setHidden(false) }

  if (hidden) {
    return (
      <div className="relative z-20 flex justify-end px-4 pt-2 sm:px-6">
        <motion.button type="button" onClick={show} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
          className="news-flow inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ff6a00] via-[#ff2d55] to-[#8b5cf6] px-3 py-1 text-[11px] font-semibold text-white shadow-md shadow-[#ff2d55]/25">
          <Megaphone className="h-3.5 w-3.5" /> Show news{urgent > 0 && <span className="rounded-full bg-white px-1.5 text-[10px] text-[#e01a00]">{urgent}</span>}
        </motion.button>
      </div>
    )
  }

  const Icon = item.icon
  const open = () => { if (item.link) void navigate({ to: item.link }) }

  return (
    <div className="relative z-20 px-4 pt-3 sm:px-6">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
        onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
        className={cn('news-flow relative overflow-hidden rounded-2xl bg-gradient-to-r text-white shadow-lg',
          item.kind === 'system' ? 'from-[#e01a00] via-[#ff2d55] to-[#ff6a00] shadow-[#e01a00]/30'
            : item.kind === 'calm' ? 'from-[#00b894] via-[#0ea5e9] to-[#8b5cf6] shadow-[#0ea5e9]/25'
              : 'from-[#ff6a00] via-[#ff2d55] to-[#8b5cf6] shadow-[#ff2d55]/25')}
        role="region" aria-label="Latest news" aria-live="polite">
        {/* Light: moving shine + soft glows */}
        <span className="news-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3" aria-hidden />
        <span className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-white/20 blur-2xl" aria-hidden />
        <span className="pointer-events-none absolute -bottom-20 left-1/4 h-32 w-56 rounded-full bg-yellow-200/20 blur-2xl" aria-hidden />

        <div className="relative flex items-center gap-2 px-2.5 py-2 sm:gap-3 sm:px-3">
          {/* Badge */}
          <span className="hidden shrink-0 items-center gap-1.5 rounded-xl bg-black/20 px-2 py-1.5 backdrop-blur-sm sm:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-white/80" />
              <span className="relative h-2 w-2 rounded-full bg-white" />
            </span>
            <Megaphone className="h-4 w-4" />
            <span className="hidden text-[11px] font-bold uppercase tracking-[0.14em] sm:inline">News</span>
          </span>

          {/* Story */}
          <button type="button" onClick={open} disabled={!item.link}
            className={cn('relative h-12 min-w-0 flex-1 overflow-hidden text-left sm:h-11', item.link && 'cursor-pointer')}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={item.id} initial={{ y: 28, opacity: 0, filter: 'blur(4px)' }} animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                exit={{ y: -28, opacity: 0, filter: 'blur(4px)' }} transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                className="absolute inset-0 flex items-center gap-2.5">
                <motion.span animate={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 0.6, delay: 0.15 }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/30">
                  <Icon className="h-[18px] w-[18px]" />
                </motion.span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={cn('hidden shrink-0 rounded-full px-1.5 py-px text-[9px] font-bold uppercase tracking-wider sm:inline', KIND_TAG[item.kind])}>{KIND_LABEL[item.kind]}</span>
                    <span className="line-clamp-2 text-[13px] font-semibold leading-snug sm:line-clamp-none sm:truncate sm:text-sm">{item.title}</span>
                    {item.when && <span className="hidden shrink-0 text-[11px] text-white/75 md:inline">· {formatRelative(item.when)}</span>}
                  </span>
                  <span className="hidden truncate text-xs text-white/85 sm:block">{item.text}</span>
                </span>
              </motion.div>
            </AnimatePresence>
          </button>

          {/* Controls */}
          <div className="flex shrink-0 items-center gap-0.5">
            {count > 1 && (
              <>
                <button type="button" onClick={() => setI((n) => (n - 1 + count) % count)} aria-label="Previous news"
                  className="hidden h-7 w-7 items-center justify-center rounded-lg hover:bg-white/15 sm:flex"><ChevronLeft className="h-4 w-4" /></button>
                <span className="hidden min-w-[2.5rem] text-center text-[11px] font-semibold tabular-nums text-white/90 sm:inline">{idx + 1}/{count}</span>
                <button type="button" onClick={() => setI((n) => (n + 1) % count)} aria-label="Next news"
                  className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-white/15"><ChevronRight className="h-4 w-4" /></button>
              </>
            )}
            <button type="button" onClick={hide} aria-label="Hide news for now" title="Hide for now"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"><X className="h-4 w-4" /></button>
          </div>
        </div>

        {/* Time left on this story */}
        {count > 1 && (
          <span className="absolute inset-x-0 bottom-0 h-[3px] bg-black/15" aria-hidden>
            <motion.span key={`${item.id}-${paused}`} className="block h-full origin-left bg-white/80"
              initial={{ scaleX: 0 }} animate={{ scaleX: paused ? 0 : 1 }} transition={{ duration: paused ? 0 : SLIDE_MS / 1000, ease: 'linear' }} />
          </span>
        )}
      </motion.div>
    </div>
  )
}
