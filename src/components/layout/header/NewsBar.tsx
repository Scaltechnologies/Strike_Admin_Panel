import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { BadgePlus, ChevronLeft, ChevronRight, CreditCard, Radio, Store, UserPlus, X, Zap, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { hasPermission } from '@/core/auth/auth'
import { useAlertsStore, type AdminAlert, type AlertType } from '@/features/alerts/alerts-store'
import { ALERT_META } from '@/features/alerts/alert-meta'
import { formatRelative } from '@/utils/helpers/date'

/**
 * "Breaking news" strip across the top of every page. Only the four headline events:
 * a new customer, a new vendor, a new card launched, a card purchased.
 */

type NewsType = Extract<AlertType, 'CUSTOMER_JOINED' | 'VENDOR_JOINED' | 'CARD_CREATED' | 'CARD_SOLD'>

const NEWS: Record<NewsType, { tag: string; icon: LucideIcon; headline: (a: AdminAlert) => string; accent: string; glow: string; chip: string }> = {
  CUSTOMER_JOINED: {
    tag: 'New customer', icon: UserPlus, headline: () => 'New customer added',
    accent: 'from-pink-400 to-rose-600', glow: 'bg-pink-500', chip: 'text-pink-300',
  },
  VENDOR_JOINED: {
    tag: 'New vendor', icon: Store, headline: (a) => (a.actionNeeded ? 'New vendor signed up — waiting for approval' : 'New vendor joined Strike'),
    accent: 'from-violet-400 to-fuchsia-600', glow: 'bg-violet-500', chip: 'text-violet-300',
  },
  CARD_CREATED: {
    tag: 'New card', icon: BadgePlus, headline: (a) => a.title.replace(/^New card · /, 'New card launched: '),
    accent: 'from-amber-300 to-orange-600', glow: 'bg-amber-500', chip: 'text-amber-300',
  },
  CARD_SOLD: {
    tag: 'Card purchased', icon: CreditCard, headline: (a) => a.title.replace(/^Card sold · /, 'Card purchased · '),
    accent: 'from-emerald-300 to-teal-600', glow: 'bg-emerald-500', chip: 'text-emerald-300',
  },
}
const isNews = (t: AlertType): t is NewsType => t in NEWS

const SLIDE_MS = 7000
const JUST_IN_MS = 15 * 60 * 1000
const WINDOW_MS = 7 * 24 * 60 * 60 * 1000
const MAX_STORIES = 12
const HIDE_KEY = 'strike.newsbar.hidden'

interface Story { id: string; type: NewsType; headline: string; text: string; when: string; link: string }

export function NewsBar() {
  const alerts = useAlertsStore((s) => s.alerts)
  const navigate = useNavigate()
  const [now, setNow] = useState(() => Date.now())
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(() => sessionStorage.getItem(HIDE_KEY) === '1')

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(t)
  }, [])

  const stories = useMemo<Story[]>(() => {
    const out: Story[] = []
    for (const a of alerts) {
      if (out.length >= MAX_STORIES) break
      if (!isNews(a.type)) continue
      if (!hasPermission(ALERT_META[a.type].section)) continue
      if (now - new Date(a.createdAt).getTime() > WINDOW_MS) continue
      out.push({ id: a.id, type: a.type, headline: NEWS[a.type].headline(a), text: a.message, when: a.createdAt, link: a.link })
    }
    return out
  }, [alerts, now])

  // Jump to a story the moment it breaks, with a flash.
  const newest = stories[0]?.id ?? null
  const [seenNewest, setSeenNewest] = useState(newest)
  const [flash, setFlash] = useState<string | null>(null)
  if (newest !== seenNewest) {
    setSeenNewest(newest)
    if (seenNewest !== null && newest) { setI(0); setFlash(newest) }
  }

  const count = stories.length
  const idx = count ? i % count : 0

  useEffect(() => {
    if (paused || count < 2 || hidden) return
    const t = window.setTimeout(() => setI((n) => (n + 1) % count), SLIDE_MS)
    return () => window.clearTimeout(t)
  }, [paused, count, hidden, idx])

  const hide = () => { sessionStorage.setItem(HIDE_KEY, '1'); setHidden(true) }
  const show = () => { sessionStorage.removeItem(HIDE_KEY); setHidden(false) }

  if (hidden) {
    return (
      <div className="relative z-20 flex justify-end px-4 pt-2 sm:px-6">
        <motion.button type="button" onClick={show} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0b0c10] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-md ring-1 ring-red-500/40">
          <span className="relative flex h-2 w-2"><span className="absolute inset-0 animate-ping rounded-full bg-red-500" /><span className="relative h-2 w-2 rounded-full bg-red-500" /></span>
          Breaking news{count > 0 && <span className="rounded-full bg-red-600 px-1.5 text-[10px]">{count}</span>}
        </motion.button>
      </div>
    )
  }

  const story = stories[idx]
  const meta = story ? NEWS[story.type] : null
  const Icon = meta?.icon ?? Radio
  const fresh = story ? now - new Date(story.when).getTime() < JUST_IN_MS : false
  const open = () => { if (story) void navigate({ to: story.link }) }

  return (
    <div className="relative z-20 px-4 pt-3 sm:px-6">
      {/* Animated rainbow edge */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
        className="news-edge rounded-2xl p-[1.5px] shadow-[0_10px_30px_-12px_rgba(224,26,0,0.55)]">
        <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
          className="relative overflow-hidden rounded-[15px] bg-gradient-to-r from-[#120607] via-[#1d0a0c] to-[#0e0a1a] text-white"
          role="region" aria-label="Breaking news" aria-live="polite">
          {/* Light */}
          <span className="news-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3" aria-hidden />
          {meta && <motion.span key={story!.type} initial={{ opacity: 0 }} animate={{ opacity: 0.45 }} transition={{ duration: 0.8 }}
            className={cn('pointer-events-none absolute -left-10 -top-12 h-36 w-72 rounded-full blur-3xl', meta.glow)} aria-hidden />}
          <span className="pointer-events-none absolute -right-16 -bottom-16 h-36 w-64 rounded-full bg-[#ff6a00]/25 blur-3xl" aria-hidden />
          <span className="auth-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden />
          <AnimatePresence>
            {flash && flash === story?.id && (
              <motion.span key={flash} initial={{ opacity: 0.7 }} animate={{ opacity: 0 }} transition={{ duration: 1.2 }}
                className="pointer-events-none absolute inset-0 bg-white" aria-hidden />
            )}
          </AnimatePresence>

          <div className="relative flex items-stretch">
            {/* BREAKING slab */}
            <div className="news-slab relative flex shrink-0 items-center gap-1.5 bg-gradient-to-br from-[#ff2d2d] via-[#e01a00] to-[#b00000] py-2 pl-2.5 pr-5 sm:gap-2 sm:pl-3 sm:pr-8">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-white/90" />
                <span className="relative h-2.5 w-2.5 rounded-full bg-white" />
              </span>
              <Zap className="h-4 w-4 fill-yellow-300 text-yellow-300 sm:hidden" />
              <span className="hidden leading-none sm:block">
                <span className="block text-xs font-black uppercase tracking-[0.2em]">Breaking</span>
                <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.3em] text-white/80">News</span>
              </span>
            </div>

            {/* Headline */}
            <button type="button" onClick={open} disabled={!story}
              className="relative min-h-[3.5rem] min-w-0 flex-1 overflow-hidden px-2 text-left sm:px-3">
              <AnimatePresence mode="popLayout" initial={false}>
                {story && meta ? (
                  <motion.div key={story.id} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    className="absolute inset-0 flex items-center gap-2.5 px-2 sm:px-3">
                    <motion.span initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 14, delay: 0.1 }}
                      className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-lg', meta.accent)}>
                      <Icon className="h-[18px] w-[18px] text-white" />
                    </motion.span>
                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0 items-center gap-1.5">
                        {fresh && (
                          <>
                            <span className="news-blink h-2 w-2 shrink-0 rounded-full bg-yellow-300 sm:hidden" aria-label="Just in" />
                            <span className="news-blink hidden shrink-0 rounded bg-yellow-300 px-1.5 py-px text-[9px] font-black uppercase tracking-wider text-black sm:inline">Just in</span>
                          </>
                        )}
                        <span className={cn('hidden shrink-0 rounded-full bg-white/10 px-2 py-px text-[10px] font-bold uppercase tracking-wider sm:inline', meta.chip)}>{meta.tag}</span>
                        <span className="min-w-0 overflow-hidden whitespace-nowrap text-[13px] font-bold sm:text-[15px]">
                          {story.headline.split(' ').map((w, n) => (
                            <motion.span key={n} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + n * 0.04 }} className="inline-block whitespace-pre">
                              {w}{' '}
                            </motion.span>
                          ))}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-white/65 sm:text-xs">
                        {story.text}<span className="text-white/40"> · {formatRelative(story.when)}</span>
                      </span>
                    </span>
                  </motion.div>
                ) : (
                  <motion.div key="quiet" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex items-center gap-2.5 px-2 sm:px-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10"><Radio className="h-[18px] w-[18px] text-white/80" /></span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">No breaking news yet</span>
                      <span className="block truncate text-[11px] text-white/60 sm:text-xs">New customers, new vendors, new cards and card purchases will flash here live.</span>
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </button>

            {/* Controls */}
            <div className="relative flex shrink-0 items-center gap-0.5 pr-2">
              {count > 1 && (
                <>
                  <button type="button" onClick={() => setI((n) => (n - 1 + count) % count)} aria-label="Previous story"
                    className="hidden h-7 w-7 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 sm:flex"><ChevronLeft className="h-4 w-4" /></button>
                  <span className="hidden min-w-[2.5rem] text-center text-[11px] font-semibold tabular-nums text-white/70 sm:inline">{idx + 1}/{count}</span>
                  <button type="button" onClick={() => setI((n) => (n + 1) % count)} aria-label="Next story"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-white/80 hover:bg-white/10"><ChevronRight className="h-4 w-4" /></button>
                </>
              )}
              <button type="button" onClick={hide} aria-label="Hide breaking news" title="Hide for now"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
            </div>
          </div>

          {/* TV-style crawl of every headline */}
          {count > 1 && (
            <div className="relative flex h-6 items-center overflow-hidden border-t border-white/10 bg-black/30 text-[11px]">
              <span className="relative z-10 flex h-full shrink-0 items-center bg-[#ff6a00] px-2 text-[9px] font-black uppercase tracking-[0.2em] text-white">Latest</span>
              <div className="news-crawl flex shrink-0 whitespace-nowrap" style={{ animationDuration: `${Math.max(25, count * 7)}s`, animationPlayState: paused ? 'paused' : 'running' }}>
                {[0, 1].map((copy) => (
                  <span key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                    {stories.map((s) => (
                      <span key={`${copy}-${s.id}`} className="flex items-center gap-2 px-4 text-white/80">
                        <span className={cn('h-1.5 w-1.5 rotate-45', NEWS[s.type].glow)} />
                        <b className="font-semibold text-white">{s.headline}</b>
                        <span className="text-white/60">{s.text}</span>
                        <span className="text-white/40">{formatRelative(s.when)}</span>
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Time left on this story */}
          {count > 1 && (
            <span className="absolute inset-x-0 top-0 h-[2px]" aria-hidden>
              <motion.span key={`${story?.id}-${paused}`} className="block h-full origin-left bg-gradient-to-r from-yellow-300 via-[#ff6a00] to-[#ff2d55]"
                initial={{ scaleX: 0 }} animate={{ scaleX: paused ? 0 : 1 }} transition={{ duration: paused ? 0 : SLIDE_MS / 1000, ease: 'linear' }} />
            </span>
          )}
        </div>
      </motion.div>
    </div>
  )
}
