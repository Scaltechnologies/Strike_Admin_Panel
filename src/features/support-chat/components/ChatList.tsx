import { AnimatePresence, motion } from 'framer-motion'
import { Ban, CheckCheck, Inbox, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { resolveImageUrl } from '@/utils/helpers/media-url'
import type { ChatFilter, ChatListItem, ChatSummary } from '../api/support-chat.api'
import { avatarTone, displayName, initials, listTime, shortDuration, waitTone, waitedSeconds } from '../utils/chat-meta'

const FILTERS: { id: ChatFilter; label: string; count?: (s: ChatSummary) => number }[] = [
  { id: 'WAITING', label: 'Waiting', count: (s) => s.waiting },
  { id: 'OPEN', label: 'Open', count: (s) => s.open },
  { id: 'RESOLVED', label: 'Resolved' },
  { id: 'ALL', label: 'All' },
]

export function CustomerAvatar({ id, name, mobile, avatar, size = 44, ring }: { id: number; name: string | null; mobile?: string | null; avatar?: string | null; size?: number; ring?: boolean }) {
  const src = avatar && avatar.startsWith('/') ? resolveImageUrl(avatar) : avatar && /^https?:\/\//.test(avatar) ? avatar : null
  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br font-bold text-white shadow-sm', avatarTone(id), ring && 'ring-2 ring-background')}
      style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} /> : initials(name, mobile)}
    </span>
  )
}

export function TypingDots({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label="typing">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-current" animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
      ))}
    </span>
  )
}

interface Props {
  chats: ChatListItem[]
  summary?: ChatSummary
  loading: boolean
  filter: ChatFilter
  onFilter: (f: ChatFilter) => void
  q: string
  onQ: (q: string) => void
  activeId: number | null
  onOpen: (id: number) => void
}

export function ChatList({ chats, summary, loading, filter, onFilter, q, onQ, activeId, onOpen }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-3 border-b border-border p-3">
        <label className="flex h-10 items-center gap-2 rounded-xl border border-border bg-muted/50 px-3 text-sm focus-within:border-primary/50 focus-within:bg-background focus-within:ring-2 focus-within:ring-primary/15">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input value={q} onChange={(e) => onQ(e.target.value)} placeholder="Search name, number or message" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" />
          {q && <button type="button" onClick={() => onQ('')} aria-label="Clear search" className="text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>}
        </label>
        <div className="flex gap-1 rounded-xl bg-muted/60 p-1">
          {FILTERS.map((f) => {
            const n = summary && f.count ? f.count(summary) : undefined
            const on = filter === f.id
            return (
              <button key={f.id} type="button" onClick={() => onFilter(f.id)}
                className={cn('relative flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors', on ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                {on && <motion.span layoutId="chat-filter" className="absolute inset-0 rounded-lg bg-background shadow-sm" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
                <span className="relative">{f.label}</span>
                {n != null && n > 0 && (
                  <span className={cn('relative min-w-[18px] rounded-full px-1.5 text-[10px] leading-[18px] text-white', f.id === 'WAITING' ? 'bg-emerald-500' : 'bg-zinc-400 dark:bg-zinc-600')}>{n}</span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading && chats.length === 0 ? (
          <div className="space-y-1 p-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex animate-pulse items-center gap-3 rounded-xl p-3">
                <span className="h-11 w-11 rounded-full bg-muted" />
                <span className="flex-1 space-y-2"><span className="block h-3 w-1/2 rounded bg-muted" /><span className="block h-3 w-3/4 rounded bg-muted" /></span>
              </div>
            ))}
          </div>
        ) : chats.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              {filter === 'WAITING' ? <CheckCheck className="h-6 w-6" /> : <Inbox className="h-6 w-6" />}
            </span>
            <p className="text-sm font-semibold text-foreground">{q ? 'No chats match your search' : filter === 'WAITING' ? 'Nobody is waiting' : 'No chats here yet'}</p>
            <p className="max-w-[220px] text-xs text-muted-foreground">
              {filter === 'WAITING' ? 'Every customer has had a reply. New messages ring and show up here.' : 'When customers message from Help & Support in the app, their chats appear here.'}
            </p>
          </div>
        ) : (
          <ul className="p-1.5">
            <AnimatePresence initial={false}>
              {chats.map((c) => {
                const waited = waitedSeconds(c.waitingSince)
                const active = c.id === activeId
                return (
                  <motion.li key={c.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
                    <button type="button" onClick={() => onOpen(c.id)}
                      className={cn('group relative flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors',
                        active ? 'bg-primary/10' : 'hover:bg-muted/70')}>
                      {active && <motion.span layoutId="chat-active" className="absolute inset-y-2 left-0 w-1 rounded-full bg-primary" />}
                      <span className="relative">
                        <CustomerAvatar id={c.userId} name={c.name} mobile={c.mobile} avatar={c.avatar} />
                        {c.unread > 0 && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-background bg-emerald-500" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={cn('truncate text-sm', c.unread > 0 ? 'font-bold text-foreground' : 'font-semibold text-foreground/90')}>
                            {displayName(c.name, c.mobile)}
                          </span>
                          <span className={cn('shrink-0 text-[11px]', c.unread > 0 ? 'font-semibold text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground')}>
                            {listTime(c.lastMessageAt)}
                          </span>
                        </span>
                        <span className="mt-0.5 flex items-center gap-2">
                          <span className={cn('min-w-0 flex-1 truncate text-xs', c.unread > 0 ? 'text-foreground' : 'text-muted-foreground')}>
                            {c.typing ? (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">typing <TypingDots /></span>
                            ) : (
                              <>
                                {c.lastSender === 'ADMIN' && <CheckCheck className={cn('mr-1 inline h-3.5 w-3.5 align-[-3px]', c.customerUnread === 0 ? 'text-sky-500' : 'text-muted-foreground')} />}
                                {c.lastSender === 'SYSTEM' ? <span className="italic">{c.lastPreview}</span> : c.lastPreview}
                              </>
                            )}
                          </span>
                          {c.unread > 0 && (
                            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="min-w-[20px] shrink-0 rounded-full bg-emerald-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white">
                              {c.unread}
                            </motion.span>
                          )}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-1">
                          {c.waitingSince && c.status === 'OPEN' && (
                            <span className={cn('rounded-full px-1.5 py-px text-[10px] font-semibold', waitTone(waited))}>waiting {shortDuration(waited)}</span>
                          )}
                          {c.status === 'RESOLVED' && <span className="rounded-full bg-muted px-1.5 py-px text-[10px] font-semibold text-muted-foreground">resolved</span>}
                          {c.banned && <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-100 px-1.5 py-px text-[10px] font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"><Ban className="h-2.5 w-2.5" /> blocked</span>}
                          {c.handledBy && !c.waitingSince && c.status === 'OPEN' && <span className="truncate text-[10px] text-muted-foreground">· {c.handledBy.split(' ')[0]}</span>}
                        </span>
                      </span>
                    </button>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  )
}
