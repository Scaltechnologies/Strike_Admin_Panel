import {
  LayoutDashboard, TrendingUp, Users, Store, Building2, GitBranch,
  ArrowDownCircle, Tag, Image, UtensilsCrossed, Bell, LayoutGrid,
  BarChart2, Settings, FileText, Key, Banknote, Layers, User, Receipt, ShieldCheck, MessagesSquare,
} from 'lucide-react'
import type { LucideProps } from 'lucide-react'
import type { SidebarItem } from '@/core/navigation/sidebar'
import { useMenuPendingCount } from '@/features/menus/api/menu-admin.api'
import { useAlertsStore } from '@/features/alerts/alerts-store'

type IconComponent = React.ComponentType<LucideProps>

export const ICON_MAP: Record<string, IconComponent> = {
  LayoutDashboard, TrendingUp, Users, Store, Building2, GitBranch,
  ArrowDownCircle, Tag, Image, UtensilsCrossed, Bell, LayoutGrid,
  BarChart2, Settings, FileText, Key, Banknote, Layers, User, Receipt, ShieldCheck, MessagesSquare,
}

/** How many things wait in this section (live from the alerts feed; menus also has its own count). */
export function useItemBadge(item: SidebarItem): number | undefined {
  const waiting = useAlertsStore((s) => s.waiting)
  const pendingMenus = useMenuPendingCount(item.path === '/menus')
  if (typeof item.badge === 'number') return item.badge
  const live = item.badgeKey ? waiting[item.badgeKey] : undefined
  const menus = item.path === '/menus' ? pendingMenus.data : undefined
  const n = Math.max(Number(live ?? 0), Number(menus ?? 0))
  return n > 0 ? n : undefined
}
