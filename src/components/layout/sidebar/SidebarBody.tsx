import { Link, useNavigate } from '@tanstack/react-router'
import { hasPermission } from '@/core/auth/auth'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Clock, LogOut, Moon, Search, Sun, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { StrikeLogo } from '@/components/brand/StrikeLogo'
import { useAuthStore } from '@/store/auth-store'
import { useUIStore } from '@/store/ui-store'
import { useLogout } from '@/features/auth/hooks/useLogout'
import { useTheme } from '@/core/theme/use-theme'
import { useRef } from 'react'
import { SIDEBAR_NAVIGATION, type SidebarGroup, type SidebarItem } from '@/core/navigation/sidebar'
import { useConsoleStore } from '../console/console-store'
import { TodayPulse } from './TodayPulse'
import { ROLE_LABELS, type Role } from '@/constants/roles'
import env from '@/config/env'
import { PAYMENT_LABEL, useConsoleStatus, useIndiaClock } from '../console/useConsoleStatus'
import { SidebarNavGroup } from './SidebarNavGroup'

/** Everything inside the sidebar; the desktop rail and the mobile drawer both render this. */
export function SidebarBody({ collapsed, mobile, onClose }: { collapsed: boolean; mobile?: boolean; onClose?: () => void }) {
  const user = useAuthStore((s) => s.user)
  const { toggleSidebar, setSearchOpen } = useUIStore()
  const { mutate: logout, isPending } = useLogout()
  const { resolvedTheme, setTheme } = useTheme()
  const status = useConsoleStatus()
  const navigate = useNavigate()
  const canSettings = hasPermission('SEC_SETTINGS')
  const clock = useIndiaClock()
  const s = status.data
  const isDark = resolvedTheme === 'dark'
  const initials = user?.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) ?? '?'
  const roleLabel = user ? (ROLE_LABELS[user.role as Role] ?? user.role) : ''
  const health = status.isError ? { dot: 'bg-rose-500', text: 'Server not answering' }
    : !s ? { dot: 'bg-white/30', text: 'Checking…' }
    : s.maintenanceMode ? { dot: 'bg-amber-400', text: 'Apps in maintenance' }
    : { dot: 'bg-emerald-400', text: 'Apps are live' }

  const pinned = useConsoleStore((st) => st.pinned)
  const pinnedItems = pinned
    .map((p) => SIDEBAR_NAVIGATION.flatMap((g) => g.items).find((i) => i.path === p))
    .filter((i): i is SidebarItem => !!i)
  const pinnedGroup: SidebarGroup | null = pinnedItems.length ? { title: 'Pinned', accent: 'text-amber-300', items: pinnedItems } : null
  const rootRef = useRef<HTMLDivElement>(null)
  const spotlight = (e: React.MouseEvent) => {
    const el = rootRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${e.clientX - r.left}px`)
    el.style.setProperty('--my', `${e.clientY - r.top}px`)
  }

  return (
    <div ref={rootRef} onMouseMove={spotlight} className="group/side relative flex h-full flex-col overflow-hidden bg-[#0b0c10] text-white">
      {/* Soft light that follows the mouse */}
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/side:opacity-100" aria-hidden
        style={{ background: 'radial-gradient(260px circle at var(--mx, 50%) var(--my, 30%), rgba(255,106,0,0.10), transparent 70%)' }} />
      {/* Ambient glow + grid */}
      <div className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-[#ff4d1c]/25 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-24 -right-20 h-56 w-56 rounded-full bg-fuchsia-600/10 blur-3xl" aria-hidden />
      <div className="auth-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />

      {/* Brand */}
      <div className={cn('relative flex h-16 shrink-0 items-center gap-3', collapsed ? 'justify-center px-2' : 'px-4')}>
        <div className="relative shrink-0">
          <motion.span aria-hidden className="absolute -inset-1.5 rounded-xl bg-[conic-gradient(from_0deg,#ff6a00,#e01a00,#a855f7,#ff6a00)] opacity-60 blur-md"
            animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 10, ease: 'linear' }} />
          <StrikeLogo className="relative h-9 w-9" />
        </div>
        {!collapsed && (
          <motion.div initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[15px] font-bold tracking-tight">Strike
              <span className={cn('rounded-md px-1.5 py-px text-[9px] font-bold uppercase tracking-wider',
                env.isDevelopment ? 'bg-amber-400/15 text-amber-300' : 'bg-emerald-400/15 text-emerald-300')}>{env.environment}</span>
            </p>
            <p className="text-[11px] text-white/45">Admin console</p>
          </motion.div>
        )}
        {mobile && (
          <button type="button" onClick={onClose} aria-label="Close navigation" className="flex h-8 w-8 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
        )}
      </div>

      {/* Live status + search */}
      <div className={cn('relative shrink-0 space-y-2', collapsed ? 'px-2 pb-3' : 'px-3 pb-3')}>
        {collapsed ? (
          <div className="flex justify-center" title={health.text}>
            <span className="relative flex h-2.5 w-2.5"><span className={cn('absolute inset-0 animate-ping rounded-full opacity-60', health.dot)} /><span className={cn('relative h-2.5 w-2.5 rounded-full', health.dot)} /></span>
          </div>
        ) : (
          <div role={canSettings ? "link" : undefined} tabIndex={canSettings ? 0 : undefined} title={canSettings ? "Open Settings → App access" : undefined}
            onClick={() => { if (canSettings) { onClose?.(); void navigate({ to: "/settings" }) } }}
            onKeyDown={(e) => { if (canSettings && e.key === "Enter") { onClose?.(); void navigate({ to: "/settings" }) } }}
            className={cn("block rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 transition-colors", canSettings && "cursor-pointer hover:bg-white/[0.07]")}>
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="relative flex h-2 w-2"><span className={cn('absolute inset-0 animate-ping rounded-full opacity-60', health.dot)} /><span className={cn('relative h-2 w-2 rounded-full', health.dot)} /></span>
              <span className="flex-1">{health.text}</span>
              {s && <span className={cn('tabular-nums text-[10px]', s.ms > 800 ? 'text-amber-300' : 'text-white/40')} title="How fast the server answered">{s.ms} ms</span>}
            </div>
            {s && <p className="mt-0.5 pl-4 text-[10px] text-white/40">{PAYMENT_LABEL[s.paymentMode] ?? s.paymentMode}</p>}
          </div>
        )}
        <button type="button" onClick={() => { onClose?.(); setSearchOpen(true) }} title="Search (Ctrl K)"
          className={cn('flex w-full items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] text-xs text-white/50 transition-colors hover:bg-white/[0.08] hover:text-white',
            collapsed ? 'h-9 justify-center' : 'px-3 py-2')}>
          <Search className="h-3.5 w-3.5" />
          {!collapsed && <><span className="flex-1 text-left">Search anything…</span><kbd className="rounded bg-white/10 px-1.5 py-px font-sans text-[10px]">Ctrl K</kbd></>}
        </button>
      </div>

      {/* Navigation */}
      <nav className={cn('relative flex-1 overflow-y-auto overflow-x-hidden pb-4 pt-1 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.15)_transparent]', collapsed ? 'px-2' : 'px-2.5')}
        aria-label="Main navigation">
        {!collapsed && <div className="mb-3"><TodayPulse onNavigate={onClose} /></div>}
        {pinnedGroup && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
            <SidebarNavGroup group={pinnedGroup} collapsed={collapsed} pillId={mobile ? 'nav-pill-mobile-pinned' : 'nav-pill-pinned'} onMobileClose={onClose} />
          </motion.div>
        )}
        {SIDEBAR_NAVIGATION.map((group) => (
          <SidebarNavGroup key={group.title} group={group} collapsed={collapsed} pillId={mobile ? 'nav-pill-mobile' : 'nav-pill'} onMobileClose={onClose} />
        ))}
      </nav>

      {/* Footer */}
      <div className="relative shrink-0 border-t border-white/10 p-2.5">
        <Link to="/profile" onClick={onClose} title={collapsed ? user?.name : undefined}
          className={cn('group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-white/[0.06]', collapsed && 'justify-center')}>
          <span className="relative shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-300 via-[#ff4d1c] to-[#e01a00] text-xs font-bold shadow-lg shadow-orange-600/30">{initials}</span>
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0b0c10] bg-emerald-400" />
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold">{user?.name ?? '—'}</span>
              <span className="block truncate text-[11px] text-white/45">{roleLabel}</span>
            </span>
          )}
        </Link>
        <div className={cn('mt-1 flex items-center', collapsed ? 'flex-col gap-1' : 'gap-1')}>
          {!collapsed && (
            <span className="flex flex-1 items-center gap-1.5 px-2 text-[10px] text-white/40" title="India time">
              <Clock className="h-3 w-3" />{clock.date} · {clock.time}
            </span>
          )}
          <button type="button" onClick={() => setTheme(isDark ? 'light' : 'dark')} title={isDark ? 'Light mode' : 'Dark mode'} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/10 hover:text-white">
            <motion.span key={isDark ? 'sun' : 'moon'} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}>{isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</motion.span>
          </button>
          {!mobile && (
            <button type="button" onClick={toggleSidebar} title={collapsed ? 'Expand' : 'Collapse'} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/10 hover:text-white">
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
          <button type="button" onClick={() => logout()} disabled={isPending} title="Sign out" aria-label="Sign out"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-50">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        {!collapsed && <p className="mt-1 px-2 text-[9px] text-white/25">v{env.version}</p>}
      </div>
    </div>
  )
}
