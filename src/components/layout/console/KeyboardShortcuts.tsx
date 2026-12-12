import { useEffect, useRef } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { Keyboard } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useUIStore } from '@/store/ui-store'
import { hasPermission, isSuperAdmin } from '@/core/auth/auth'
import { SIDEBAR_NAVIGATION, navItemForPath } from '@/core/navigation/sidebar'
import { useConsoleStore } from './console-store'

/** "G then <key>" jumps. Letters are picked to be easy to remember. */
const GO: Record<string, string> = {
  d: '/dashboard', u: '/users', v: '/vendors', c: '/cards', m: '/menus', r: '/redemptions', p: '/payments',
  w: '/withdrawals', n: '/notifications', b: '/banners', a: '/analytics', e: '/reports', l: '/audit-logs', s: '/settings', o: '/profile', h: '/support',
}

const allowed = (path: string) => {
  const item = SIDEBAR_NAVIGATION.flatMap((g) => g.items).find((i) => i.path === path)
  return !!item && (!item.superAdminOnly || isSuperAdmin()) && (!item.permission || hasPermission(item.permission))
}

const typing = (el: EventTarget | null) => {
  const t = el as HTMLElement | null
  return !!t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
}

function Key({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-b-2 border-border bg-muted px-1.5 font-sans text-[11px] font-semibold text-foreground">{children}</kbd>
}

/** Global keys + the "?" guide; also remembers which pages were opened (for Recent in search). */
export function KeyboardShortcuts() {
  const navigate = useNavigate()
  const path = useRouterState({ select: (s) => s.location.pathname })
  const open = useConsoleStore((s) => s.shortcutsOpen)
  const setOpen = useConsoleStore((s) => s.setShortcutsOpen)
  const visit = useConsoleStore((s) => s.visit)
  const { toggleSidebar, setSearchOpen } = useUIStore()
  const pendingG = useRef<number | null>(null)

  // Remember the page for "Recently opened".
  useEffect(() => {
    if (navItemForPath(path)) visit(path)
  }, [path, visit])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return
      const k = e.key.toLowerCase()
      if (pendingG.current != null) {
        window.clearTimeout(pendingG.current)
        pendingG.current = null
        const to = GO[k]
        if (to && allowed(to)) {
          e.preventDefault()
          void navigate({ to })
          const title = navItemForPath(to)?.item.title
          toast(`→ ${title}`, { duration: 1200 })
        }
        return
      }
      if (k === 'g') { pendingG.current = window.setTimeout(() => { pendingG.current = null }, 1200); return }
      if (e.key === '?') { e.preventDefault(); setOpen(true); return }
      if (k === '/') { e.preventDefault(); setSearchOpen(true); return }
      if (k === '[') { e.preventDefault(); toggleSidebar() }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [navigate, setOpen, setSearchOpen, toggleSidebar])

  const jumps = Object.entries(GO).filter(([, to]) => allowed(to))
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-primary" />Keyboard shortcuts</DialogTitle>
          <DialogDescription>Move around without the mouse. They don’t fire while you’re typing in a box.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Anywhere</p>
            <ul className="space-y-2 text-sm">
              {[
                [['Ctrl', 'K'], 'Search everything'],
                [['/'], 'Search everything'],
                [['['], 'Collapse / expand the sidebar'],
                [['?'], 'This guide'],
              ].map(([keys, label], i) => (
                <motion.li key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="flex items-center justify-between gap-3">
                  <span className="text-foreground">{label as string}</span>
                  <span className="flex gap-1">{(keys as string[]).map((k) => <Key key={k}>{k}</Key>)}</span>
                </motion.li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Go to — press G, then</p>
            <ul className="grid grid-cols-1 gap-1.5 text-sm">
              {jumps.map(([k, to], i) => (
                <motion.li key={k} initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }} className="flex items-center justify-between gap-3">
                  <span className="text-foreground">{navItemForPath(to)?.item.title}</span>
                  <span className="flex gap-1"><Key>G</Key><Key>{k.toUpperCase()}</Key></span>
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
