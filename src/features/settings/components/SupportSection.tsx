import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, Reorder, motion } from 'framer-motion'
import {
  CalendarClock, ChevronDown, Clock, Copy, ExternalLink, GripVertical, HelpCircle, LifeBuoy, Loader2, Mail, MessageCircle, MessagesSquare,
  Phone, Plus, RotateCcw, Save, Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import axiosInstance from '@/api/axios'
import { cn } from '@/lib/utils'
import { formatRelative } from '@/utils/helpers/date'
import { apiError } from '../api/settings-overview.api'
import { Card, Explain, SectionHead, Switch } from './SettingsBits'

interface Faq { id: string; q: string; a: string }
type ChannelKey = 'call' | 'whatsapp' | 'email' | 'chat'
type Channels = Record<ChannelKey, boolean>
type DayKey = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN'
interface DayHours { day: DayKey; on: boolean; open: string; close: string }
interface Schedule { alwaysOpen: boolean; days: DayHours[] }
interface SupportInfo {
  phone: string; whatsapp: string; email: string; hours: string; note: string; whatsappMessage: string
  faqs: { q: string; a: string }[]; channels?: Partial<Channels>; schedule?: Schedule
  defaults?: Omit<SupportInfo, 'defaults' | 'updatedAt'>; updatedAt?: string
}

const KEY = ['settings', 'support']
const INPUT = 'block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:opacity-50'
const TIME = 'h-9 rounded-lg border border-border bg-background px-2 text-sm tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-40'
const uid = () => Math.random().toString(36).slice(2, 10)
const pretty = (d: string) => (d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : d)
const digits = (s: string) => s.replace(/\D/g, '').slice(-10)

const DAYS: DayKey[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const DAY_NAME: Record<DayKey, string> = { MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday' }
const DAY_SHORT: Record<DayKey, string> = { MON: 'Mon', TUE: 'Tue', WED: 'Wed', THU: 'Thu', FRI: 'Fri', SAT: 'Sat', SUN: 'Sun' }
const ALL_ON: Channels = { call: true, whatsapp: true, email: true, chat: true }

const week = (open: string, close: string, on: (d: DayKey) => boolean = () => true): Schedule =>
  ({ alwaysOpen: false, days: DAYS.map((day) => ({ day, on: on(day), open, close })) })
const DEFAULT_SCHEDULE = week('09:00', '21:00')

const PRESETS: { label: string; make: () => Schedule }[] = [
  { label: 'Every day · 9 AM – 9 PM', make: () => week('09:00', '21:00') },
  { label: 'Mon–Sat · 9 AM – 9 PM', make: () => week('09:00', '21:00', (d) => d !== 'SUN') },
  { label: 'Weekdays · 9 AM – 6 PM', make: () => week('09:00', '18:00', (d) => d !== 'SAT' && d !== 'SUN') },
  { label: 'Always open (24/7)', make: () => ({ ...week('09:00', '21:00'), alwaysOpen: true }) },
]

function normaliseSchedule(s?: Schedule): Schedule {
  if (!s || !Array.isArray(s.days)) return DEFAULT_SCHEDULE
  const by = new Map(s.days.map((d) => [d.day, d]))
  return { alwaysOpen: !!s.alwaysOpen, days: DAYS.map((day) => ({ day, on: by.get(day)?.on ?? true, open: by.get(day)?.open ?? '09:00', close: by.get(day)?.close ?? '21:00' })) }
}

function prettyTime(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  if (Number.isNaN(h)) return hhmm
  const ap = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 || 12
  return m ? `${h12}:${String(m).padStart(2, '0')} ${ap}` : `${h12} ${ap}`
}

/** Same wording the server writes into the app's "hours" line. */
function describe(s: Schedule): string {
  if (s.alwaysOpen) return 'Open 24 hours, every day'
  const parts: string[] = []
  let i = 0
  while (i < s.days.length) {
    const d = s.days[i]
    if (!d.on) { i++; continue }
    let j = i
    while (j + 1 < s.days.length && s.days[j + 1].on && s.days[j + 1].open === d.open && s.days[j + 1].close === d.close) j++
    const range = `${prettyTime(d.open)} – ${prettyTime(d.close)}`
    const label = i === j ? DAY_SHORT[d.day] : `${DAY_SHORT[d.day]}–${DAY_SHORT[s.days[j].day]}`
    parts.push(`${i === 0 && j === s.days.length - 1 ? 'Every day,' : label} ${range}`)
    i = j + 1
  }
  return parts.join(' · ')
}

/** India-time "open right now?" plus a short line for when that changes. */
function statusNow(s: Schedule): { open: boolean; text: string } {
  if (s.alwaysOpen) return { open: true, text: 'Open now · 24/7' }
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date())
  const wd = (parts.find((p) => p.type === 'weekday')?.value ?? 'Mon').toUpperCase().slice(0, 3) as DayKey
  const now = `${parts.find((p) => p.type === 'hour')?.value ?? '00'}:${parts.find((p) => p.type === 'minute')?.value ?? '00'}`.replace(/^24/, '00')
  const idx = DAYS.indexOf(wd)
  const today = s.days[idx]
  if (today?.on && now >= today.open && now < today.close) return { open: true, text: `Open now · until ${prettyTime(today.close)}` }
  for (let k = 0; k < 8; k++) {
    const d = s.days[(idx + k) % 7]
    if (!d?.on) continue
    if (k === 0 && now >= d.open) continue
    return { open: false, text: `Closed · opens ${k === 0 ? 'today' : k === 1 ? 'tomorrow' : DAY_SHORT[d.day]} ${prettyTime(d.open)}` }
  }
  return { open: false, text: 'Closed' }
}

function scheduleProblem(s: Schedule): string | null {
  if (s.alwaysOpen) return null
  if (!s.days.some((d) => d.on)) return 'Switch on at least one day, or choose Always open.'
  const bad = s.days.find((d) => d.on && !(d.close > d.open))
  return bad ? `On ${DAY_NAME[bad.day]} the closing time must be after the opening time.` : null
}

/** A phone-sized copy of the customer app's Help & Support screen, updating as the admin types. */
function AppPreview({ s, ch, sched, faqs }: { s: Omit<SupportInfo, 'faqs'>; ch: Channels; sched: Schedule; faqs: Faq[] }) {
  const [open, setOpen] = useState<string | null>(faqs[0]?.id ?? null)
  const status = statusNow(sched)
  const ways = [
    ch.call && s.phone && { icon: Phone, label: 'Call us', value: pretty(s.phone), tone: 'from-sky-400 to-indigo-600' },
    ch.whatsapp && s.whatsapp && { icon: MessageCircle, label: 'WhatsApp', value: pretty(s.whatsapp), tone: 'from-emerald-400 to-green-600' },
    ch.email && s.email && { icon: Mail, label: 'Email', value: s.email, tone: 'from-[#e01a00] to-[#ff6a00]' },
  ].filter(Boolean) as { icon: typeof Phone; label: string; value: string; tone: string }[]
  return (
    <div className="mx-auto w-full max-w-[290px] rounded-[2.4rem] border-[10px] border-zinc-900 bg-[#FFF8F3] shadow-2xl dark:border-zinc-700">
      <div className="mx-auto mt-1.5 h-5 w-24 rounded-full bg-zinc-900 dark:bg-zinc-700" />
      <div className="max-h-[540px] overflow-y-auto px-4 pb-6 pt-3 text-zinc-900 [scrollbar-width:none]">
        <p className="text-base font-bold">Help & Support</p>
        <div className="mt-3 rounded-2xl bg-gradient-to-br from-[#e01a00] to-[#ff6a00] p-4 text-white shadow-lg shadow-orange-500/30">
          <LifeBuoy className="h-6 w-6" />
          <p className="mt-2 text-sm font-bold">We’re here to help</p>
          <p className="text-[11px] text-white/85">{s.note || 'Reach us any way you like.'}</p>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
            <span className={cn('h-1.5 w-1.5 rounded-full', status.open ? 'bg-emerald-300' : 'bg-white/60')} />{status.text}
          </p>
        </div>
        {ch.chat && (
          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-3 shadow-sm">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 text-white"><MessagesSquare className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1"><span className="block text-xs font-bold">Chat with us</span><span className="block truncate text-[11px] text-zinc-500">Message us in the app</span></span>
            <span className="text-zinc-300">›</span>
          </div>
        )}
        <div className="mt-3 space-y-2">
          {ways.map((w, i) => (
            <motion.div key={w.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
              <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white', w.tone)}><w.icon className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{w.label}</span><span className="block truncate text-[11px] text-zinc-500">{w.value}</span></span>
              <span className="text-zinc-300">›</span>
            </motion.div>
          ))}
        </div>
        {!sched.alwaysOpen && (
          <div className="mt-3 rounded-2xl bg-white p-3 shadow-sm">
            <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold"><Clock className="h-3 w-3" />Support hours</p>
            {sched.days.map((d) => (
              <p key={d.day} className="flex justify-between py-0.5 text-[10.5px] text-zinc-600">
                <span>{DAY_SHORT[d.day]}</span><span>{d.on ? `${prettyTime(d.open)} – ${prettyTime(d.close)}` : 'Closed'}</span>
              </p>
            ))}
          </div>
        )}
        {faqs.length > 0 && <p className="mb-2 mt-4 text-xs font-bold">Common questions</p>}
        <div className="space-y-1.5">
          {faqs.map((f) => (
            <div key={f.id} className="overflow-hidden rounded-xl bg-white shadow-sm">
              <button type="button" onClick={() => setOpen(open === f.id ? null : f.id)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left">
                <span className="flex-1 text-[11px] font-semibold">{f.q || 'Question'}</span>
                <ChevronDown className={cn('h-3.5 w-3.5 text-zinc-400 transition-transform', open === f.id && 'rotate-180')} />
              </button>
              <AnimatePresence initial={false}>
                {open === f.id && (
                  <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden px-3 pb-2.5 text-[11px] leading-relaxed text-zinc-600">{f.a || 'Answer'}</motion.p>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** One way to reach the team: switch on the right, its detail underneath (dimmed while off). */
function ChannelCard({ icon: Icon, tone, title, on, onToggle, offText, children }: {
  icon: typeof Phone; tone: string; title: string; on: boolean; onToggle: (v: boolean) => void; offText: string; children?: React.ReactNode
}) {
  return (
    <div className={cn('rounded-2xl border p-3.5 transition-colors', on ? 'border-border bg-card' : 'border-dashed border-border bg-muted/40')}>
      <div className="flex items-center gap-3">
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm transition-opacity', tone, !on && 'opacity-40 grayscale')}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-foreground">{title}</span>
          <span className={cn('block text-[11px]', on ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground')}>{on ? 'Shown in the app' : offText}</span>
        </span>
        <Switch on={on} onChange={onToggle} label={`${title} in the app`} />
      </div>
      {children && <div className={cn('mt-3 transition-opacity', !on && 'opacity-60')}>{children}</div>}
    </div>
  )
}

export function SupportSection() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: KEY, queryFn: () => axiosInstance.get<SupportInfo>('/api/admin/settings/support').then((r) => r.data), meta: { suppressError: true } })
  if (q.isLoading || !q.data) return <div className="h-96 animate-pulse rounded-2xl bg-muted" />
  return <SupportForm key={q.data.updatedAt ?? 'defaults'} data={q.data} onSaved={() => void qc.invalidateQueries({ queryKey: KEY })} />
}

function SupportForm({ data, onSaved }: { data: SupportInfo; onSaved: () => void }) {
  const [s, setS] = useState({ phone: data.phone ?? '', whatsapp: data.whatsapp ?? '', email: data.email ?? '', note: data.note ?? '', whatsappMessage: data.whatsappMessage ?? '' })
  const [ch, setCh] = useState<Channels>({ ...ALL_ON, ...(data.channels ?? {}) })
  const [sched, setSched] = useState<Schedule>(() => normaliseSchedule(data.schedule))
  const [sameWa, setSameWa] = useState(!!data.phone && data.phone === data.whatsapp)
  const [faqs, setFaqs] = useState<Faq[]>(() => (data.faqs ?? []).map((f) => ({ id: uid(), ...f })))
  const [openFaq, setOpenFaq] = useState<string | null>(null)
  const set = (k: keyof typeof s, v: string) => setS((p) => ({ ...p, [k]: v }))
  const toggle = (k: ChannelKey, v: boolean) => setCh((p) => ({ ...p, [k]: v }))
  const setDay = (day: DayKey, patch: Partial<DayHours>) => setSched((p) => ({ ...p, days: p.days.map((d) => (d.day === day ? { ...d, ...patch } : d)) }))
  const wa = sameWa ? s.phone : s.whatsapp
  const view = { ...s, hours: describe(sched), whatsapp: digits(wa), phone: digits(s.phone) }

  const save = useMutation({
    mutationFn: () => axiosInstance.put('/api/admin/settings/support', {
      ...s, phone: digits(s.phone), whatsapp: digits(wa), hours: describe(sched), channels: ch, schedule: sched,
      faqs: faqs.map(({ q, a }) => ({ q, a })),
    }),
    meta: { suppressError: true },
    onSuccess: () => { toast.success('Saved — the app shows the new details within a few minutes.'); onSaved() },
    onError: (e) => toast.error(apiError(e, 'Couldn’t save the support details.')),
  })

  const resetDefaults = () => {
    const d = data.defaults
    if (!d) return
    setS({ phone: d.phone, whatsapp: d.whatsapp, email: d.email, note: d.note, whatsappMessage: d.whatsappMessage })
    setCh({ ...ALL_ON, ...(d.channels ?? {}) })
    setSched(normaliseSchedule(d.schedule))
    setSameWa(d.phone === d.whatsapp)
    setFaqs(d.faqs.map((f) => ({ id: uid(), ...f })))
    toast('Defaults loaded — press Save to use them.')
  }

  const phoneOk = ch.call ? /^[6-9]\d{9}$/.test(digits(s.phone)) : !s.phone || /^[6-9]\d{9}$/.test(digits(s.phone))
  const waOk = ch.whatsapp ? /^[6-9]\d{9}$/.test(digits(wa)) : !wa || /^[6-9]\d{9}$/.test(digits(wa))
  const emailOk = ch.email ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email.trim()) : !s.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email.trim())
  const faqOk = faqs.every((f) => (f.q.trim() && f.a.trim()) || (!f.q.trim() && !f.a.trim()))
  const anyOn = ch.call || ch.whatsapp || ch.email || ch.chat
  const schedErr = scheduleProblem(sched)
  const valid = phoneOk && waOk && emailOk && faqOk && anyOn && !schedErr
  const status = statusNow(sched)
  const onCount = [ch.call, ch.whatsapp, ch.email, ch.chat].filter(Boolean).length

  return (
    <div className="flex flex-col gap-4">
      <SectionHead icon={LifeBuoy} tone="bg-gradient-to-br from-[#e01a00] to-[#ff6a00] shadow-orange-500/30" title="Help & Support"
        body="What customers see on the app’s Help & Support screen (Profile → Help & Support): which ways they can reach you, when you’re available, and answers to common questions."
        right={data.updatedAt ? <span className="text-xs text-muted-foreground">Last saved {formatRelative(data.updatedAt)}</span> : <span className="text-xs text-muted-foreground">Showing the built-in details</span>} />

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">Ways to reach you</p>
              <span className="text-xs text-muted-foreground">{onCount} of 4 shown in the app</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <ChannelCard icon={Phone} tone="from-sky-400 to-indigo-600" title="Call" on={ch.call} onToggle={(v) => toggle('call', v)} offText="Hidden — customers can’t call">
                <input className={cn(INPUT, !phoneOk && 'border-destructive')} value={s.phone} onChange={(e) => set('phone', e.target.value)} placeholder="8143604709" inputMode="tel" aria-label="Phone number" />
                {!phoneOk && <span className="mt-1 block text-[11px] text-destructive">Use a 10-digit mobile number.</span>}
              </ChannelCard>
              <ChannelCard icon={MessageCircle} tone="from-emerald-400 to-green-600" title="WhatsApp" on={ch.whatsapp} onToggle={(v) => toggle('whatsapp', v)} offText="Hidden — no WhatsApp button">
                <input className={cn(INPUT, !waOk && 'border-destructive')} value={wa} disabled={sameWa} onChange={(e) => set('whatsapp', e.target.value)} placeholder="8143604709" inputMode="tel" aria-label="WhatsApp number" />
                <span className="mt-1.5 flex items-center gap-2 text-xs">
                  <input type="checkbox" className="h-3.5 w-3.5 accent-[#e01a00]" checked={sameWa} onChange={(e) => { setSameWa(e.target.checked); if (!e.target.checked) set('whatsapp', s.phone) }} />
                  Same as phone
                </span>
              </ChannelCard>
              <ChannelCard icon={Mail} tone="from-[#e01a00] to-[#ff6a00]" title="Email" on={ch.email} onToggle={(v) => toggle('email', v)} offText="Hidden — no email option">
                <input className={cn(INPUT, !emailOk && 'border-destructive')} value={s.email} onChange={(e) => set('email', e.target.value)} placeholder="support@…" inputMode="email" aria-label="Email address" />
                {!emailOk && <span className="mt-1 block text-[11px] text-destructive">That email doesn’t look right.</span>}
              </ChannelCard>
              <ChannelCard icon={MessagesSquare} tone="from-emerald-400 to-teal-600" title="In-app chat" on={ch.chat} onToggle={(v) => toggle('chat', v)} offText="Hidden — no “Chat with us”">
                <p className="text-[11px] leading-relaxed text-muted-foreground">Customers message you inside the app; you reply from <span className="font-semibold text-foreground">Support chat</span>. Chats already open stay readable.</p>
              </ChannelCard>
            </div>
            {!anyOn && <p className="mt-3 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">Keep at least one way switched on so customers can reach you.</p>}
            <div className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-foreground"><HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />Short note</span>
                <input className={INPUT} value={s.note} maxLength={160} onChange={(e) => set('note', e.target.value)} placeholder="We usually reply within a few hours." />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-foreground"><MessageCircle className="h-3.5 w-3.5 text-muted-foreground" />WhatsApp starter message</span>
                <input className={INPUT} value={s.whatsappMessage} maxLength={160} disabled={!ch.whatsapp} onChange={(e) => set('whatsappMessage', e.target.value)} placeholder="Hi Strike team, I need help with " />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3 text-xs">
              <span className="text-muted-foreground">Try them:</span>
              {ch.call && view.phone && <a href={`tel:+91${view.phone}`} className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 font-medium hover:bg-muted/70"><Phone className="h-3 w-3" />Call<ExternalLink className="h-3 w-3 opacity-50" /></a>}
              {ch.whatsapp && view.whatsapp && <a href={`https://wa.me/91${view.whatsapp}?text=${encodeURIComponent(s.whatsappMessage)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 font-medium text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-300"><MessageCircle className="h-3 w-3" />WhatsApp<ExternalLink className="h-3 w-3 opacity-50" /></a>}
              {ch.email && s.email && emailOk && <a href={`mailto:${s.email.trim()}?subject=${encodeURIComponent('Help with Strike')}`} className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 font-medium hover:bg-muted/70"><Mail className="h-3 w-3" />Email<ExternalLink className="h-3 w-3 opacity-50" /></a>}
            </div>
          </Card>

          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground"><CalendarClock className="h-4 w-4 text-muted-foreground" />When you’re available <span className="font-normal text-muted-foreground">· India time</span></p>
              <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', status.open ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-muted text-muted-foreground')}>
                <span className={cn('h-2 w-2 rounded-full', status.open ? 'animate-pulse bg-emerald-500' : 'bg-muted-foreground/50')} />{status.text}
              </span>
            </div>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button key={p.label} type="button" onClick={() => setSched(p.make())}
                  className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground">{p.label}</button>
              ))}
            </div>
            <label className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
              <span><span className="block text-sm font-medium text-foreground">Always open</span><span className="block text-[11px] text-muted-foreground">Shows “Open 24 hours, every day”</span></span>
              <Switch on={sched.alwaysOpen} onChange={(v) => setSched((p) => ({ ...p, alwaysOpen: v }))} label="Always open" />
            </label>
            <div className={cn('divide-y divide-border rounded-xl border border-border', sched.alwaysOpen && 'pointer-events-none opacity-40')}>
              {sched.days.map((d, i) => {
                const bad = d.on && !(d.close > d.open)
                return (
                  <div key={d.day} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
                    <Switch on={d.on} onChange={(v) => setDay(d.day, { on: v })} label={`${DAY_NAME[d.day]} open`} />
                    <span className="w-24 text-sm font-medium text-foreground">{DAY_NAME[d.day]}</span>
                    {d.on ? (
                      <span className="flex flex-1 flex-wrap items-center gap-2">
                        <input type="time" className={cn(TIME, bad && 'border-destructive')} value={d.open} onChange={(e) => setDay(d.day, { open: e.target.value })} aria-label={`${DAY_NAME[d.day]} opens`} />
                        <span className="text-xs text-muted-foreground">to</span>
                        <input type="time" className={cn(TIME, bad && 'border-destructive')} value={d.close} onChange={(e) => setDay(d.day, { close: e.target.value })} aria-label={`${DAY_NAME[d.day]} closes`} />
                        {i === 0 && (
                          <button type="button" title="Use Monday’s hours for every open day" onClick={() => setSched((p) => ({ ...p, days: p.days.map((x) => (x.on ? { ...x, open: d.open, close: d.close } : x)) }))}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/10"><Copy className="h-3 w-3" />Copy to all</button>
                        )}
                      </span>
                    ) : <span className="flex-1 text-xs text-muted-foreground">Closed</span>}
                  </div>
                )
              })}
            </div>
            <p className={cn('mt-2 text-xs', schedErr ? 'text-destructive' : 'text-muted-foreground')}>
              {schedErr ?? <>Customers see: <span className="font-medium text-foreground">{describe(sched)}</span></>}
            </p>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">Common questions <span className="font-normal text-muted-foreground">· {faqs.length}/20 · drag to reorder</span></p>
              <button type="button" disabled={faqs.length >= 20} onClick={() => { const f = { id: uid(), q: '', a: '' }; setFaqs((x) => [...x, f]); setOpenFaq(f.id) }}
                className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/15 disabled:opacity-50"><Plus className="h-3.5 w-3.5" />Add question</button>
            </div>
            {faqs.length === 0 ? <p className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground">No questions — the app shows only the contact options.</p> : (
              <Reorder.Group axis="y" values={faqs} onReorder={setFaqs} className="space-y-2">
                {faqs.map((f, i) => {
                  const open = openFaq === f.id
                  const incomplete = !!(f.q.trim() || f.a.trim()) && !(f.q.trim() && f.a.trim())
                  return (
                    <Reorder.Item key={f.id} value={f} className={cn('rounded-xl border bg-card', incomplete ? 'border-amber-400' : 'border-border')}>
                      <div className="flex items-center gap-2 px-2.5 py-2">
                        <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground active:cursor-grabbing" />
                        <span className="w-5 text-xs font-bold text-muted-foreground">{i + 1}</span>
                        <button type="button" onClick={() => setOpenFaq(open ? null : f.id)} className="min-w-0 flex-1 truncate text-left text-sm font-medium text-foreground">{f.q || <span className="text-muted-foreground">New question</span>}</button>
                        <button type="button" onClick={() => setFaqs((x) => x.filter((y) => y.id !== f.id))} title="Remove" className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-red-500/10 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                        <ChevronDown onClick={() => setOpenFaq(open ? null : f.id)} className={cn('h-4 w-4 cursor-pointer text-muted-foreground transition-transform', open && 'rotate-180')} />
                      </div>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                            <div className="space-y-2 border-t border-border p-3">
                              <input className={INPUT} value={f.q} maxLength={160} placeholder="Question" autoFocus
                                onChange={(e) => setFaqs((x) => x.map((y) => (y.id === f.id ? { ...y, q: e.target.value } : y)))} />
                              <textarea className={cn(INPUT, 'resize-none')} rows={3} value={f.a} maxLength={800} placeholder="Answer, in plain words"
                                onChange={(e) => setFaqs((x) => x.map((y) => (y.id === f.id ? { ...y, a: e.target.value } : y)))} />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </Reorder.Item>
                  )
                })}
              </Reorder.Group>
            )}
            {!faqOk && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Each question needs an answer (or remove it).</p>}
          </Card>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {data.defaults && <button type="button" onClick={resetDefaults} className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"><RotateCcw className="h-4 w-4" />Use the built-in details</button>}
            <motion.button type="button" whileTap={{ scale: 0.97 }} disabled={!valid || save.isPending} onClick={() => save.mutate()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e01a00] to-[#ff6a00] px-5 py-2 text-sm font-semibold text-white shadow-md shadow-red-500/20 disabled:opacity-50">
              {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save
            </motion.button>
          </div>
          <Explain icon={HelpCircle}>Switched-off options disappear from the app straight away for new visits (within about 5 minutes for phones that already loaded the screen). The app works before sign-in and during maintenance, so customers can always reach you.</Explain>
        </div>

        <aside className="xl:sticky xl:top-20 xl:self-start">
          <p className="mb-3 text-center text-xs font-semibold text-muted-foreground">What customers see</p>
          <AppPreview s={view} ch={ch} sched={sched} faqs={faqs} />
        </aside>
      </div>
    </div>
  )
}
