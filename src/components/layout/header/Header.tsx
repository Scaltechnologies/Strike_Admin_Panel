import { useEffect, useRef, useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BarChart2, ChevronRight, Construction, FolderPlus, Image, Menu, Plus, Send, ShieldPlus, Store, Tag, Wallet, type LucideIcon,
} from 'lucide-react'
import { useUIStore } from '@/store/ui-store'
import { cn } from '@/lib/utils'
import { hasPermission, isSuperAdmin } from '@/core/auth/auth'
import { navItemForPath } from '@/core/navigation/sidebar'
import { ICON_MAP } from '../sidebar/nav-meta'
import { PAYMENT_LABEL, useConsoleStatus, useIndiaClock } from '../console/useConsoleStatus'
import { GlobalSearch } from './GlobalSearch'
import { NotificationBell } from './NotificationBell'
import { ThemeToggle } from './ThemeToggle'
import { ProfileMenu } from './ProfileMenu'

const QUICK: { label: string; hint: string; to: string; search?: Record<string, string>; icon: LucideIcon; tone: string; allowed: () => boolean }[] = [
  { label: 'Send a message', hint: 'Push or in-app to customers', to: '/notifications', search: { tab: 'send' }, icon: Send, tone: 'from-[#e01a00] to-[#ff6a00]', allowed: () => hasPermission('SEC_NOTIFICATIONS') },
  { label: 'Add vendors', hint: 'One or many from a sheet', to: '/vendors/import', icon: Store, tone: 'from-sky-400 to-indigo-600', allowed: () => hasPermission('SEC_VENDORS') },
  { label: 'New banner', hint: 'Home screen carousel', to: '/banners', icon: Image, tone: 'from-fuchsia-500 to-pink-600', allowed: () => hasPermission('SEC_BANNERS') },
  { label: 'New coupon', hint: 'A discount code', to: '/coupons', icon: Tag, tone: 'from-amber-400 to-orange-600', allowed: () => hasPermission('SEC_COUPONS') },
  { label: 'New category', hint: 'A menu group', to: '/categories', icon: FolderPlus, tone: 'from-emerald-400 to-teal-600', allowed: () => hasPermission('SEC_CATEGORIES') },
  { label: 'Pay vendors', hint: 'Withdrawals waiting', to: '/withdrawals', icon: Wallet, tone: 'from-lime-400 to-emerald-600', allowed: () => hasPermission('SEC_WITHDRAWALS') },
  { label: 'Download a report', hint: 'CSV or print', to: '/reports', icon: BarChart2, tone: 'from-violet-500 to-purple-700', allowed: () => hasPermission('SEC_REPORTS') },
  { label: 'Add an admin', hint: 'Give someone a login', to: '/admins', icon: ShieldPlus, tone: 'from-slate-500 to-slate-800', allowed: () => isSuperAdmin() },
]

function QuickAdd() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const items = QUICK.filter((q) => q.allowed())
  useEffect(() => {
    if (!open) return
    const out = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', out)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc) }
  }, [open])
  if (items.length === 0) return null
  return (
    <div ref={ref} className="relative">
      <motion.button type="button" whileTap={{ scale: 0.95 }} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e01a00] to-[#ff6a00] px-3 text-sm font-semibold text-white shadow-md shadow-[#ff4d1c]/25 transition-shadow hover:shadow-lg hover:shadow-[#ff4d1c]/35">
        <motion.span animate={{ rotate: open ? 45 : 0 }}><Plus className="h-4 w-4" /></motion.span>
        <span className="hidden sm:inline">Quick add</span>
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-11 z-50 w-72 rounded-2xl border border-border bg-popover p-1.5 shadow-2xl">
            {items.map((q, i) => (
              <motion.div key={q.label} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.025 }}>
                <Link to={q.to} search={q.search} role="menuitem" onClick={() => setOpen(false)}
                  className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-muted">
                  <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow transition-transform group-hover:scale-110', q.tone)}><q.icon className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">{q.label}</span>
                    <span className="block text-[11px] text-muted-foreground">{q.hint}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Small pills that only appear when something about the apps needs the admin's attention. */
function StatusPills() {
  const { data, isError } = useConsoleStatus()
  const clock = useIndiaClock()
  const canSettings = hasPermission('SEC_SETTINGS')
  const pill = 'hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold md:inline-flex'
  return (
    <div className="flex items-center gap-1.5">
      {isError && <span className={cn(pill, 'bg-rose-100 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300')}><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" />Server not answering</span>}
      {data?.maintenanceMode && (
        canSettings
          ? <Link to="/settings" className={cn(pill, 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-400/10 dark:text-amber-300')}><Construction className="h-3.5 w-3.5" />Apps in maintenance</Link>
          : <span className={cn(pill, 'bg-amber-100 text-amber-800 dark:bg-amber-400/10 dark:text-amber-300')}><Construction className="h-3.5 w-3.5" />Apps in maintenance</span>
      )}
      {data && data.paymentMode !== 'BOTH' && !data.maintenanceMode && (
        <span className={cn(pill, 'bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300')} title="Payment mode set in Settings">{PAYMENT_LABEL[data.paymentMode] ?? data.paymentMode}</span>
      )}
      <span className="hidden rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium tabular-nums text-muted-foreground xl:inline" title="India time">{clock.time} IST</span>
    </div>
  )
}

export function Header() {
  const { toggleMobileSidebar } = useUIStore()
  const path = useRouterState({ select: (s) => s.location.pathname })
  const nav = navItemForPath(path)
  const Icon = nav ? ICON_MAP[nav.item.icon] : undefined
  const isDetail = !!nav && path !== nav.item.path

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center gap-3 border-b border-border/70 bg-background/75 px-4 backdrop-blur-xl sm:px-6">
      {/* Animated accent line */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px overflow-hidden" aria-hidden>
        <motion.div className="h-px w-1/3 bg-gradient-to-r from-transparent via-[#ff6a00] to-transparent"
          animate={{ x: ['-100%', '300%'] }} transition={{ repeat: Infinity, duration: 6, ease: 'easeInOut' }} />
      </div>

      <button type="button" onClick={toggleMobileSidebar} aria-label="Open navigation"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden">
        <Menu className="h-5 w-5" aria-hidden />
      </button>

      <AnimatePresence mode="wait">
        <motion.div key={nav?.item.path ?? path} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}
          className="flex min-w-0 flex-1 items-center gap-3">
          {Icon && (
            <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0b0c10] shadow-md sm:flex dark:bg-white/[0.06]">
              <Icon className={cn('h-[18px] w-[18px]', nav!.group.accent)} />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="hidden sm:inline">{nav?.group.title ?? 'Strike'}</span>
              {isDetail && <><ChevronRight className="hidden h-3 w-3 sm:inline" /><Link to={nav!.item.path} className="font-medium hover:text-foreground">{nav!.item.title}</Link></>}
            </div>
            <p className="truncate text-[15px] font-semibold leading-tight text-foreground">
              {isDetail ? 'Details' : nav?.item.title ?? 'Strike admin'}
              {!isDetail && nav?.item.hint && <span className="ml-2 hidden text-xs font-normal text-muted-foreground lg:inline">{nav.item.hint}</span>}
            </p>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="flex shrink-0 items-center gap-1.5">
        <StatusPills />
        <GlobalSearch />
        <QuickAdd />
        <NotificationBell />
        <ThemeToggle />
        <ProfileMenu />
      </div>
    </header>
  )
}
