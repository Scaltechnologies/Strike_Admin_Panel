import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import {
  ArrowRight, CornerDownLeft, CreditCard, History, Keyboard, Loader2, LogOut, Moon, PanelLeft, Search, Shapes, Store, Sun, Tag, User,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/store/ui-store'
import { hasPermission, isSuperAdmin } from '@/core/auth/auth'
import { useTheme } from '@/core/theme/use-theme'
import { useLogout } from '@/features/auth/hooks/useLogout'
import { SIDEBAR_NAVIGATION, navItemForPath } from '@/core/navigation/sidebar'
import { formatRelative } from '@/utils/helpers/date'
import { ICON_MAP } from '../sidebar/nav-meta'
import { useConsoleSearch } from '../console/console-api'
import { useConsoleStore } from '../console/console-store'
import { QUICK_ACTIONS } from '../console/quick-actions'

const ITEM = 'flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground data-[selected=true]:bg-primary/10 data-[selected=true]:text-foreground cursor-pointer'
const HEADINGS = '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.14em] [&_[cmdk-group-heading]]:text-muted-foreground/70'

function Tile({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-sm', className)}>{children}</span>
}

function useDebounced<T>(v: T, ms = 220) {
  const [d, setD] = useState(v)
  useEffect(() => { const t = window.setTimeout(() => setD(v), ms); return () => window.clearTimeout(t) }, [v, ms])
  return d
}

const initials = (s: string | null | undefined) => (s ?? '?').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '#'

/** Ctrl K: jump to any page, find a customer / vendor / store / card / coupon / category, or run an action. */
export function GlobalSearch() {
  const { searchOpen, setSearchOpen, toggleSidebar } = useUIStore()
  const navigate = useNavigate()
  const { resolvedTheme, setTheme } = useTheme()
  const { mutate: logout } = useLogout()
  const recent = useConsoleStore((s) => s.recent)
  const setShortcutsOpen = useConsoleStore((s) => s.setShortcutsOpen)
  const [q, setQ] = useState('')
  const dq = useDebounced(q)
  const search = useConsoleSearch(dq)
  const hits = dq.trim().length >= 2 ? search.data : undefined

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true) }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [setSearchOpen])

  const pages = useMemo(() => SIDEBAR_NAVIGATION.flatMap((g) => g.items
    .filter((i) => (!i.superAdminOnly || isSuperAdmin()) && (!i.permission || hasPermission(i.permission)))
    .map((i) => ({ ...i, group: g }))), [])
  const recentPages = recent.map((r) => ({ r, nav: navItemForPath(r.path) })).filter((x) => x.nav && pages.some((p) => p.path === x.nav!.item.path))
  const actions = QUICK_ACTIONS.filter((a) => a.allowed())

  const go = (to: string, search?: Record<string, string>) => {
    setSearchOpen(false)
    setQ('')
    void navigate({ to, search })
  }
  const run = (fn: () => void) => { setSearchOpen(false); setQ(''); fn() }
  const any = hits && Object.values(hits).some((v) => Array.isArray(v) && v.length > 0)

  return (
    <>
      <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search (Ctrl+K)"
        className="hidden h-9 items-center gap-2 rounded-xl border border-border bg-card/70 px-3 text-sm text-muted-foreground shadow-sm transition-colors hover:bg-card hover:text-foreground sm:flex">
        <Search className="h-4 w-4" aria-hidden />
        <span className="hidden md:inline">Search…</span>
        <kbd className="hidden rounded-md border border-border bg-background px-1.5 text-[10px] font-medium md:inline">Ctrl K</kbd>
      </button>
      <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search"
        className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground sm:hidden"><Search className="h-4 w-4" /></button>

      <CommandDialog open={searchOpen} onOpenChange={(o) => { setSearchOpen(o); if (!o) setQ('') }} title="Search" description="Find people, stores, cards and pages" className="sm:max-w-2xl">
        <Command className={HEADINGS} loop>
          <div className="relative">
            <CommandInput value={q} onValueChange={setQ} placeholder="Search customers, vendors, stores, cards, coupons, pages…" className="h-12 text-[15px]" />
            {search.isFetching && dq.length >= 2 && <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
          </div>
          <CommandList className="max-h-[60vh] overflow-auto p-1.5">
            <CommandEmpty className="py-10 text-center text-sm text-muted-foreground">
              {dq.length >= 2 && search.isFetching ? 'Searching…' : 'Nothing found. Try a name, mobile number, code or #id.'}
            </CommandEmpty>

            {!q && recentPages.length > 0 && (
              <CommandGroup heading="Recently opened">
                {recentPages.slice(0, 4).map(({ r, nav }) => {
                  const Icon = ICON_MAP[nav!.item.icon] ?? History
                  return (
                    <CommandItem key={r.path} value={`recent ${nav!.item.title}`} onSelect={() => go(r.path)} className={ITEM}>
                      <Tile className="from-zinc-500 to-zinc-700"><Icon className="h-4 w-4" /></Tile>
                      <span className="flex-1">{nav!.item.title}{r.path !== nav!.item.path && <span className="text-muted-foreground"> · details</span>}</span>
                      <span className="text-[11px] text-muted-foreground">{formatRelative(new Date(r.at).toISOString())}</span>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )}

            {any && (
              <>
                {!!hits?.customers?.length && (
                  <CommandGroup heading="Customers">
                    {hits.customers.map((c) => (
                      <CommandItem key={`u${c.id}`} value={`${dq} customer ${c.name ?? ''} ${c.mobile ?? ''} ${c.id}`} onSelect={() => go(`/users/${c.id}`)} className={ITEM}>
                        <Tile className="from-pink-400 to-rose-500"><span className="text-[11px] font-bold">{initials(c.name)}</span></Tile>
                        <span className="min-w-0 flex-1"><span className="block truncate">{c.name || 'No name'}</span><span className="block text-[11px] text-muted-foreground">{c.mobile} · #{c.id}</span></span>
                        {c.banned && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-400/10 dark:text-rose-300">Banned</span>}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {!!hits?.vendors?.length && (
                  <CommandGroup heading="Vendors">
                    {hits.vendors.map((v) => (
                      <CommandItem key={`v${v.id}`} value={`${dq} vendor ${v.name ?? ''} ${v.mobile ?? ''} ${v.id}`} onSelect={() => go(`/vendors/${v.id}`)} className={ITEM}>
                        <Tile className="from-sky-400 to-indigo-600"><Store className="h-4 w-4" /></Tile>
                        <span className="min-w-0 flex-1"><span className="block truncate">{v.name || `Vendor #${v.id}`}</span><span className="block text-[11px] text-muted-foreground">{v.mobile} · {(v.status ?? '').toLowerCase()}</span></span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {!!hits?.stores?.length && (
                  <CommandGroup heading="Stores">
                    {hits.stores.map((s) => (
                      <CommandItem key={`s${s.id}`} value={`${dq} store ${s.name ?? ''} ${s.address ?? ''} ${s.id}`} onSelect={() => go(s.vendorId ? `/vendors/${s.vendorId}` : '/vendors')} className={ITEM}>
                        <Tile className="from-emerald-400 to-teal-600"><Store className="h-4 w-4" /></Tile>
                        <span className="min-w-0 flex-1"><span className="block truncate">{s.name}</span><span className="block truncate text-[11px] text-muted-foreground">{s.address}</span></span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {!!hits?.cards?.length && (
                  <CommandGroup heading="Cards">
                    {hits.cards.map((c) => (
                      <CommandItem key={`c${c.id}`} value={`${dq} card ${c.name ?? ''} ${c.id}`} onSelect={() => go(`/cards/${c.id}`)} className={ITEM}>
                        <Tile className="from-[#e01a00] to-[#ff6a00]"><CreditCard className="h-4 w-4" /></Tile>
                        <span className="flex-1 truncate">{c.name}</span>
                        <span className="text-[11px] text-muted-foreground">{c.price != null ? `₹${Number(c.price).toLocaleString('en-IN')}` : ''}{!c.isActive && ' · paused'}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {!!hits?.coupons?.length && (
                  <CommandGroup heading="Coupons">
                    {hits.coupons.map((c) => (
                      <CommandItem key={`k${c.id}`} value={`${dq} coupon ${c.code ?? ''} ${c.title ?? ''}`} onSelect={() => go(`/coupons/${c.id}`)} className={ITEM}>
                        <Tile className="from-amber-400 to-orange-600"><Tag className="h-4 w-4" /></Tile>
                        <span className="min-w-0 flex-1"><span className="block font-mono text-[13px]">{c.code}</span><span className="block truncate text-[11px] text-muted-foreground">{c.title}</span></span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {!!hits?.categories?.length && (
                  <CommandGroup heading="Categories">
                    {hits.categories.map((c) => (
                      <CommandItem key={`g${c.id}`} value={`${dq} category ${c.name}`} onSelect={() => go(`/categories/${c.id}`)} className={ITEM}>
                        <Tile className="from-violet-500 to-fuchsia-600"><Shapes className="h-4 w-4" /></Tile>
                        <span className="flex-1">{c.name}</span>
                        {c.status !== 'ACTIVE' && <span className="text-[11px] text-muted-foreground">hidden</span>}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
              </>
            )}

            <CommandGroup heading="Pages">
              {pages.map((p) => {
                const Icon = ICON_MAP[p.icon]
                return (
                  <CommandItem key={p.path} value={`page ${p.title} ${p.hint ?? ''} ${p.group.title}`} onSelect={() => go(p.path)} className={ITEM}>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0b0c10] dark:bg-white/[0.06]">{Icon && <Icon className={cn('h-4 w-4', p.group.accent)} />}</span>
                    <span className="min-w-0 flex-1"><span className="block">{p.title}</span>{p.hint && <span className="block truncate text-[11px] text-muted-foreground">{p.hint}</span>}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </CommandItem>
                )
              })}
            </CommandGroup>

            <CommandGroup heading="Actions">
              {actions.map((a) => (
                <CommandItem key={a.label} value={`action ${a.label} ${a.hint}`} onSelect={() => go(a.to, a.search)} className={ITEM}>
                  <Tile className={a.tone}><a.icon className="h-4 w-4" /></Tile>
                  <span className="min-w-0 flex-1"><span className="block">{a.label}</span><span className="block text-[11px] text-muted-foreground">{a.hint}</span></span>
                </CommandItem>
              ))}
              <CommandItem value="action theme dark light mode" onSelect={() => run(() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark'))} className={ITEM}>
                <Tile className="from-zinc-600 to-zinc-800">{resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</Tile>
                <span className="flex-1">Switch to {resolvedTheme === 'dark' ? 'light' : 'dark'} mode</span>
              </CommandItem>
              <CommandItem value="action collapse expand sidebar" onSelect={() => run(toggleSidebar)} className={ITEM}>
                <Tile className="from-zinc-600 to-zinc-800"><PanelLeft className="h-4 w-4" /></Tile>
                <span className="flex-1">Collapse / expand the sidebar</span><kbd className="rounded border border-border px-1.5 text-[10px] text-muted-foreground">[</kbd>
              </CommandItem>
              <CommandItem value="action keyboard shortcuts help" onSelect={() => run(() => setShortcutsOpen(true))} className={ITEM}>
                <Tile className="from-zinc-600 to-zinc-800"><Keyboard className="h-4 w-4" /></Tile>
                <span className="flex-1">Keyboard shortcuts</span><kbd className="rounded border border-border px-1.5 text-[10px] text-muted-foreground">?</kbd>
              </CommandItem>
              <CommandItem value="action my profile account" onSelect={() => go('/profile')} className={ITEM}>
                <Tile className="from-orange-300 to-[#e01a00]"><User className="h-4 w-4" /></Tile>
                <span className="flex-1">My profile</span>
              </CommandItem>
              <CommandItem value="action sign out logout" onSelect={() => run(() => logout())} className={ITEM}>
                <Tile className="from-rose-500 to-red-600"><LogOut className="h-4 w-4" /></Tile>
                <span className="flex-1">Sign out</span>
              </CommandItem>
            </CommandGroup>
          </CommandList>
          <div className="flex items-center gap-4 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1"><kbd className="rounded border border-border px-1">↑</kbd><kbd className="rounded border border-border px-1">↓</kbd> move</span>
            <span className="flex items-center gap-1"><CornerDownLeft className="h-3 w-3" /> open</span>
            <span className="flex items-center gap-1"><kbd className="rounded border border-border px-1">Esc</kbd> close</span>
            <span className="ml-auto">Tip: type a mobile number or #id</span>
          </div>
        </Command>
      </CommandDialog>
    </>
  )
}
