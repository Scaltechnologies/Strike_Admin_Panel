import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Copy, Eye, EyeOff, Wand2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { passwordStrength, suggestPassword } from '@/features/profile/utils/profile-meta'

/** Password input for a password you set for someone else: strength meter, generator and copy. */
export function PasswordMaker({ id, value, onChange, disabled, label = 'Password' }: {
  id: string; value: string; onChange: (v: string) => void; disabled?: boolean; label?: string
}) {
  const [show, setShow] = useState(false)
  const [copied, setCopied] = useState(false)
  const s = passwordStrength(value)

  const copy = () => {
    if (!value) return
    void navigator.clipboard?.writeText(value).then(() => {
      setCopied(true)
      toast.success('Password copied')
      window.setTimeout(() => setCopied(false), 1500)
    })
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-xs font-semibold text-foreground">{label}</label>
        <button type="button" disabled={disabled} onClick={() => { onChange(suggestPassword()); setShow(true) }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline disabled:opacity-50"><Wand2 className="h-3.5 w-3.5" />Make a strong one</button>
      </div>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} required minLength={8} maxLength={100}
          autoComplete="new-password" placeholder="At least 8 characters" disabled={disabled}
          className="block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 pr-20 font-mono text-sm placeholder:font-sans placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:opacity-60" />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 gap-0.5">
          <button type="button" onClick={copy} disabled={!value} aria-label="Copy password" className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40">
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
          </button>
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex flex-1 gap-1">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <motion.div className={cn('h-full', s.bar)} initial={false} animate={{ width: value && s.score >= n ? '100%' : '0%' }} transition={{ duration: 0.3 }} />
            </div>
          ))}
        </div>
        <span className={cn('w-12 text-right text-xs font-semibold', s.tone)}>{value ? s.label : ''}</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Share it with them privately. They can change it later from their Profile.</p>
    </div>
  )
}
