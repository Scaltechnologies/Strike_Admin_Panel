import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { format, isToday, isYesterday, differenceInCalendarDays } from 'date-fns'

/** "10:42 am" */
export const clock = (iso: string) => format(new Date(iso), 'h:mm a').toLowerCase()

/** List time: "10:42 am" today, "Yesterday", weekday this week, otherwise "12 Dec". */
export function listTime(iso: string) {
  const d = new Date(iso)
  if (isToday(d)) return clock(iso)
  if (isYesterday(d)) return 'Yesterday'
  if (differenceInCalendarDays(new Date(), d) < 7) return format(d, 'EEEE')
  return format(d, 'd MMM')
}

/** Separator between days in a conversation. */
export function dayLabel(iso: string) {
  const d = new Date(iso)
  if (isToday(d)) return 'Today'
  if (isYesterday(d)) return 'Yesterday'
  return format(d, differenceInCalendarDays(new Date(), d) < 7 ? 'EEEE' : 'd MMMM yyyy')
}

/** "4m", "2h 5m", "3d" */
export function shortDuration(seconds: number) {
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return m % 60 ? `${h}h ${m % 60}m` : `${h}h`
  return `${Math.floor(h / 24)}d`
}

export const waitedSeconds = (since: string | null | undefined) =>
  since ? (Date.now() - new Date(since).getTime()) / 1000 : 0

/** amber after 15 minutes, red after an hour. */
export function waitTone(seconds: number) {
  if (seconds >= 3600) return 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
  if (seconds >= 900) return 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
  return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
}

export function initials(name: string | null | undefined, mobile?: string | null) {
  const n = (name ?? '').trim()
  if (!n) return mobile ? mobile.slice(-2) : '?'
  const parts = n.split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

const TONES = [
  'from-sky-400 to-indigo-600', 'from-emerald-400 to-teal-600', 'from-fuchsia-500 to-pink-600',
  'from-amber-400 to-orange-600', 'from-violet-500 to-purple-700', 'from-rose-400 to-red-600', 'from-cyan-400 to-blue-600',
]
export const avatarTone = (id: number) => TONES[Math.abs(id) % TONES.length]

export const displayName = (name: string | null | undefined, mobile: string | null | undefined) =>
  name?.trim() || (mobile ? `+91 ${mobile.slice(0, 5)} ${mobile.slice(5)}` : 'Customer')

export const firstName = (name: string | null | undefined) => (name ?? '').trim().split(/\s+/)[0] || 'there'

export const newClientId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export const EMOJIS = ['🙂', '😊', '👍', '🙏', '🎉', '✅', '❤️', '😅', '😔', '👋', '🙌', '⏳', '📸', '💳', '🍽️', '☕', '🔥', '⭐', '👌', '🤝', '📞', '✉️', '💡', '🚀']

// ── Quick replies (kept on this computer) ─────────────────────────────────────

export interface QuickReply { id: string; title: string; text: string }

const DEFAULT_REPLIES: QuickReply[] = [
  { id: 'hi', title: 'Greeting', text: 'Hi {name}! 👋 Thanks for reaching out to Strike. How can I help you today?' },
  { id: 'check', title: 'Checking', text: 'Thanks {name}, give me a couple of minutes while I check this for you. ⏳' },
  { id: 'screenshot', title: 'Ask for screenshot', text: 'Could you please send a screenshot of the payment or the screen where you see the problem? 📸' },
  { id: 'card', title: 'Card is now visible', text: 'All sorted! Your card is now showing in the app under My Cards. Please pull down to refresh if you don’t see it yet.' },
  { id: 'refund', title: 'Refund started', text: 'I’ve started your refund. It usually reaches your account in 5–7 working days. 🙏' },
  { id: 'bye', title: 'Anything else?', text: 'Is there anything else I can help you with, {name}? 😊' },
]

interface QuickReplyState {
  replies: QuickReply[]
  add: (r: Omit<QuickReply, 'id'>) => void
  remove: (id: string) => void
  reset: () => void
}

export const useQuickReplies = create<QuickReplyState>()(
  persist(
    (set) => ({
      replies: DEFAULT_REPLIES,
      add: (r) => set((s) => ({ replies: [...s.replies, { ...r, id: newClientId() }] })),
      remove: (id) => set((s) => ({ replies: s.replies.filter((r) => r.id !== id) })),
      reset: () => set({ replies: DEFAULT_REPLIES }),
    }),
    { name: 'strike-support-quick-replies' },
  ),
)

export const fillReply = (text: string, customerName: string | null | undefined) =>
  text.replace(/\{name\}/g, firstName(customerName) === 'there' ? '' : firstName(customerName)).replace(/\s+([!,.?])/g, '$1')
