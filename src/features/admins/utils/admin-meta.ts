import { Banknote, Headset, Megaphone, PackageSearch, type LucideIcon } from 'lucide-react'
import { SECTIONS, type SectionCode } from '@/constants/sections'
import { parseServerDate } from '@/utils/helpers/date'

export const ADMINS_TABS = ['team', 'activity', 'security', 'access'] as const
export type AdminsTab = (typeof ADMINS_TABS)[number]
export const isAdminsTab = (v: unknown): v is AdminsTab => typeof v === 'string' && (ADMINS_TABS as readonly string[]).includes(v)

export const ADMIN_DETAIL_TABS = ['overview', 'activity', 'sign-ins', 'access'] as const
export type AdminDetailTab = (typeof ADMIN_DETAIL_TABS)[number]
export const isAdminDetailTab = (v: unknown): v is AdminDetailTab => typeof v === 'string' && (ADMIN_DETAIL_TABS as readonly string[]).includes(v)

const SECTION_CODES = new Set<string>(SECTIONS.map((s) => s.code))

/** Section codes stored in an admin's permissions string. */
export function sectionsOf(permissions: string | null | undefined): SectionCode[] {
  if (!permissions) return []
  return permissions.split(',').map((p) => p.trim()).filter((p): p is SectionCode => SECTION_CODES.has(p))
}

/** Ready-made access sets for common jobs. */
export const ACCESS_PRESETS: { id: string; label: string; body: string; icon: LucideIcon; tone: string; sections: SectionCode[] }[] = [
  { id: 'support', label: 'Customer support', body: 'Helps customers and vendors, checks cards and redemptions', icon: Headset, tone: 'from-sky-400 to-indigo-600',
    sections: ['SEC_DASHBOARD', 'SEC_USERS', 'SEC_VENDORS', 'SEC_CARDS', 'SEC_REDEMPTIONS'] },
  { id: 'finance', label: 'Finance', body: 'Payments, refunds, vendor payouts and reports', icon: Banknote, tone: 'from-emerald-400 to-teal-600',
    sections: ['SEC_DASHBOARD', 'SEC_PAYMENTS', 'SEC_WITHDRAWALS', 'SEC_REPORTS', 'SEC_ANALYTICS'] },
  { id: 'marketing', label: 'Marketing', body: 'Messages, banners and coupons', icon: Megaphone, tone: 'from-fuchsia-500 to-pink-600',
    sections: ['SEC_DASHBOARD', 'SEC_NOTIFICATIONS', 'SEC_BANNERS', 'SEC_COUPONS', 'SEC_ANALYTICS'] },
  { id: 'operations', label: 'Operations', body: 'Stores, menus, cards and categories', icon: PackageSearch, tone: 'from-amber-400 to-orange-600',
    sections: ['SEC_DASHBOARD', 'SEC_VENDORS', 'SEC_MENUS', 'SEC_CARDS', 'SEC_CATEGORIES', 'SEC_STORE_CATEGORIES', 'SEC_REDEMPTIONS'] },
]

export type Presence = 'now' | 'today' | 'week' | 'idle' | 'never' | 'off'

export const PRESENCE: Record<Presence, { label: string; dot: string; text: string }> = {
  now: { label: 'Active now', dot: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' },
  today: { label: 'Active today', dot: 'bg-sky-500', text: 'text-sky-600 dark:text-sky-400' },
  week: { label: 'This week', dot: 'bg-violet-400', text: 'text-violet-600 dark:text-violet-300' },
  idle: { label: 'Away a while', dot: 'bg-amber-400', text: 'text-amber-600 dark:text-amber-400' },
  never: { label: 'Never signed in', dot: 'bg-muted-foreground/40', text: 'text-muted-foreground' },
  off: { label: 'Switched off', dot: 'bg-rose-400', text: 'text-rose-600 dark:text-rose-400' },
}

const ms = (iso: string | null | undefined) => {
  if (!iso) return null
  const t = parseServerDate(iso).getTime()
  return Number.isFinite(t) ? t : null
}

/** Latest sign of life: last change or last sign-in, whichever is newer. */
export function lastSeen(a: { lastActionAt: string | null; lastLoginAt: string | null }): string | null {
  const x = ms(a.lastActionAt)
  const y = ms(a.lastLoginAt)
  if (x == null) return a.lastLoginAt
  if (y == null) return a.lastActionAt
  return x >= y ? a.lastActionAt : a.lastLoginAt
}

export function presenceOf(a: { active: boolean; lastActionAt: string | null; lastLoginAt: string | null }, now: number): Presence {
  if (!a.active) return 'off'
  const t = ms(lastSeen(a))
  if (t == null) return 'never'
  const mins = (now - t) / 60_000
  if (mins <= 15) return 'now'
  if (mins <= 24 * 60) return 'today'
  if (mins <= 7 * 24 * 60) return 'week'
  return 'idle'
}

export interface AdminFlag { id: string; severity: 'high' | 'medium' | 'low'; text: string }

/** Things a Super Admin should look at for this admin, most serious first. */
export function adminFlags(a: {
  role: string; active: boolean; permissions: string | null; lastLoginAt: string | null; createdAt: string | null
  passwordChangedAt: string | null; failedWeek: number; phone: string | null
}, now: number): AdminFlag[] {
  if (!a.active) return []
  const flags: AdminFlag[] = []
  const days = (iso: string | null) => { const t = ms(iso); return t == null ? null : Math.floor((now - t) / 86_400_000) }
  if (a.failedWeek > 0) flags.push({ id: 'failed', severity: 'high', text: `${a.failedWeek} wrong-password attempt${a.failedWeek === 1 ? '' : 's'} this week` })
  if (a.role === 'SUB_ADMIN' && sectionsOf(a.permissions).length === 0) flags.push({ id: 'nosections', severity: 'medium', text: 'Can’t open any section yet' })
  const login = days(a.lastLoginAt)
  if (login == null) flags.push({ id: 'never', severity: 'medium', text: 'Hasn’t signed in yet' })
  else if (login > 30) flags.push({ id: 'dormant', severity: 'medium', text: `No sign-in for ${login} days — switch off if no longer needed` })
  const pw = days(a.passwordChangedAt ?? a.createdAt)
  if (pw != null && pw > 90) flags.push({ id: 'password', severity: 'low', text: `Password is ${pw} days old` })
  if (!a.phone) flags.push({ id: 'phone', severity: 'low', text: 'No phone number' })
  return flags
}

export const SEVERITY_TONE: Record<AdminFlag['severity'], string> = {
  high: 'bg-rose-100 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300',
  low: 'bg-muted text-muted-foreground',
}
