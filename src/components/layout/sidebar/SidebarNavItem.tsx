import { memo, useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import type { SidebarItem } from '@/core/navigation/sidebar'
import { ICON_MAP, useItemBadge } from './nav-meta'


interface SidebarNavItemProps {
  item: SidebarItem
  /** Tailwind colour for the icon when not active. */
  accent: string
  /** Icon-only rail mode — hides the label and shows it in a hover/focus tooltip instead. */
  collapsed?: boolean
  /** Unique per sidebar instance so the sliding highlight doesn't jump between desktop and mobile. */
  pillId: string
  onMobileClose?: () => void
}


export const SidebarNavItem = memo(function SidebarNavItem({ item, accent, collapsed, pillId, onMobileClose }: SidebarNavItemProps) {
  const currentPath = useRouterState({ select: (s) => s.location.pathname })
  const isActive = currentPath === item.path || currentPath.startsWith(`${item.path}/`)
  const Icon = ICON_MAP[item.icon]
  const badge = useItemBadge(item)
  const [tip, setTip] = useState<{ top: number; left: number } | null>(null)
  const showTip = (el: HTMLElement) => {
    if (!collapsed) return
    const r = el.getBoundingClientRect()
    setTip({ top: r.top + r.height / 2, left: r.right + 12 })
  }

  return (
    <Link
      to={item.path}
      onClick={onMobileClose}
      onMouseEnter={(e) => showTip(e.currentTarget)}
      onMouseLeave={() => setTip(null)}
      onFocus={(e) => showTip(e.currentTarget)}
      onBlur={() => setTip(null)}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'group/item relative flex items-center gap-3 rounded-xl py-2 text-[13px] font-medium outline-none transition-colors',
        'focus-visible:ring-2 focus-visible:ring-[#ff6a00]/60',
        collapsed ? 'justify-center px-2' : 'px-2.5 group-hover/row:pr-9',
        isActive ? 'text-white' : 'text-white/60 hover:bg-white/[0.06] hover:text-white',
      )}
    >
      {isActive && (
        <motion.span layoutId={pillId} transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          className="absolute inset-0 overflow-hidden rounded-xl bg-gradient-to-r from-[#e01a00] to-[#ff6a00] shadow-lg shadow-[#ff4d1c]/30">
          <motion.span aria-hidden className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
            initial={{ x: "-150%" }} animate={{ x: "450%" }} transition={{ repeat: Infinity, duration: 3.2, repeatDelay: 2.5, ease: "easeInOut" }} />
        </motion.span>
      )}
      {Icon && (
        <span className={cn('relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-200',
          isActive ? 'bg-white/15' : 'bg-white/[0.04] group-hover/item:scale-110 group-hover/item:bg-white/[0.08]')}>
          <Icon className={cn('h-[15px] w-[15px] transition-transform duration-300 group-hover/item:rotate-[-8deg]', isActive ? 'text-white' : accent)} aria-hidden />
        </span>
      )}

      {!collapsed && (
        <>
          <span className="relative min-w-0 flex-1 truncate">{item.title}</span>
          {badge !== undefined && (
            <span className="relative flex">
              {!isActive && <span className="absolute inset-0 animate-ping rounded-full bg-[#ff4d1c]/40" aria-hidden />}
              <span className={cn('relative flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold tabular-nums',
                isActive ? 'bg-white text-[#e01a00]' : 'bg-[#ff4d1c] text-white')}>{badge > 99 ? '99+' : badge}</span>
            </span>
          )}
        </>
      )}

      {collapsed && (
        <>
          {badge !== undefined && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff4d1c] px-1 text-[9px] font-bold text-white ring-2 ring-[#0b0c10]">{badge > 9 ? '9+' : badge}</span>
          )}
          {/* Fixed so the scrolling nav can't clip it; placed beside the icon on hover. */}
          <span role="tooltip" style={tip ? { top: tip.top, left: tip.left } : undefined}
            className={cn(
              'pointer-events-none fixed z-[60] -translate-y-1/2 whitespace-nowrap rounded-xl',
              'bg-zinc-900 px-3 py-2 text-xs text-white shadow-xl ring-1 ring-white/10',
              'transition-opacity duration-150', tip ? 'opacity-100' : 'opacity-0',
            )}>
            <span className="block font-semibold">{item.title}{badge !== undefined && <span className="ml-1.5 rounded-full bg-[#ff4d1c] px-1.5 text-[10px]">{badge}</span>}</span>
            {item.hint && <span className="block text-[11px] text-white/60">{item.hint}</span>}
          </span>
        </>
      )}
    </Link>
  )
})
