import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, ImagePlus, Loader2, RefreshCw, Sparkles, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { resolveImageUrl } from '@/utils/helpers/media-url'
import { compressImage } from '@/utils/helpers/compress-image'
import { useCreateCategory, useUpdateCategory, useUploadCategoryImage } from '../hooks/useCategories'
import type { CategoryResponse, CreateCategoryRequest } from '../types/category.types'
import { similarName } from '../utils/category-meta'
import { CategoryBubble } from './CategoryViews'

// Must match FileStorageServiceImpl.MAX_CATEGORY_IMAGE_SIZE_BYTES / ALLOWED_CONTENT_TYPES on the backend.
const MAX_FILE_BYTES = 15 * 1024 * 1024
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const IDEAS = ['Biryani', 'Tiffins', 'Desserts', 'Juices', 'Snacks', 'Thali', 'Chinese', 'Pizza']

interface CategoryFormProps {
  open: boolean
  onClose: () => void
  editing?: CategoryResponse | null
  /** Every category, to warn about near-duplicate names. */
  all?: CategoryResponse[]
}

const INPUT = 'block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:opacity-60'

export function CategoryForm({ open, onClose, editing, all = [] }: CategoryFormProps) {
  const isEdit = !!editing
  const [name, setName] = useState(editing?.name ?? '')
  const [description, setDescription] = useState(editing?.description ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(resolveImageUrl(editing?.imageUrl))
  const [removed, setRemoved] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const [drag, setDrag] = useState(false)
  const objectUrlRef = useRef<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => () => { if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current) }, [])

  const { mutateAsync: uploadImage, isPending: uploading } = useUploadCategoryImage()
  const { mutate: create, isPending: creating } = useCreateCategory()
  const { mutate: update, isPending: updating } = useUpdateCategory()
  const [preparing, setPreparing] = useState(false)
  const isPending = preparing || uploading || creating || updating

  const twin = name.trim() ? similarName(name.trim(), all, editing?.id) : undefined
  const exact = twin && twin.name.trim().toLowerCase() === name.trim().toLowerCase()
  const valid = name.trim().length >= 2 && !exact

  function pick(picked: File | undefined | null) {
    if (!picked) return
    if (!ALLOWED_TYPES.has(picked.type)) { setFileError('Only JPEG, PNG or WEBP images are allowed.'); return }
    if (picked.size > MAX_FILE_BYTES) { setFileError('Image must be under 15 MB.'); return }
    setFileError(null)
    setFile(picked)
    setRemoved(false)
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    const url = URL.createObjectURL(picked)
    objectUrlRef.current = url
    setPreviewUrl(url)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!valid) return
    let imageUrl = removed ? '' : editing?.imageUrl ?? undefined
    if (file) {
      // Shrink large photos first: the production proxy rejects big request bodies (413).
      setPreparing(true)
      let toUpload: File
      try { toUpload = await compressImage(file) } finally { setPreparing(false) }
      try { imageUrl = await uploadImage(toUpload) } catch { return }
    }
    const payload: CreateCategoryRequest = {
      name: name.trim(),
      description: description.trim() || (isEdit ? '' : undefined),
      imageUrl: imageUrl || (isEdit && removed ? '' : undefined),
    }
    if (isEdit) update({ id: editing!.id, payload }, { onSuccess: onClose })
    else create(payload, { onSuccess: onClose })
  }

  const preview = { name: name.trim() || 'Category', imageUrl: removed ? null : previewUrl }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="bd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} aria-hidden />
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 280 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col border-l border-border bg-card shadow-2xl"
            role="dialog" aria-modal="true" aria-labelledby="category-form-title">
            <div className="relative overflow-hidden bg-[#0b0c10] px-5 pb-6 pt-5 text-white">
              <div className="auth-aurora pointer-events-none absolute inset-0 opacity-60" aria-hidden><span /><span /><span /></div>
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <h2 id="category-form-title" className="text-lg font-semibold">{isEdit ? `Edit ${editing!.name}` : 'New category'}</h2>
                  <p className="text-xs text-white/60">Stores file their menu items under it; customers tap it on the home screen.</p>
                </div>
                <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
              </div>
              <div className="relative mt-5 flex items-center justify-center gap-6">
                {[-1, 0, 1].map((slot) => (
                  slot === 0 ? (
                    <motion.div key="me" layout className="flex w-20 flex-col items-center gap-1.5">
                      <motion.span key={preview.imageUrl ?? 'none'} initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 15 }}
                        className="rounded-full p-1 ring-2 ring-[#ff6a00]"><CategoryBubble c={preview} size={64} /></motion.span>
                      <span className="line-clamp-1 w-full text-center text-xs font-semibold">{preview.name}</span>
                    </motion.div>
                  ) : (
                    <div key={slot} className="flex w-14 flex-col items-center gap-1.5 opacity-35">
                      <span className="h-12 w-12 rounded-full bg-white/20" /><span className="h-2 w-10 rounded bg-white/20" />
                    </div>
                  )
                ))}
              </div>
              <p className="relative mt-3 text-center text-[11px] text-white/50">How it looks in the app’s category row</p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto">
              <div className="flex-1 space-y-5 p-5">
                <div>
                  <label htmlFor="cat-name" className="mb-1.5 flex items-center justify-between text-xs font-semibold text-foreground">Name <span className="font-normal text-muted-foreground">{name.length}/100</span></label>
                  <input id="cat-name" className={INPUT} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="e.g. Biryani" required disabled={isPending} autoFocus />
                  {!isEdit && !name && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      {IDEAS.filter((i) => !all.some((c) => c.name.toLowerCase() === i.toLowerCase())).slice(0, 6).map((i) => (
                        <button key={i} type="button" onClick={() => setName(i)} className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground">{i}</button>
                      ))}
                    </div>
                  )}
                  <AnimatePresence>
                    {twin && (
                      <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                        className={cn('mt-2 flex items-start gap-1.5 overflow-hidden rounded-lg px-3 py-2 text-xs',
                          exact ? 'bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-400/10 dark:text-amber-300')}>
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        {exact ? `“${twin.name}” already exists — pick another name.` : `Very close to “${twin.name}”. Customers searching will see both — use the existing one if they mean the same thing.`}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <div>
                  <label htmlFor="cat-desc" className="mb-1.5 flex items-center justify-between text-xs font-semibold text-foreground">Description <span className="font-normal text-muted-foreground">optional · {description.length}/500</span></label>
                  <textarea id="cat-desc" rows={2} maxLength={500} className={cn(INPUT, 'resize-none')} value={description} onChange={(e) => setDescription(e.target.value)}
                    placeholder="What goes in here, e.g. “Dum, Hyderabadi and pulao rice dishes”" disabled={isPending} />
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-semibold text-foreground">Picture <span className="font-normal text-muted-foreground">· optional, square looks best</span></p>
                  <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
                  {preview.imageUrl ? (
                    <div className="flex items-center gap-3 rounded-2xl border border-border bg-muted/30 p-2.5">
                      <img src={preview.imageUrl} alt="" className="h-16 w-16 rounded-xl object-cover" />
                      <div className="min-w-0 flex-1 text-xs">
                        <p className="font-medium text-foreground">{file ? file.name : 'Current picture'}</p>
                        <p className="text-muted-foreground">{file ? 'Resized automatically before upload.' : 'Shown as a circle in the app.'}</p>
                      </div>
                      <button type="button" onClick={() => input.current?.click()} title="Change" disabled={isPending} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><RefreshCw className="h-4 w-4" /></button>
                      <button type="button" onClick={() => { setFile(null); setRemoved(true) }} title="Remove" disabled={isPending} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-red-500/10 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  ) : (
                    <button type="button" disabled={isPending} onClick={() => input.current?.click()}
                      onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
                      onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]) }}
                      className={cn('flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors',
                        drag ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40 hover:bg-muted/30')}>
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><ImagePlus className="h-5 w-5" /></span>
                      <span className="text-sm font-medium text-foreground">Drop a picture or click to choose</span>
                      <span className="text-xs text-muted-foreground">JPG, PNG or WEBP up to 15 MB. Without one, the app shows a tinted fork-and-knife icon.</span>
                    </button>
                  )}
                  {fileError && <p className="mt-1 text-xs text-destructive">{fileError}</p>}
                </div>
                {!isEdit && <p className="text-xs text-muted-foreground">New categories go to the end of the app’s row. Drag to reorder from the Categories page.</p>}
              </div>

              <div className="flex gap-2 border-t border-border p-4">
                <button type="button" onClick={onClose} disabled={isPending} className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-60">Cancel</button>
                <motion.button type="submit" whileTap={{ scale: 0.97 }} disabled={isPending || !valid}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e01a00] to-[#ff6a00] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-red-500/20 disabled:opacity-50 disabled:shadow-none">
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {preparing ? 'Preparing picture…' : uploading ? 'Uploading…' : creating || updating ? 'Saving…' : isEdit ? 'Save changes' : 'Create category'}
                </motion.button>
              </div>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
