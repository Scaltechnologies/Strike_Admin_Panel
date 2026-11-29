import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Info, KeyRound, X } from 'lucide-react'
import { useResetAdminPassword } from '../hooks/useAdmins'
import type { AdminAccount } from '../types/admin.types'
import { PasswordMaker } from './PasswordMaker'

interface ResetPasswordFormProps {
  target: Pick<AdminAccount, 'id' | 'name' | 'email'> | null
  onClose: () => void
}

export function ResetPasswordForm({ target, onClose }: ResetPasswordFormProps) {
  const [password, setPassword] = useState('')
  const { mutate: reset, isPending } = useResetAdminPassword()

  return (
    <AnimatePresence>
      {target && (
        <>
          <motion.div key="bd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} aria-hidden />
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 280 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-2xl"
            role="dialog" aria-modal="true" aria-labelledby="reset-pw-title">
            <div className="flex items-center gap-3 border-b border-border px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#e01a00] to-[#ff6a00] text-white"><KeyRound className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <h2 id="reset-pw-title" className="text-base font-semibold text-foreground">Set a new password</h2>
                <p className="truncate text-xs text-muted-foreground">{target.name} · {target.email}</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>

            <form className="flex flex-1 flex-col overflow-y-auto" onSubmit={(e) => {
              e.preventDefault()
              reset({ id: target.id, newPassword: password }, { onSuccess: onClose })
            }}>
              <div className="flex-1 space-y-4 p-5">
                <PasswordMaker id="reset-new" label="New password" value={password} onChange={setPassword} disabled={isPending} />
                <div className="flex gap-2.5 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <ul className="space-y-1">
                    <li>{target.name} is signed out on every device straight away.</li>
                    <li>They get an in-app notice that a Super Admin changed it.</li>
                    <li>Ask them to change it to their own from their Profile.</li>
                  </ul>
                </div>
              </div>
              <div className="flex gap-2 border-t border-border p-4">
                <button type="button" onClick={onClose} disabled={isPending} className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-60">Cancel</button>
                <button type="submit" disabled={isPending || password.length < 8}
                  className="flex-1 rounded-xl bg-gradient-to-r from-[#e01a00] to-[#ff6a00] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                  {isPending ? 'Saving…' : 'Set password'}
                </button>
              </div>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
