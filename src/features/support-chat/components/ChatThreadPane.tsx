import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle, ArrowDown, ArrowLeft, Check, CheckCheck, CheckCircle2, Clock3, ExternalLink, Loader2, PanelRightClose, PanelRightOpen, RotateCcw, RotateCw, X,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { resolveImageUrl } from '@/utils/helpers/media-url'
import { useAlertsStore } from '@/features/alerts/alerts-store'
import { playAlert } from '@/features/alerts/sound'
import { apiError } from '@/features/settings/api/settings-overview.api'
import { pingTyping, useSetChatStatus } from '../api/support-chat.api'
import { useChatThread, type ShownMessage } from '../api/useChatThread'
import { clock, dayLabel, displayName, shortDuration, waitTone, waitedSeconds } from '../utils/chat-meta'
import { ChatCustomerPanel } from './ChatCustomerPanel'
import { CustomerAvatar, TypingDots } from './ChatList'
import { Composer } from './Composer'

interface Props {
  chatId: number
  myName: string | undefined
  infoOpen: boolean
  onToggleInfo: () => void
  onBack: () => void
}

export function ChatThreadPane({ chatId, myName, infoOpen, onToggleInfo, onBack }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const nearBottom = useRef(true)
  const [unseen, setUnseen] = useState(0)
  const [viewer, setViewer] = useState<string | null>(null)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const status = useSetChatStatus()

  const thread = useChatThread(chatId, () => {
    const { settings } = useAlertsStore.getState()
    if (settings.sound && !settings.silent.includes('SUPPORT_MESSAGE')) playAlert('message', settings.volume * 0.7)
    if (!nearBottom.current) setUnseen((n) => n + 1)
  })
  const { messages, customer } = thread
  const name = displayName(customer?.name ?? null, customer?.mobile ?? null)

  const toBottom = (smooth = true) => {
    const el = scroller.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
    setUnseen(0)
  }

  // Stick to the bottom as messages arrive, unless the admin scrolled up to read.
  const count = messages.length
  const lastId = messages[messages.length - 1]?.id
  const firstLoad = useRef(true)
  useLayoutEffect(() => {
    if (!count) return
    if (firstLoad.current) {
      firstLoad.current = false
      const el = scroller.current
      if (el) el.scrollTop = el.scrollHeight
      return
    }
    if (nearBottom.current) scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' })
  }, [count, lastId])

  useEffect(() => {
    if (thread.customerTyping && nearBottom.current) scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' })
  }, [thread.customerTyping])

  const onScroll = () => {
    const el = scroller.current
    if (!el) return
    nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120
    if (nearBottom.current && unseen) setUnseen(0)
  }

  const older = async () => {
    const el = scroller.current
    const before = el?.scrollHeight ?? 0
    setLoadingOlder(true)
    try {
      await thread.loadOlder()
      requestAnimationFrame(() => { if (el) el.scrollTop = el.scrollHeight - before })
    } catch (e) {
      toast.error(apiError(e, 'Could not load older messages.'))
    } finally {
      setLoadingOlder(false)
    }
  }

  const changeStatus = (next: 'OPEN' | 'RESOLVED') => {
    status.mutate({ id: chatId, status: next }, {
      onSuccess: () => { thread.setStatus(next); toast.success(next === 'RESOLVED' ? 'Marked as resolved' : 'Chat reopened') },
      onError: (e) => toast.error(apiError(e, 'Could not change the chat.')),
    })
  }

  const waited = waitedSeconds(thread.waitingSince)
  const readAt = thread.customerReadAt ? new Date(thread.customerReadAt).getTime() : 0

  return (
    <div className="flex h-full min-h-0">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-border bg-background/80 px-4 py-2.5 backdrop-blur">
          <button type="button" onClick={onBack} className="-ml-1 rounded-lg p-1.5 text-muted-foreground hover:bg-muted lg:hidden" aria-label="Back to chats"><ArrowLeft className="h-4 w-4" /></button>
          <CustomerAvatar id={customer?.userId ?? chatId} name={customer?.name ?? null} mobile={customer?.mobile} avatar={customer?.avatar} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-foreground">{thread.loading ? 'Loading…' : name}</p>
            <AnimatePresence mode="wait" initial={false}>
              {thread.customerTyping ? (
                <motion.p key="t" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  typing <TypingDots />
                </motion.p>
              ) : (
                <motion.p key="s" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="truncate text-xs text-muted-foreground">
                  {customer?.mobile ? `+91 ${customer.mobile}` : 'Customer'}
                  {thread.teamTyping && thread.teamTyping !== myName ? ` · ${thread.teamTyping.split(' ')[0]} is typing…` : ''}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
          {thread.waitingSince && thread.status === 'OPEN' && (
            <span className={cn('hidden items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline-flex', waitTone(waited))}>
              <Clock3 className="h-3 w-3" /> waiting {shortDuration(waited)}
            </span>
          )}
          {thread.status === 'RESOLVED' ? (
            <button type="button" onClick={() => changeStatus('OPEN')} disabled={status.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50">
              <RotateCcw className="h-3.5 w-3.5" /> Reopen
            </button>
          ) : (
            <button type="button" onClick={() => changeStatus('RESOLVED')} disabled={status.isPending || thread.loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 disabled:opacity-50 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
            </button>
          )}
          {customer && (
            <Link to="/users/$userId" params={{ userId: String(customer.userId) }} search={{ tab: undefined }} title="Open customer dashboard"
              className="hidden rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground sm:inline-flex"><ExternalLink className="h-4 w-4" /></Link>
          )}
          <button type="button" onClick={onToggleInfo} title={infoOpen ? 'Hide customer details' : 'Show customer details'}
            className="hidden rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground xl:inline-flex">
            {infoOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
          </button>
        </div>

        {/* Messages */}
        <div className="relative min-h-0 flex-1">
          <div ref={scroller} onScroll={onScroll} className="chat-wallpaper h-full overflow-y-auto px-3 py-4 sm:px-6">
            {thread.error ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground"><AlertCircle className="h-6 w-6 text-rose-500" />{thread.error}</div>
            ) : thread.loading ? (
              <div className="flex h-full items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
            ) : (
              <div className="mx-auto max-w-3xl space-y-1">
                {thread.hasMore && (
                  <div className="flex justify-center pb-2">
                    <button type="button" onClick={() => void older()} disabled={loadingOlder}
                      className="inline-flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-muted-foreground shadow-sm hover:text-foreground">
                      {loadingOlder ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCw className="h-3 w-3" />} Earlier messages
                    </button>
                  </div>
                )}
                {messages.length === 0 && (
                  <div className="mx-auto mt-10 max-w-sm rounded-2xl bg-background/90 p-5 text-center shadow-sm">
                    <p className="text-sm font-semibold text-foreground">Start the conversation</p>
                    <p className="mt-1 text-xs text-muted-foreground">Your message goes to {name}'s phone as a notification and appears in the app's Help & Support chat.</p>
                  </div>
                )}
                {messages.map((m, i) => {
                  const prev = messages[i - 1]
                  const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString()
                  const grouped = !!prev && !newDay && prev.from === m.from && prev.senderName === m.senderName
                    && new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < 5 * 60_000
                  return (
                    <div key={m.clientId ?? m.id}>
                      {newDay && (
                        <div className="sticky top-0 z-10 flex justify-center py-2">
                          <span className="rounded-lg bg-background/95 px-3 py-1 text-[11px] font-semibold text-muted-foreground shadow-sm backdrop-blur">{dayLabel(m.createdAt)}</span>
                        </div>
                      )}
                      <Bubble m={m} grouped={grouped} myName={myName} read={m.id > 0 && readAt >= new Date(m.createdAt).getTime()} onImage={setViewer} />
                    </div>
                  )
                })}
                <AnimatePresence>
                  {thread.customerTyping && (
                    <motion.div initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                      className="flex pt-1">
                      <span className="rounded-2xl rounded-tl-md bg-background px-4 py-3 text-muted-foreground shadow-sm"><TypingDots /></span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
          <AnimatePresence>
            {unseen > 0 && (
              <motion.button type="button" onClick={() => toBottom()} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg">
                <ArrowDown className="h-3.5 w-3.5" /> {unseen} new {unseen === 1 ? 'message' : 'messages'}
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {thread.status === 'RESOLVED' && (
          <div className="flex items-center justify-center gap-2 border-t border-border bg-emerald-500/5 px-4 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> Resolved. Replying (or a new message from the customer) reopens it.
          </div>
        )}
        <Composer customerName={customer?.name} disabled={thread.loading || !!thread.error}
          onSend={(text, file) => { thread.send(text, file); nearBottom.current = true }}
          onTyping={() => void pingTyping(chatId).catch(() => undefined)} />
      </div>

      <AnimatePresence initial={false}>
        {infoOpen && customer && (
          <motion.aside initial={{ width: 0, opacity: 0 }} animate={{ width: 300, opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="hidden shrink-0 overflow-hidden border-l border-border xl:block">
            <ChatCustomerPanel customer={customer} waitingSince={thread.waitingSince} messages={messages} />
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewer && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setViewer(null)}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-6 backdrop-blur-sm">
            <button type="button" className="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Close"><X className="h-5 w-5" /></button>
            <motion.img initial={{ scale: 0.9 }} animate={{ scale: 1 }} src={viewer} alt="" className="max-h-full max-w-full rounded-xl object-contain shadow-2xl" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Bubble({ m, grouped, myName, read, onImage }: { m: ShownMessage; grouped: boolean; myName?: string; read: boolean; onImage: (src: string) => void }) {
  if (m.from === 'SYSTEM') {
    return (
      <div className="flex justify-center py-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" /> {m.text}{m.senderName ? ` by ${m.senderName.split(' ')[0]}` : ''} · {clock(m.createdAt)}
        </span>
      </div>
    )
  }
  const mine = m.from === 'ADMIN'
  const img = m.localImage ?? (m.imageUrl ? resolveImageUrl(m.imageUrl) : null)
  const colleague = mine && m.senderName && m.senderName !== myName
  return (
    <motion.div layout="position" initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 34 }}
      className={cn('flex', mine ? 'justify-end' : 'justify-start', grouped ? 'pt-0.5' : 'pt-2')}>
      <div className={cn('relative max-w-[78%] rounded-2xl px-3 py-2 text-sm shadow-sm',
        mine ? 'bg-[#d9fdd3] text-zinc-900 dark:bg-emerald-800 dark:text-emerald-50' : 'bg-background text-foreground',
        !grouped && (mine ? 'rounded-tr-md' : 'rounded-tl-md'),
        m.failed && 'ring-1 ring-rose-400')}>
        {colleague && !grouped && <p className="mb-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">{m.senderName}</p>}
        {img && (
          <button type="button" onClick={() => onImage(img)} className="mb-1 block overflow-hidden rounded-xl">
            <img src={img} alt="" className="max-h-72 w-full max-w-[280px] object-cover transition-transform hover:scale-[1.02]" />
          </button>
        )}
        {m.text && <p className="whitespace-pre-wrap break-words leading-relaxed">{m.text}</p>}
        <span className={cn('float-right ml-3 mt-1 inline-flex items-center gap-1 text-[10px]', mine ? 'text-zinc-500 dark:text-emerald-200/70' : 'text-muted-foreground')}>
          {clock(m.createdAt)}
          {mine && (m.failed ? <AlertCircle className="h-3.5 w-3.5 text-rose-500" />
            : m.pending ? <Clock3 className="h-3 w-3" />
              : read ? <CheckCheck className="h-3.5 w-3.5 text-sky-500" />
                : <Check className="h-3.5 w-3.5" />)}
        </span>
        {m.failed && (
          <button type="button" onClick={m.retry} className="clear-both mt-1 flex items-center gap-1 text-[11px] font-semibold text-rose-600">
            <RotateCw className="h-3 w-3" /> {m.failed} · tap to retry
          </button>
        )}
      </div>
    </motion.div>
  )
}
