import { PERMISSIONS } from '@/constants/permissions'

/** Live counts the sidebar can badge (from the admin alerts feed's "waiting" totals). */
export type SidebarBadgeKey = 'withdrawals' | 'menuChanges' | 'vendors' | 'redemptions' | 'supportChats'

export interface SidebarItem {
  title: string
  path: string
  icon: string
  /** One line about what the page is for — shown in tooltips and the header. */
  hint?: string
  permission?: string
  /** Shown only to SUPER_ADMIN (e.g. managing admin logins). */
  superAdminOnly?: boolean
  badge?: number | string
  /** Shows a live "waiting for you" count. */
  badgeKey?: SidebarBadgeKey
  children?: SidebarItem[]
}

export interface SidebarGroup {
  title: string
  /** Tailwind text colour for the group's icons. */
  accent: string
  items: SidebarItem[]
}

// Every path here must correspond to an actual registered route in `src/routes/protected-routes.tsx`.
// Each item's `permission` is the section (constants/sections.ts) that unlocks it; the backend
// enforces the same sections. Items without one (Profile) are open to every admin.
//
// NOTE: Branches (`/branches`) is intentionally NOT listed here — the route, feature folder, and
// backend integration all still exist, but Branches is out of scope for Version 1 and is hidden from
// the sidebar until a future version re-enables it.
export const SIDEBAR_NAVIGATION: SidebarGroup[] = [
  {
    title: 'Overview',
    accent: 'text-orange-400',
    items: [
      { title: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard', hint: 'Today at a glance', permission: PERMISSIONS.DASHBOARD.VIEW },
    ],
  },
  {
    title: 'People',
    accent: 'text-sky-400',
    items: [
      { title: 'Users', path: '/users', icon: 'Users', hint: 'Customers and their cards', permission: PERMISSIONS.USERS.VIEW },
      { title: 'Vendors', path: '/vendors', icon: 'Store', hint: 'Stores, owners and approvals', permission: PERMISSIONS.VENDORS.VIEW, badgeKey: 'vendors' },
      { title: 'Support chat', path: '/support', icon: 'MessagesSquare', hint: 'Chats from customers in the app', permission: PERMISSIONS.SUPPORT.CHAT, badgeKey: 'supportChats' },
    ],
  },
  {
    title: 'Commerce',
    accent: 'text-amber-400',
    items: [
      { title: 'Cards', path: '/cards', icon: 'Layers', hint: 'Meal cards on sale', permission: PERMISSIONS.CARDS.EDIT },
      { title: 'Categories', path: '/categories', icon: 'LayoutGrid', hint: 'Menu groups customers browse', permission: PERMISSIONS.CATEGORIES.EDIT },
      { title: 'Menus', path: '/menus', icon: 'UtensilsCrossed', hint: 'Menu changes to approve', permission: PERMISSIONS.MENUS.EDIT, badgeKey: 'menuChanges' },
      { title: 'Coupons', path: '/coupons', icon: 'Tag', hint: 'Discount codes', permission: PERMISSIONS.COUPONS.EDIT },
      { title: 'Redemptions', path: '/redemptions', icon: 'Receipt', hint: 'Meals redeemed at stores', permission: PERMISSIONS.REDEMPTIONS.VIEW, badgeKey: 'redemptions' },
    ],
  },
  {
    title: 'Finance',
    accent: 'text-emerald-400',
    items: [
      { title: 'Payments', path: '/payments', icon: 'Banknote', hint: 'Card purchases and refunds', permission: PERMISSIONS.PAYMENTS.VIEW },
      { title: 'Withdrawals', path: '/withdrawals', icon: 'ArrowDownCircle', hint: 'Vendor payouts', permission: PERMISSIONS.WITHDRAWALS.APPROVE, badgeKey: 'withdrawals' },
    ],
  },
  {
    title: 'Marketing',
    accent: 'text-fuchsia-400',
    items: [
      { title: 'Notifications', path: '/notifications', icon: 'Bell', hint: 'Push and in-app messages', permission: PERMISSIONS.NOTIFICATIONS.SEND },
      { title: 'Banners', path: '/banners', icon: 'Image', hint: 'Home screen carousel', permission: PERMISSIONS.BANNERS.MANAGE },
    ],
  },
  {
    title: 'Insights',
    accent: 'text-violet-400',
    items: [
      { title: 'Analytics', path: '/analytics', icon: 'TrendingUp', hint: 'Trends and comparisons', permission: PERMISSIONS.ANALYTICS.VIEW },
      { title: 'Reports', path: '/reports', icon: 'BarChart2', hint: 'Downloadable reports', permission: PERMISSIONS.REPORTS.EXPORT },
    ],
  },
  {
    title: 'System',
    accent: 'text-slate-300',
    items: [
      { title: 'Admins', path: '/admins', icon: 'ShieldCheck', hint: 'Who can sign in here', superAdminOnly: true },
      { title: 'API Keys', path: '/api-keys', icon: 'Key', hint: 'Payment gateway and keys', permission: PERMISSIONS.API_KEYS.EDIT },
      { title: 'Audit Logs', path: '/audit-logs', icon: 'FileText', hint: 'Every change, who and when', permission: PERMISSIONS.AUDIT_LOGS.VIEW },
      { title: 'Settings', path: '/settings', icon: 'Settings', hint: 'App access, payments, commission', permission: PERMISSIONS.SETTINGS.EDIT },
      { title: 'Profile', path: '/profile', icon: 'User', hint: 'Your account and security' },
    ],
  },
]

/** The nav item a URL belongs to (longest matching path), for the header title. */
export function navItemForPath(pathname: string): { item: SidebarItem; group: SidebarGroup } | undefined {
  let best: { item: SidebarItem; group: SidebarGroup } | undefined
  for (const group of SIDEBAR_NAVIGATION) {
    for (const item of group.items) {
      const hit = pathname === item.path || pathname.startsWith(`${item.path}/`)
      if (hit && (!best || item.path.length > best.item.path.length)) best = { item, group }
    }
  }
  return best
}
