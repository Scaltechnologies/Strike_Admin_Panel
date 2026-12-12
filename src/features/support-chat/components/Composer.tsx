import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ImagePlus, Plus, RotateCcw, SendHorizontal, Smile, Trash2, X, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { EMOJIS, fillReply, useQuickReplies } from '../utils/chat-meta'

const MAX = 2000
const MAX_PHOTO = 5 * 1024 * 1024

interface Props {
  customerName: string | null | undefined
  disabled?: boolean
  onSend: (text: string, file?: File) => void
  onTyping: () => void
}

/** Reply box: Enter sends, Shift+Enter adds a line, "/" opens quick replies, photo with caption, emoji. */
export function Composer({ customerName, disabled, onSend, onTyping }: Props) {
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [panel, setPanel] = useState<'replies' | 'emoji' | null>(null)
  const [adding, setAdding] = useState(false)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftText, setDraftText] = useState('')
  const [pick, setPick] = useState(0)
  const area = useRef<HTMLTextAreaElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const lastTyping = useRef(0)
  const { replies, add, remove, reset } = useQuickReplies()

  // "/" at the start of the box filters quick replies.
  const slash = text.startsWith('/') ? text.slice(1).toLowerCase() : null
  const matches = useMemo(
    () => (slash == null ? [] : replies.filter((r) => r.title.toLowerCase().includes(slash) || r.text.toLowerCase().includes(slash)).slice(0, 6)),
    [replies, slash],
  )

  // Grow with the text, up to about 6 lines.
  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [text])

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const choosePhoto = (f: File | undefined) => {
    if (!f) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return void toast.error('Send a JPG, PNG or WEBP picture.')
    if (f.size > MAX_PHOTO) return void toast.error('Pictures can be up to 5 MB.')
    setFile(f)
    setPreview(URL.createObjectURL(f))
    area.current?.focus()
  }

  const clearPhoto = () => { setFile(null); setPreview(null) }

  const submit = () => {
    const t = text.trim()
    if ((!t && !file) || disabled) return
    if (t.length > MAX) return void toast.error(`Messages can be up to ${MAX} characters.`)
    onSend(t, file ?? undefined)
    setText('')
    clearPhoto()
    setPanel(null)
    area.current?.focus()
  }

  const applyReply = (body: string) => {
    setText(fillReply(body, customerName))
    setPanel(null)
    setPick(0)
    requestAnimationFrame(() => area.current?.focus())
  }

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (matches.length) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setPick((p) => (p + 1) % matches.length); return }
      if (e.key === 'ArrowUp') { e.preventDefault(); setPick((p) => (p - 1 + matches.length) % matches.length); return }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); applyReply(matches[Math.min(pick, matches.length - 1)].text); return }
      if (e.key === 'Escape') { setText(''); return }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  const onChange = (v: string) => {
    setText(v)
    setPick(0)
    const now = Date.now()
    if (v.trim() && !v.startsWith('/') && now - lastTyping.current > 3000) {
      lastTyping.current = now
      onTyping()
    }
  }

  const saveReply = () => {
    if (!draftTitle.trim() || !draftText.trim()) return void toast.error('Give the reply a name and some text.')
    add({ title: draftTitle.trim().slice(0, 40), text: draftText.trim().slice(0, MAX) })
    setDraftTitle('')
    setDraftText('')
    setAdding(false)
  }

  const canSend = !disabled && (text.trim().length > 0 || !!file) && !text.startsWith('/')

  return (
    <div className="relative border-t border-border bg-background/80 p-3 backdrop-blur"
      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); choosePhoto(e.dataTransfer.files?.[0]) }}>
      {/* "/" suggestions */}
      <AnimatePresence>
        {matches.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
            className="absolute inset-x-3 bottom-full z-20 mb-2 overflow-hidden rounded-2xl border border-border bg-popover shadow-2xl">
            <p className="border-b border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Quick replies · ↑↓ to choose, Enter to use</p>
            {matches.map((r, i) => (
              <button key={r.id} type="button" onMouseEnter={() => setPick(i)} onClick={() => applyReply(r.text)}
                className={cn('block w-full px-3 py-2 text-left', i === pick ? 'bg-primary/10' : 'hover:bg-muted')}>
                <span className="block text-xs font-bold text-foreground">{r.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{fillReply(r.text, customerName)}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick replies / emoji panel */}
      <AnimatePresence>
        {panel && (
          <motion.div initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="absolute bottom-full left-3 z-20 mb-2 w-[min(420px,calc(100%-24px))] overflow-hidden rounded-2xl border border-border bg-popover shadow-2xl">
            {panel === 'emoji' ? (
              <div className="grid grid-cols-8 gap-1 p-2">
                {EMOJIS.map((e) => (
                  <button key={e} type="button" onClick={() => { setText((t) => t + e); area.current?.focus() }}
                    className="flex h-10 items-center justify-center rounded-lg text-xl transition-transform hover:scale-125 hover:bg-muted">{e}</button>
                ))}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between border-b border-border px-3 py-2">
                  <p className="text-xs font-bold text-foreground">Quick replies <span className="font-normal text-muted-foreground">· {'{name}'} becomes the customer's first name</span></p>
                  <button type="button" onClick={() => setPanel(null)} className="text-muted-foreground hover:text-foreground" aria-label="Close"><X className="h-4 w-4" /></button>
                </div>
                <div className="max-h-64 overflow-y-auto p-1.5">
                  {replies.map((r) => (
                    <div key={r.id} className="group flex items-start gap-1 rounded-xl hover:bg-muted">
                      <button type="button" onClick={() => applyReply(r.text)} className="min-w-0 flex-1 px-2.5 py-2 text-left">
                        <span className="block text-xs font-bold text-foreground">{r.title}</span>
                        <span className="line-clamp-2 text-xs text-muted-foreground">{fillReply(r.text, customerName)}</span>
                      </button>
                      <button type="button" onClick={() => remove(r.id)} aria-label={`Delete ${r.title}`}
                        className="m-1.5 rounded-md p-1 text-muted-foreground opacity-0 hover:bg-rose-500/10 hover:text-rose-600 group-hover:opacity-100">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {replies.length === 0 && <p className="p-3 text-center text-xs text-muted-foreground">No quick replies yet.</p>}
                </div>
                {adding ? (
                  <div className="space-y-2 border-t border-border p-3">
                    <input value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} placeholder="Name, e.g. Refund started" maxLength={40}
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm outline-none focus:border-primary/50" />
                    <textarea value={draftText} onChange={(e) => setDraftText(e.target.value)} rows={3} placeholder="Hi {name}, …"
                      className="w-full resize-none rounded-lg border border-border bg-background px-2.5 py-2 text-sm outline-none focus:border-primary/50" />
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setAdding(false)} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted">Cancel</button>
                      <button type="button" onClick={saveReply} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">Save reply</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between border-t border-border px-3 py-2">
                    <button type="button" onClick={() => setAdding(true)} className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><Plus className="h-3.5 w-3.5" /> New quick reply</button>
                    <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"><RotateCcw className="h-3 w-3" /> Restore defaults</button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photo waiting to be sent */}
      <AnimatePresence>
        {preview && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mb-2 flex items-center gap-3 rounded-xl border border-border bg-muted/50 p-2">
              <img src={preview} alt="" className="h-16 w-16 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">{file?.name}</p>
                <p className="text-[11px] text-muted-foreground">Add a caption below (optional), then send.</p>
              </div>
              <button type="button" onClick={clearPhoto} aria-label="Remove picture" className="rounded-lg p-1.5 text-muted-foreground hover:bg-background hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-end gap-2">
        <div className="flex shrink-0 gap-0.5 pb-1">
          <ToolButton active={panel === 'replies'} label="Quick replies" onClick={() => setPanel((p) => (p === 'replies' ? null : 'replies'))}><Zap className="h-[18px] w-[18px]" /></ToolButton>
          <ToolButton active={panel === 'emoji'} label="Emoji" onClick={() => setPanel((p) => (p === 'emoji' ? null : 'emoji'))}><Smile className="h-[18px] w-[18px]" /></ToolButton>
          <ToolButton label="Send a picture" onClick={() => fileInput.current?.click()}><ImagePlus className="h-[18px] w-[18px]" /></ToolButton>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
            onChange={(e) => { choosePhoto(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        <div className="relative min-w-0 flex-1">
          <textarea ref={area} value={text} rows={1} disabled={disabled}
            onChange={(e) => onChange(e.target.value)} onKeyDown={onKey}
            onPaste={(e) => { const f = Array.from(e.clipboardData.files).find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); choosePhoto(f) } }}
            placeholder={disabled ? 'Open a chat to reply' : 'Type a reply… ( / for quick replies)'}
            className="block max-h-40 w-full resize-none rounded-2xl border border-border bg-muted/40 px-4 py-2.5 text-sm leading-relaxed outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/40 focus:bg-background focus:ring-2 focus:ring-primary/10" />
          {text.length > MAX - 200 && <span className={cn('absolute bottom-1 right-3 text-[10px]', text.length > MAX ? 'text-rose-600' : 'text-muted-foreground')}>{text.length}/{MAX}</span>}
        </div>
        <motion.button type="button" onClick={submit} disabled={!canSend} whileTap={{ scale: 0.9 }} aria-label="Send"
          className={cn('mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-lg transition-all',
            canSend ? 'bg-gradient-to-br from-emerald-500 to-green-600 shadow-emerald-500/30 hover:brightness-110' : 'bg-muted-foreground/30 shadow-none')}>
          <motion.span animate={canSend ? { rotate: 0, x: 1 } : { rotate: -30, x: 0 }}><SendHorizontal className="h-5 w-5" /></motion.span>
        </motion.button>
      </div>
    </div>
  )
}

function ToolButton({ children, label, active, onClick }: { children: React.ReactNode; label: string; active?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} title={label} aria-label={label}
      className={cn('flex h-9 w-9 items-center justify-center rounded-full transition-colors', active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
      {children}
    </button>
  )
}
