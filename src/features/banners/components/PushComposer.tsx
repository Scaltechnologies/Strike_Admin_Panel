import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BellRing, CheckCircle2, Image as ImageIcon, Info, Loader2, Send, Smartphone, Sparkles, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { NameButton } from '@/features/notifications/components/center/Composer'
import { PushImagePicker, type PushPicture } from '@/features/notifications/components/center/PushImagePicker'
import { NAME_TOKEN, fillName, hasName, insertAtCaret } from '@/features/notifications/utils/personalize'
import { apiMessage, useBannerPush } from '../api/banner-studio.api'
import { bannersApi } from '../api/banners.api'
import type { BannerResponse } from '../types/banner.types'

const SAMPLE_NAME = 'Nikhil'

const TITLE_MAX = 65
const TEXT_MAX = 240
const DEFAULT_TEXT = 'Tap to see what’s new on Strike today.'

/** One-tap starting points: an attention-grabbing lead-in for the headline plus a call to action. */
const STYLES: { id: string; label: string; lead: string; cta: string }[] = [
  { id: 'new', label: '✨ New', lead: '✨ New on Strike: ', cta: 'Open the app to check it out.' },
  { id: 'deal', label: '🔥 Deal', lead: '🔥 ', cta: 'Grab it before it’s gone — tap to see.' },
  { id: 'food', label: '🍽️ Food', lead: '🍽️ ', cta: 'Hungry? Tap to see today’s pick.' },
  { id: 'party', label: '🎉 Launch', lead: '🎉 Just launched: ', cta: 'Be one of the first — tap to explore.' },
  { id: 'time', label: '⏰ Ends soon', lead: '⏰ Last chance: ', cta: 'Ends soon — tap to see it now.' },
]

const stripLead = (t: string) => {
  for (const s of STYLES) if (t.startsWith(s.lead)) return t.slice(s.lead.length)
  return t
}

function Counter({ n, max }: { n: number; max: number }) {
  return <span className={cn('tabular-nums text-[11px]', n > max ? 'font-semibold text-red-600' : n > max * 0.85 ? 'text-amber-600' : 'text-muted-foreground')}>{n}/{max}</span>
}

/** Android, pulled down: app line, bold headline, text, then the big picture. */
function AndroidPreview({ title, text, image }: { title: string; text: string; image: string }) {
  return (
    <div className="rounded-[1.4rem] bg-[#1f1f23] p-3 text-white shadow-xl">
      <div className="flex items-center gap-1.5 text-[11px] text-white/60">
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#E01A00] text-[8px] font-black text-white">S</span>
        <span className="font-medium text-[#ff8a6b]">Strike</span><span>· now</span>
      </div>
      <p className="mt-1.5 line-clamp-1 text-[13px] font-semibold">{title || 'Your headline'}</p>
      <p className="line-clamp-2 text-[12px] leading-snug text-white/75">{text || DEFAULT_TEXT}</p>
      <div className="mt-2 overflow-hidden rounded-xl bg-white/5">
        <img src={image} alt="" className="aspect-[2/1] w-full object-cover" />
      </div>
    </div>
  )
}

/** iPhone lock screen: frosted card with the picture as a thumbnail; it opens large on a long-press. */
function IphonePreview({ title, text, image }: { title: string; text: string; image: string }) {
  return (
    <div className="rounded-[1.4rem] bg-white/70 p-3 text-zinc-900 shadow-xl ring-1 ring-black/5 backdrop-blur dark:bg-white/85">
      <div className="flex items-start gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-gradient-to-br from-[#ff6a00] to-[#e01a00] text-xs font-black text-white">S</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-[13px] font-semibold">{title || 'Your headline'}</p>
            <span className="shrink-0 text-[11px] text-zinc-500">now</span>
          </div>
          <p className="line-clamp-3 text-[12px] leading-snug text-zinc-700">{text || DEFAULT_TEXT}</p>
        </div>
        <img src={image} alt="" className="h-9 w-9 shrink-0 rounded-md object-cover" />
      </div>
    </div>
  )
}

export function PushComposer({ banner, onClose }: { banner: BannerResponse | null; onClose: () => void }) {
  return (
    <Dialog open={banner != null} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-4xl">
        {banner && <ComposerBody key={banner.id} banner={banner} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function ComposerBody({ banner, onClose }: { banner: BannerResponse; onClose: () => void }) {
  const [title, setTitle] = useState(banner.title ?? '')
  const [text, setText] = useState(banner.description?.trim() || DEFAULT_TEXT)
  const [style, setStyle] = useState<string | null>(null)
  const [phone, setPhone] = useState<'android' | 'iphone'>('android')
  const [sent, setSent] = useState(false)
  const [picture, setPicture] = useState<PushPicture | null>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const push = useBannerPush()

  const addName = (which: 'title' | 'text') => {
    const el = which === 'title' ? titleRef.current : textRef.current
    const { next, caret } = insertAtCaret(el, which === 'title' ? title : text, NAME_TOKEN, which === 'title' ? TITLE_MAX : TEXT_MAX)
    if (which === 'title') { setTitle(next); setStyle(null) } else setText(next)
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(caret, caret) })
  }

  const applyStyle = (id: string) => {
    const s = STYLES.find((x) => x.id === id)!
    if (style === id) {
      setStyle(null)
      setTitle(stripLead(title))
      return
    }
    setStyle(id)
    setTitle((s.lead + stripLead(title)).slice(0, TITLE_MAX))
    if (!banner.description?.trim() || STYLES.some((x) => x.cta === text) || text === DEFAULT_TEXT) setText(s.cta)
  }

  const t = title.trim()
  const m = text.trim()
  const tooLong = t.length > TITLE_MAX || m.length > TEXT_MAX
  const blocked = !banner.isActive ? 'Switch the banner on first, so customers who tap the push can see it.'
    : banner.vendorId ? 'Store banners can’t be sent to every customer.' : null

  const personal = hasName(t, m)
  const shownTitle = fillName(t, SAMPLE_NAME)
  const shownText = fillName(m, SAMPLE_NAME)
  const image = picture?.preview ?? banner.imageUrl

  const send = () => push.mutate({ id: banner.id, title: t, message: m, imageUrl: picture?.path }, {
    onSuccess: () => { setSent(true); toast.success('Push with picture is on its way to every customer.') },
    onError: (e) => toast.error(apiMessage(e, 'Couldn’t send the push.')),
  })

  return (
    <div className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2"><BellRing className="h-5 w-5 text-primary" />Send “{banner.title}” as a push</DialogTitle>
        <DialogDescription>Every customer with notifications on gets it, with the banner’s picture. Tapping it opens the app’s home screen.</DialogDescription>
      </DialogHeader>

      <AnimatePresence mode="wait">
        {sent ? (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-3 py-10 text-center">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600"><CheckCircle2 className="h-9 w-9" /></motion.span>
            <p className="text-lg font-semibold text-foreground">Sent</p>
            <p className="max-w-md text-sm text-muted-foreground">Phones receive it within a minute. See how many it reached under Notifications → Activity.</p>
            <button type="button" onClick={onClose} className="mt-2 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground">Done</button>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6 md:grid-cols-[1fr_300px]">
            <div className="flex flex-col gap-4">
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Sparkles className="h-3.5 w-3.5 text-amber-500" />Pick a style (optional)</p>
                <div className="flex flex-wrap gap-1.5">
                  {STYLES.map((s) => (
                    <button key={s.id} type="button" onClick={() => applyStyle(s.id)} aria-pressed={style === s.id}
                      className={cn('rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                        style === s.id ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground')}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="block">
                <span className="mb-1 flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span className="flex items-center gap-2">Headline <NameButton onClick={() => addName('title')} /></span><Counter n={t.length} max={TITLE_MAX} />
                </span>
                <input ref={titleRef} aria-label="Headline" value={title} onChange={(e) => { setTitle(e.target.value); setStyle(null) }} placeholder="e.g. 🔥 {name}, 2 meals for ₹199 this weekend"
                  className="block w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-medium outline-none focus:border-primary focus:ring-4 focus:ring-primary/15" />
              </div>
              <div className="block">
                <span className="mb-1 flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span className="flex items-center gap-2">Text <NameButton onClick={() => addName('text')} /></span><Counter n={m.length} max={TEXT_MAX} />
                </span>
                <textarea ref={textRef} aria-label="Text" value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder={DEFAULT_TEXT}
                  className="block w-full resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15" />
              </div>
              {personal && (
                <p className="flex items-start gap-2 rounded-lg bg-primary/[0.06] px-3 py-2 text-xs text-foreground/80">
                  <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>Each customer sees their own first name — e.g. “{shownTitle}”. Anyone without a name gets “{fillName(t, null)}”.</span>
                </p>
              )}
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><ImageIcon className="h-3.5 w-3.5" /> Picture</p>
                <PushImagePicker value={picture} onChange={setPicture} upload={bannersApi.uploadImage} compact
                  hint="The banner’s own picture is used unless you add a different one for this push." />
              </div>
              <ul className="space-y-1 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
                <li className="flex gap-2"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Short wins: phones show about 40 characters of the headline before cutting it.</li>
                <li className="flex gap-2"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />The picture is resized for phones automatically. Android shows it large; iPhone shows it once the app supports pictures.</li>
                <li className="flex gap-2"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />It goes to everyone, so use it for things worth an interruption.</li>
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex rounded-xl border border-border p-1 text-xs font-medium">
                {(['android', 'iphone'] as const).map((p) => (
                  <button key={p} type="button" onClick={() => setPhone(p)}
                    className={cn('relative flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5', phone === p ? 'text-primary-foreground' : 'text-muted-foreground')}>
                    {phone === p && <motion.span layoutId="push-phone" className="absolute inset-0 rounded-lg bg-primary" />}
                    <Smartphone className="relative h-3.5 w-3.5" /><span className="relative">{p === 'android' ? 'Android' : 'iPhone'}</span>
                  </button>
                ))}
              </div>
              <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-[#3b1d6e] via-[#7a2b4b] to-[#e0612b] p-4 pt-10">
                <p className="pointer-events-none absolute inset-x-0 top-3 text-center text-2xl font-light tracking-tight text-white/90">9:41</p>
                <AnimatePresence mode="wait">
                  <motion.div key={phone} initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }}>
                    {phone === 'android'
                      ? <AndroidPreview title={shownTitle} text={shownText} image={image} />
                      : <IphonePreview title={shownTitle} text={shownText} image={image} />}
                  </motion.div>
                </AnimatePresence>
                <div className="h-16" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!sent && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          {blocked && <p className="mr-auto text-xs font-medium text-amber-700 dark:text-amber-300">{blocked}</p>}
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm text-muted-foreground hover:bg-muted">Cancel</button>
          <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={send} disabled={!!blocked || !t || tooLong || push.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e01a00] to-[#ff6a00] px-5 py-2 text-sm font-semibold text-white shadow-md shadow-red-500/20 disabled:opacity-50 disabled:shadow-none">
            {push.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {push.isPending ? 'Sending…' : 'Send to every customer'}
          </motion.button>
        </div>
      )}
    </div>
  )
}
