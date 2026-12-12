import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, Reorder, motion } from 'framer-motion'
import {
  ChevronDown, Clock, ExternalLink, GripVertical, HelpCircle, LifeBuoy, Loader2, Mail, MessageCircle, Phone, Plus, RotateCcw, Save, Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import axiosInstance from '@/api/axios'
import { cn } from '@/lib/utils'
import { formatRelative } from '@/utils/helpers/date'
import { apiError } from '../api/settings-overview.api'
import { Card, Explain, SectionHead } from './SettingsBits'

interface Faq { id: string; q: string; a: string }
interface SupportInfo {
  phone: string; whatsapp: string; email: string; hours: string; note: string; whatsappMessage: string
  faqs: { q: string; a: string }[]; defaults?: Omit<SupportInfo, 'defaults' | 'updatedAt'>; updatedAt?: string
}

const KEY = ['settings', 'support']
const INPUT = 'block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15'
const uid = () => Math.random().toString(36).slice(2, 10)
const pretty = (d: string) => (d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : d)
const digits = (s: string) => s.replace(/\D/g, '').slice(-10)

function Field({ icon: Icon, label, hint, children }: { icon: typeof Phone; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-foreground"><Icon className="h-3.5 w-3.5 text-muted-foreground" />{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  )
}

/** A phone-sized copy of the customer app's Help & Support screen, updating as the admin types. */
function AppPreview({ s, faqs }: { s: Omit<SupportInfo, 'faqs'>; faqs: Faq[] }) {
  const [open, setOpen] = useState<string | null>(faqs[0]?.id ?? null)
  const ways = [
    s.phone && { icon: Phone, label: 'Call us', value: pretty(s.phone), tone: 'from-sky-400 to-indigo-600' },
    s.whatsapp && { icon: MessageCircle, label: 'WhatsApp', value: pretty(s.whatsapp), tone: 'from-emerald-400 to-green-600' },
    s.email && { icon: Mail, label: 'Email', value: s.email, tone: 'from-[#e01a00] to-[#ff6a00]' },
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
          {s.hours && <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold"><Clock className="h-3 w-3" />{s.hours}</p>}
        </div>
        <div className="mt-3 space-y-2">
          {ways.map((w, i) => (
            <motion.div key={w.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
              <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white', w.tone)}><w.icon className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{w.label}</span><span className="block truncate text-[11px] text-zinc-500">{w.value}</span></span>
              <span className="text-zinc-300">›</span>
            </motion.div>
          ))}
          {ways.length === 0 && <p className="rounded-2xl bg-white p-3 text-center text-[11px] text-zinc-400">Add a phone, WhatsApp or email</p>}
        </div>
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

export function SupportSection() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: KEY, queryFn: () => axiosInstance.get<SupportInfo>('/api/admin/settings/support').then((r) => r.data), meta: { suppressError: true } })
  if (q.isLoading || !q.data) return <div className="h-96 animate-pulse rounded-2xl bg-muted" />
  return <SupportForm key={q.data.updatedAt ?? 'defaults'} data={q.data} onSaved={() => void qc.invalidateQueries({ queryKey: KEY })} />
}

function SupportForm({ data, onSaved }: { data: SupportInfo; onSaved: () => void }) {
  const [s, setS] = useState({ phone: data.phone ?? '', whatsapp: data.whatsapp ?? '', email: data.email ?? '', hours: data.hours ?? '', note: data.note ?? '', whatsappMessage: data.whatsappMessage ?? '' })
  const [sameWa, setSameWa] = useState(!!data.phone && data.phone === data.whatsapp)
  const [faqs, setFaqs] = useState<Faq[]>(() => (data.faqs ?? []).map((f) => ({ id: uid(), ...f })))
  const [openFaq, setOpenFaq] = useState<string | null>(null)
  const set = (k: keyof typeof s, v: string) => setS((p) => ({ ...p, [k]: v }))
  const wa = sameWa ? s.phone : s.whatsapp
  const view = { ...s, whatsapp: digits(wa), phone: digits(s.phone) }

  const save = useMutation({
    mutationFn: () => axiosInstance.put('/api/admin/settings/support', { ...s, phone: digits(s.phone), whatsapp: digits(wa), faqs: faqs.map(({ q, a }) => ({ q, a })) }),
    meta: { suppressError: true },
    onSuccess: () => { toast.success('Saved — the app shows the new details within a few minutes.'); onSaved() },
    onError: (e) => toast.error(apiError(e, 'Couldn’t save the support details.')),
  })

  const resetDefaults = () => {
    const d = data.defaults
    if (!d) return
    setS({ phone: d.phone, whatsapp: d.whatsapp, email: d.email, hours: d.hours, note: d.note, whatsappMessage: d.whatsappMessage })
    setSameWa(d.phone === d.whatsapp)
    setFaqs(d.faqs.map((f) => ({ id: uid(), ...f })))
    toast('Defaults loaded — press Save to use them.')
  }

  const phoneOk = !s.phone || /^[6-9]\d{9}$/.test(digits(s.phone))
  const waOk = !wa || /^[6-9]\d{9}$/.test(digits(wa))
  const emailOk = !s.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email.trim())
  const faqOk = faqs.every((f) => (f.q.trim() && f.a.trim()) || (!f.q.trim() && !f.a.trim()))
  const valid = phoneOk && waOk && emailOk && faqOk && (s.phone || wa || s.email)

  return (
    <div className="flex flex-col gap-4">
      <SectionHead icon={LifeBuoy} tone="bg-gradient-to-br from-[#e01a00] to-[#ff6a00] shadow-orange-500/30" title="Help & Support"
        body="What customers see on the app’s Help & Support screen (Profile → Help & Support): how to reach you and answers to common questions."
        right={data.updatedAt ? <span className="text-xs text-muted-foreground">Last saved {formatRelative(data.updatedAt)}</span> : <span className="text-xs text-muted-foreground">Showing the built-in details</span>} />

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-4">
          <Card>
            <p className="mb-3 text-sm font-semibold text-foreground">How customers reach you</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field icon={Phone} label="Phone" hint={phoneOk ? 'Customers tap to call.' : 'Use a 10-digit mobile number.'}>
                <input className={cn(INPUT, !phoneOk && 'border-destructive')} value={s.phone} onChange={(e) => set('phone', e.target.value)} placeholder="8143604709" inputMode="tel" />
              </Field>
              <Field icon={MessageCircle} label="WhatsApp" hint={waOk ? 'Opens a WhatsApp chat with your starter message.' : 'Use a 10-digit mobile number.'}>
                <input className={cn(INPUT, !waOk && 'border-destructive')} value={wa} disabled={sameWa} onChange={(e) => set('whatsapp', e.target.value)} placeholder="8143604709" inputMode="tel" />
                <span className="mt-1.5 flex items-center gap-2 text-xs">
                  <input type="checkbox" className="h-3.5 w-3.5 accent-[#e01a00]" checked={sameWa} onChange={(e) => { setSameWa(e.target.checked); if (!e.target.checked) set('whatsapp', s.phone) }} />
                  Same as phone
                </span>
              </Field>
              <Field icon={Mail} label="Email" hint={emailOk ? 'Opens their email app, addressed to you.' : 'That email doesn’t look right.'}>
                <input className={cn(INPUT, !emailOk && 'border-destructive')} value={s.email} onChange={(e) => set('email', e.target.value)} placeholder="support@…" inputMode="email" />
              </Field>
              <Field icon={Clock} label="Support hours" hint="Shown under the heading.">
                <input className={INPUT} value={s.hours} maxLength={80} onChange={(e) => set('hours', e.target.value)} placeholder="Every day, 9:00 AM – 9:00 PM" />
              </Field>
              <Field icon={HelpCircle} label="Short note" hint="One line, e.g. how fast you reply.">
                <input className={INPUT} value={s.note} maxLength={160} onChange={(e) => set('note', e.target.value)} placeholder="We usually reply within a few hours." />
              </Field>
              <Field icon={MessageCircle} label="WhatsApp starter message" hint="Pre-filled in the chat; the customer finishes it.">
                <input className={INPUT} value={s.whatsappMessage} maxLength={160} onChange={(e) => set('whatsappMessage', e.target.value)} placeholder="Hi Strike team, I need help with " />
              </Field>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3 text-xs">
              <span className="text-muted-foreground">Try them:</span>
              {view.phone && <a href={`tel:+91${view.phone}`} className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 font-medium hover:bg-muted/70"><Phone className="h-3 w-3" />Call<ExternalLink className="h-3 w-3 opacity-50" /></a>}
              {view.whatsapp && <a href={`https://wa.me/91${view.whatsapp}?text=${encodeURIComponent(s.whatsappMessage)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 font-medium text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-300"><MessageCircle className="h-3 w-3" />WhatsApp<ExternalLink className="h-3 w-3 opacity-50" /></a>}
              {s.email && emailOk && <a href={`mailto:${s.email.trim()}?subject=${encodeURIComponent('Help with Strike')}`} className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 font-medium hover:bg-muted/70"><Mail className="h-3 w-3" />Email<ExternalLink className="h-3 w-3 opacity-50" /></a>}
            </div>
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
          <Explain icon={HelpCircle}>The app also works before sign-in and during maintenance, so customers can always reach you. Changes reach phones within about 5 minutes.</Explain>
        </div>

        <aside className="xl:sticky xl:top-20 xl:self-start">
          <p className="mb-3 text-center text-xs font-semibold text-muted-foreground">What customers see</p>
          <AppPreview s={view} faqs={faqs} />
        </aside>
      </div>
    </div>
  )
}
