import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ImagePlus, Loader2, RefreshCw, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface PushPicture { preview: string; path: string }

const MAX_BYTES = 5 * 1024 * 1024

/**
 * Optional picture for a push: drop or pick an image, it uploads straight away (the server keeps a
 * phone-sized copy) and shows here. `upload` returns the stored path that's sent with the push.
 */
export function PushImagePicker({ value, onChange, upload, hint, compact }: {
  value: PushPicture | null
  onChange: (p: PushPicture | null) => void
  upload: (file: File) => Promise<string>
  hint?: string
  compact?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => { if (value?.preview.startsWith('blob:')) URL.revokeObjectURL(value.preview) }, [value])

  const pick = async (f: File | undefined) => {
    if (!f) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { setError('Choose a JPG, PNG or WebP picture.'); return }
    if (f.size > MAX_BYTES) { setError('That picture is over 5 MB — choose a smaller one.'); return }
    setError(null)
    setBusy(true)
    try {
      const path = await upload(f)
      onChange({ preview: URL.createObjectURL(f), path })
    } catch {
      setError('Couldn’t upload the picture. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
        onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
      <AnimatePresence mode="wait" initial={false}>
        {value ? (
          <motion.div key="has" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-2">
            <img src={value.preview} alt="" className={cn('shrink-0 rounded-lg object-cover', compact ? 'h-12 w-24' : 'h-16 w-32')} />
            <div className="min-w-0 flex-1 text-xs">
              <p className="font-medium text-foreground">Picture added</p>
              <p className="text-muted-foreground">Shown large on Android when they pull the push down.</p>
            </div>
            <button type="button" onClick={() => input.current?.click()} title="Change picture" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><RefreshCw className="h-4 w-4" /></button>
            <button type="button" onClick={() => onChange(null)} title="Remove picture" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-red-500/10 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
          </motion.div>
        ) : (
          <motion.button key="none" type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); void pick(e.dataTransfer.files?.[0]) }}
            className={cn('flex w-full items-center gap-3 rounded-xl border-2 border-dashed px-3 py-3 text-left transition-colors',
              drag ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40 hover:bg-muted/30')}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            </span>
            <span className="text-xs">
              <span className="block font-medium text-foreground">{busy ? 'Uploading…' : 'Add a picture (optional)'}</span>
              <span className="block text-muted-foreground">{hint ?? 'Drop a wide image here or click. Best about 1024 × 512.'}</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
