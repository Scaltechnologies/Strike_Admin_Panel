import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { BellRing, CheckCircle2, Clock3, Inbox, Keyboard, MessageCircle, MessagesSquare, Smartphone, Timer, Zap, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth-store'
import { AnimatedNumber } from '@/features/dashboard/components/dashboard-ui'
import { useChatList, type ChatFilter } from './api/support-chat.api'
import { ChatList } from './components/ChatList'
import { ChatThreadPane } from './components/ChatThreadPane'
import { useSupportChatStore } from './support-chat-store'
import { shortDuration, waitedSeconds } from './utils/chat-meta'

function Kpi({ icon: Icon, label, value, text, tone, pulse }: { icon: LucideIcon; label: string; value?: number; text?: string; tone: string; pulse?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 backdrop-blur-md">
      <span className={cn('relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg', tone)}>
        {pulse && <span className="absolute inset-0 animate-ping rounded-xl bg-emerald-400/40" aria-hidden />}
        <Icon className="relative h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-lg font-bold leading-none text-white">{text ?? (value == null ? '—' : <AnimatedNumber value={value} />)}</span>
        <span className="mt-1 block line-clamp-2 text-[11px] leading-snug text-white/60 sm:truncate">{label}</span>
      </span>
    </div>
  )
}

export function SupportChatPage({ chat }: { chat?: number }) {
  const navigate = useNavigate()
  const myName = useAuthStore((s) => s.user?.name)
  const [filter, setFilter] = useState<ChatFilter>('OPEN')
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [infoOpen, setInfoOpen] = useState(true)
  const setOpenChatId = useSupportChatStore((s) => s.setOpenChatId)

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q.trim()), 300)
    return () => window.clearTimeout(t)
  }, [q])

  const list = useChatList(filter, debounced)
  const chats = useMemo(() => list.data?.chats ?? [], [list.data])
  const s = list.data?.summary

  useEffect(() => {
    setOpenChatId(chat ?? null)
    return () => setOpenChatId(null)
  }, [chat, setOpenChatId])

  const open = (id: number | undefined) => void navigate({ to: '/support', search: { chat: id }, replace: !!chat })
  const oldest = waitedSeconds(s?.oldestWaitingSince)

  return (
    <div className="space-y-4">
      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-zinc-950 p-5 text-white shadow-xl sm:p-6">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-500/30 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl" aria-hidden />
        <motion.div className="pointer-events-none absolute right-8 top-6 text-white/[0.06]" animate={{ y: [0, -8, 0], rotate: [0, 4, 0] }} transition={{ duration: 6, repeat: Infinity }} aria-hidden>
          <MessagesSquare className="h-32 w-32" />
        </motion.div>
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-green-600 shadow-lg shadow-emerald-500/30">
              <MessagesSquare className="h-7 w-7" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Support chat</h1>
              <p className="mt-0.5 max-w-xl text-sm text-white/65">Customers write from Profile → Help & Support → Chat with us. New messages ring here; your replies reach their phone as a notification.</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            Customers see you as online
          </span>
        </div>
        <div className="relative mt-5 grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
          <Kpi icon={Inbox} label="Waiting for a reply" value={s?.waiting} tone="from-emerald-400 to-green-600" pulse={(s?.waiting ?? 0) > 0} />
          <Kpi icon={Clock3} label="Longest wait" text={s?.oldestWaitingSince ? shortDuration(oldest) : '—'} tone={oldest >= 3600 ? 'from-rose-500 to-red-600' : 'from-amber-400 to-orange-600'} />
          <Kpi icon={MessageCircle} label="Unread messages" value={s?.unread} tone="from-sky-400 to-indigo-600" />
          <Kpi icon={MessagesSquare} label="Open chats" value={s?.open} tone="from-violet-500 to-fuchsia-600" />
          <Kpi icon={CheckCircle2} label="Resolved today" value={s?.resolvedToday} tone="from-teal-400 to-cyan-600" />
          <Kpi icon={Timer} label="Avg. reply (7 days)" text={s?.avgReplySeconds != null ? shortDuration(s.avgReplySeconds) : '—'} tone="from-pink-400 to-rose-500" />
        </div>
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="flex h-[calc(100dvh-7rem)] min-h-[560px] overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className={cn('h-full w-full shrink-0 border-r border-border lg:w-[350px]', chat ? 'hidden lg:block' : 'block')}>
          <ChatList chats={chats} summary={s} loading={list.isLoading} filter={filter} onFilter={setFilter} q={q} onQ={setQ} activeId={chat ?? null} onOpen={open} />
        </div>
        <div className={cn('min-w-0 flex-1', chat ? 'block' : 'hidden lg:block')}>
          {chat ? (
            <ChatThreadPane key={chat} chatId={chat} myName={myName} infoOpen={infoOpen} onToggleInfo={() => setInfoOpen((v) => !v)}
              onBack={() => void navigate({ to: '/support', search: {} })} />
          ) : (
            <EmptyPane />
          )}
        </div>
      </motion.section>
    </div>
  )
}

function EmptyPane() {
  const tips: { icon: LucideIcon; title: string; body: string }[] = [
    { icon: BellRing, title: 'You’ll hear new messages', body: 'A chat sound plays and a card pops up, even on another page of the panel.' },
    { icon: Smartphone, title: 'Replies reach their phone', body: 'Each reply is pushed to the customer with its own chat sound, like a messaging app.' },
    { icon: Zap, title: 'Quick replies', body: 'Type / in the reply box to drop in a saved answer. {name} fills in their first name.' },
    { icon: Keyboard, title: 'Fast keys', body: 'Enter sends, Shift + Enter adds a line, paste a screenshot to send it.' },
  ]
  return (
    <div className="chat-wallpaper flex h-full flex-col items-center justify-center p-8 text-center">
      <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-400 to-green-600 text-white shadow-xl shadow-emerald-500/30">
        <MessagesSquare className="h-9 w-9" />
      </motion.span>
      <h2 className="mt-5 text-lg font-bold text-foreground">Pick a chat to reply</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">Chats waiting longest show an amber or red timer. Resolve a chat when the customer is sorted.</p>
      <div className="mt-8 grid w-full max-w-2xl gap-3 sm:grid-cols-2">
        {tips.map((t, i) => (
          <motion.div key={t.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.06 }}
            className="flex gap-3 rounded-2xl border border-border bg-background/90 p-4 text-left shadow-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><t.icon className="h-4 w-4" /></span>
            <span>
              <span className="block text-sm font-semibold text-foreground">{t.title}</span>
              <span className="block text-xs text-muted-foreground">{t.body}</span>
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
