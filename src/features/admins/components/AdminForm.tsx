import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Crown, Mail, Phone, ShieldCheck, Sparkles, UserRound, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { SECTIONS } from '@/constants/sections'
import { initials } from '@/features/audit-logs/utils/audit-display'
import { useCreateAdmin, useUpdateAdmin } from '../hooks/useAdmins'
import type { AdminAccount, AdminAccountRole } from '../types/admin.types'
import { ACCESS_PRESETS, sectionsOf } from '../utils/admin-meta'
import { PasswordMaker } from './PasswordMaker'
import { SectionPicker } from './SectionPicker'

interface AdminFormProps {
  open: boolean
  onClose: () => void
  /** null = create a new admin login */
  editing: AdminAccount | null
  /** Your own row: the role can't be changed from here. */
  isSelf: boolean
}

const INPUT =
  'block w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-3 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:opacity-60'

const ROLE_OPTIONS: { value: AdminAccountRole; label: string; description: string; icon: typeof Crown; tone: string }[] = [
  { value: 'SUB_ADMIN', label: 'Admin', description: 'Only the sections you pick', icon: ShieldCheck, tone: 'from-sky-400 to-indigo-600' },
  { value: 'SUPER_ADMIN', label: 'Super Admin', description: 'Everything, including managing admins', icon: Crown, tone: 'from-amber-400 to-orange-600' },
]

function IconInput({ icon: Icon, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { icon: typeof Mail }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input {...props} className={INPUT} />
    </div>
  )
}

export function AdminForm({ open, onClose, editing, isSelf }: AdminFormProps) {
  const isEdit = editing !== null
  const [form, setForm] = useState({
    name: editing?.name ?? '',
    email: editing?.email ?? '',
    phone: editing?.phone ?? '',
    password: '',
    role: (editing?.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'SUB_ADMIN') as AdminAccountRole,
    sections: sectionsOf(editing?.permissions) as string[],
  })

  const { mutate: create, isPending: creating } = useCreateAdmin()
  const { mutate: update, isPending: updating } = useUpdateAdmin()
  const isPending = creating || updating

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((p) => ({ ...p, [key]: value }))
  }

  const preset = ACCESS_PRESETS.find((p) => p.sections.length === form.sections.length && p.sections.every((s) => form.sections.includes(s)))
  const roleChanged = isEdit && editing.role !== form.role
  const emailChanged = isEdit && editing.email.toLowerCase() !== form.email.trim().toLowerCase()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (form.role === 'SUB_ADMIN' && form.sections.length === 0) {
      toast.error('Pick at least one section this admin can open.')
      return
    }
    const base = {
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      phone: form.phone.trim() || undefined,
      sections: form.role === 'SUB_ADMIN' ? form.sections : undefined,
    }
    if (isEdit) update({ id: editing.id, payload: base }, { onSuccess: onClose })
    else create({ ...base, password: form.password }, { onSuccess: onClose })
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="bd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} aria-hidden />
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 280 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col border-l border-border bg-card shadow-2xl"
            role="dialog" aria-modal="true" aria-labelledby="admin-form-title">
            <div className="relative overflow-hidden bg-[#0b0c10] px-5 py-5 text-white">
              <div className="auth-aurora pointer-events-none absolute inset-0 opacity-60" aria-hidden><span /><span /><span /></div>
              <div className="relative flex items-center gap-3.5">
                <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-base font-bold shadow-lg',
                  form.role === 'SUPER_ADMIN' ? 'from-amber-300 to-orange-600' : 'from-sky-400 to-indigo-600')}>
                  {form.name.trim() ? initials(form.name) : <UserRound className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 id="admin-form-title" className="text-lg font-semibold">{isEdit ? `Edit ${editing.name}` : 'Add an admin'}</h2>
                  <p className="truncate text-xs text-white/60">{isEdit ? editing.email : 'They get their own login to this panel'}</p>
                </div>
                <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto">
              <div className="flex-1 space-y-5 p-5">
                <section className="space-y-3">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">1 · Who</h3>
                  <IconInput icon={UserRound} aria-label="Full name" value={form.name} required maxLength={100} placeholder="Full name, e.g. Ravi Kumar"
                    onChange={(e) => set('name', e.target.value)} disabled={isPending} />
                  <IconInput icon={Mail} aria-label="Email (login ID)" type="email" value={form.email} required autoComplete="off" placeholder="Email they sign in with"
                    onChange={(e) => set('email', e.target.value)} disabled={isPending} />
                  <IconInput icon={Phone} aria-label="Phone" type="tel" value={form.phone} maxLength={20} placeholder="Phone (optional)"
                    onChange={(e) => set('phone', e.target.value)} disabled={isPending} />
                  {!isEdit && <PasswordMaker id="admin-password" value={form.password} onChange={(v) => set('password', v)} disabled={isPending} />}
                </section>

                <section className="space-y-3">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">2 · Access level</h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ROLE_OPTIONS.map((opt) => {
                      const on = form.role === opt.value
                      return (
                        <button key={opt.value} type="button" disabled={isPending || isSelf} onClick={() => set('role', opt.value)} aria-pressed={on}
                          className={cn('relative flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-60',
                            on ? 'border-primary bg-primary/5 ring-2 ring-primary/20' : 'border-border hover:border-foreground/20 hover:bg-muted/40')}>
                          <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow', opt.tone)}><opt.icon className="h-4 w-4" /></span>
                          <span>
                            <span className="block text-sm font-semibold text-foreground">{opt.label}</span>
                            <span className="block text-xs text-muted-foreground">{opt.description}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  {isSelf && <p className="text-xs text-muted-foreground">You can’t change your own access level. Ask another Super Admin.</p>}
                  {form.role === 'SUPER_ADMIN' && !isSelf && (
                    <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-400/10 dark:text-amber-200">
                      Super Admins can see money, change payment keys and remove other admins. Give this only to people you fully trust.
                    </p>
                  )}
                </section>

                {form.role === 'SUB_ADMIN' && (
                  <section className="space-y-3">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">3 · What they can open</h3>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {ACCESS_PRESETS.map((p) => {
                        const on = preset?.id === p.id
                        return (
                          <button key={p.id} type="button" disabled={isPending} onClick={() => set('sections', [...p.sections])} aria-pressed={on}
                            className={cn('flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all',
                              on ? 'border-primary bg-primary/5 ring-2 ring-primary/20' : 'border-border hover:bg-muted/40')}>
                            <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white', p.tone)}><p.icon className="h-3.5 w-3.5" /></span>
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold text-foreground">{p.label}</span>
                              <span className="block text-[11px] leading-snug text-muted-foreground">{p.body}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Sparkles className="h-3.5 w-3.5 text-amber-500" />Pick a starting point, then fine-tune below.</p>
                    <SectionPicker value={form.sections} onChange={(next) => set('sections', next)} disabled={isPending} />
                  </section>
                )}

                {(roleChanged || emailChanged) && !isSelf && (
                  <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-800 dark:bg-sky-400/10 dark:text-sky-200">
                    Saving signs {editing?.name ?? 'them'} out everywhere so the change applies straight away. They sign in again{emailChanged ? ' with the new email' : ''}.
                  </p>
                )}
                {isEdit && !roleChanged && !emailChanged && form.role === 'SUB_ADMIN' && (
                  <p className="text-xs text-muted-foreground">Section changes apply on their next page load. No need to sign in again.</p>
                )}
              </div>

              <div className="flex gap-2 border-t border-border bg-card p-4">
                <button type="button" onClick={onClose} disabled={isPending}
                  className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60">Cancel</button>
                <motion.button type="submit" whileTap={{ scale: 0.97 }} disabled={isPending || (!isEdit && form.password.length < 8)}
                  className="flex-1 rounded-xl bg-gradient-to-r from-[#e01a00] to-[#ff6a00] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-red-500/20 disabled:opacity-50 disabled:shadow-none">
                  {isPending ? 'Saving…' : isEdit ? 'Save changes' : `Create login${form.role === 'SUB_ADMIN' && form.sections.length ? ` · ${form.sections.length}/${SECTIONS.length} sections` : ''}`}
                </motion.button>
              </div>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
