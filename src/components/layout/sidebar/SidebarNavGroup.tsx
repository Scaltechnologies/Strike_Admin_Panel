import { memo, useId, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { PinStar } from './PinStar'
import { hasPermission, isSuperAdmin } from '@/core/auth/auth'
import { useAlertsStore } from '@/features/alerts/alerts-store'
import { SidebarNavItem } from './SidebarNavItem'
import { cn } from '@/lib/utils'
import type { SidebarGroup } from '@/core/navigation/sidebar'

interface SidebarNavGroupProps {
  group: SidebarGroup
  /** Icon-only rail mode — group headers/toggles are hidden, items render as a flat icon stack. */
  collapsed?: boolean
  pillId: string
  onMobileClose?: () => void
}

export const SidebarNavGroup = memo(function SidebarNavGroup({ group, collapsed, pillId, onMobileClose }: SidebarNavGroupProps) {
  const [expanded, setExpanded] = useState(true)
  const listId = useId()
  const waiting = useAlertsStore((s) => s.waiting)

  const visibleItems = group.items.filter(
    (item) => (!item.superAdminOnly || isSuperAdmin()) && (!item.permission || hasPermission(item.permission)),
  )
  if (visibleItems.length === 0) return null
  const pending = visibleItems.reduce((n, i) => n + (i.badgeKey ? Number(waiting[i.badgeKey] ?? 0) : 0), 0)

  return (
    <div className="mb-3">
      {collapsed ? (
        <div className="mx-auto mb-2 h-px w-8 bg-white/10" aria-hidden />
      ) : (
        <button type="button" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded} aria-controls={listId}
          className="group/head mb-1 flex w-full items-center gap-2 rounded-md px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35 transition-colors hover:text-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6a00]/60">
          <span className="flex-1 text-left">{group.title}</span>
          {!expanded && pending > 0 && <span className="rounded-full bg-[#ff4d1c] px-1.5 text-[9px] font-bold tracking-normal text-white">{pending}</span>}
          <ChevronDown className={cn('h-3 w-3 shrink-0 transition-transform duration-200', expanded ? 'rotate-0' : '-rotate-90')} aria-hidden />
        </button>
      )}
      <AnimatePresence initial={false}>
        {(collapsed || expanded) && (
          <motion.ul id={listId} role="list" className="space-y-0.5 overflow-hidden"
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}>
            {visibleItems.map((item) => (
              <li key={item.path} className="group/row relative">
                <SidebarNavItem item={item} accent={group.accent} collapsed={collapsed} pillId={pillId} onMobileClose={onMobileClose} />
                {!collapsed && <PinStar path={item.path} title={item.title} />}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
})
