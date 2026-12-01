import { BarChart2, FolderPlus, Image, Send, ShieldPlus, Store, Tag, Wallet, type LucideIcon } from 'lucide-react'
import { hasPermission, isSuperAdmin } from '@/core/auth/auth'

export interface QuickAction { label: string; hint: string; to: string; search?: Record<string, string>; icon: LucideIcon; tone: string; allowed: () => boolean }

/** Common "create / do" shortcuts, each shown only to admins whose sections allow it. */
export const QUICK_ACTIONS: QuickAction[] = [
  { label: 'Send a message', hint: 'Push or in-app to customers', to: '/notifications', search: { tab: 'send' }, icon: Send, tone: 'from-[#e01a00] to-[#ff6a00]', allowed: () => hasPermission('SEC_NOTIFICATIONS') },
  { label: 'Add vendors', hint: 'One or many from a sheet', to: '/vendors/import', icon: Store, tone: 'from-sky-400 to-indigo-600', allowed: () => hasPermission('SEC_VENDORS') },
  { label: 'New banner', hint: 'Home screen carousel', to: '/banners', icon: Image, tone: 'from-fuchsia-500 to-pink-600', allowed: () => hasPermission('SEC_BANNERS') },
  { label: 'New coupon', hint: 'A discount code', to: '/coupons', icon: Tag, tone: 'from-amber-400 to-orange-600', allowed: () => hasPermission('SEC_COUPONS') },
  { label: 'New category', hint: 'A menu group', to: '/categories', icon: FolderPlus, tone: 'from-emerald-400 to-teal-600', allowed: () => hasPermission('SEC_CATEGORIES') },
  { label: 'Pay vendors', hint: 'Withdrawals waiting', to: '/withdrawals', icon: Wallet, tone: 'from-lime-400 to-emerald-600', allowed: () => hasPermission('SEC_WITHDRAWALS') },
  { label: 'Download a report', hint: 'CSV or print', to: '/reports', icon: BarChart2, tone: 'from-violet-500 to-purple-700', allowed: () => hasPermission('SEC_REPORTS') },
  { label: 'Add an admin', hint: 'Give someone a login', to: '/admins', icon: ShieldPlus, tone: 'from-slate-500 to-slate-800', allowed: () => isSuperAdmin() },
]
