import { useCallback, useMemo, useState } from 'react'
import { AnimatePresence, motion, Reorder } from 'framer-motion'
import {
  AlertTriangle, ArrowDownUp, Check, CreditCard, LayoutGrid, Plus, Search, Shapes, Smartphone, Store, TrendingUp, UtensilsCrossed, X,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { DeleteConfirmation } from '@/components/common/DeleteConfirmation'
import { AnimatedNumber } from '@/features/dashboard/components/dashboard-ui'
import { staggerContainer } from '@/features/dashboard/utils/dashboard-format'
import { DonutCard } from '@/features/analytics/components/AnalyticsCharts'
import { SERIES } from '@/features/analytics/api/analytics-insights.api'
import { useCategoryList, useDeleteCategory, useUpdateCategoryStatus } from './hooks/useCategories'
import { useCategoryInsights, useReorderCategories } from './api/category-insights.api'
import { CategoryForm } from './components/CategoryForm'
import { AppCategoryRow, CategoryBubble, CategoryCard, ReorderRow } from './components/CategoryViews'
import type { CategoryResponse } from './types/category.types'
import { EMPTY_STATS, categoryFlags, change } from './utils/category-meta'

type Filter = 'all' | 'on' | 'off' | 'attention'
type Sort = 'app' | 'popular' | 'items' | 'az'

function HeroStat({ icon: Icon, label, value, hint, tone }: { icon: LucideIcon; label: string; value: number | undefined; hint?: string; tone: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur-md">
      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-lg', tone)}><Icon className="h-4 w-4" /></span>
      <span className="min-w-0">
        <span className="block text-xl font-bold leading-none text-white">{value == null ? '—' : <AnimatedNumber value={value} />}</span>
        <span className="mt-1 block line-clamp-2 text-[11px] leading-snug text-white/60 sm:truncate">{label}</span>
        {hint && <span className="block truncate text-[10px] text-white/40">{hint}</span>}
      </span>
    </div>
  )
}

export function CategoriesPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<CategoryResponse | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CategoryResponse | null>(null)
  const [createNonce, setCreateNonce] = useState(0)
  const [days, setDays] = useState(30)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('app')
  const [reordering, setReordering] = useState(false)
  const [draft, setDraft] = useState<CategoryResponse[] | null>(null)
  const [hovered, setHovered] = useState<number | undefined>()

  const list = useCategoryList()
  const insights = useCategoryInsights(days)
  const { mutate: toggleStatus, variables: togglingVars, isPending: toggling } = useUpdateCategoryStatus()
  const { mutate: deleteCategory, isPending: deleting } = useDeleteCategory()
  const reorder = useReorderCategories()

  const openCreate = useCallback(() => { setEditing(null); setCreateNonce((n) => n + 1); setFormOpen(true) }, [])
  const openEdit = useCallback((c: CategoryResponse) => { setEditing(c); setFormOpen(true) }, [])

  const categories = useMemo(() => [...(list.data ?? [])].sort((a, b) => (a.displayOrder ?? 1e9) - (b.displayOrder ?? 1e9) || a.id - b.id), [list.data])
  const statsById = useMemo(() => new Map((insights.data?.categories ?? []).map((s) => [s.id, s])), [insights.data])
  const statsOf = (id: number) => statsById.get(id) ?? EMPTY_STATS
  const rankOf = useMemo(() => new Map(categories.map((c, i) => [c.id, i + 1])), [categories])
  const t = insights.data?.totals

  const active = categories.filter((c) => c.status === 'ACTIVE')
  const needAttention = categories.filter((c) => categoryFlags(c, statsOf(c.id)).some((f) => f.tone !== 'sky'))
  const shown = useMemo(() => {
    let rows = categories.filter((c) => !q || `${c.name} ${c.description ?? ''}`.toLowerCase().includes(q.toLowerCase()))
    if (filter === 'on') rows = rows.filter((c) => c.status === 'ACTIVE')
    if (filter === 'off') rows = rows.filter((c) => c.status !== 'ACTIVE')
    if (filter === 'attention') rows = rows.filter((c) => categoryFlags(c, statsById.get(c.id) ?? EMPTY_STATS).some((f) => f.tone !== 'sky'))
    const s = (c: CategoryResponse) => statsById.get(c.id) ?? EMPTY_STATS
    if (sort === 'popular') rows = [...rows].sort((a, b) => s(b).redeemedQty - s(a).redeemedQty || s(b).items - s(a).items)
    if (sort === 'items') rows = [...rows].sort((a, b) => s(b).items - s(a).items)
    if (sort === 'az') rows = [...rows].sort((a, b) => a.name.localeCompare(b.name))
    return rows
  }, [categories, q, filter, sort, statsById])

  const order = draft ?? categories
  const dirty = draft != null && draft.map((c) => c.id).join() !== categories.map((c) => c.id).join()
  const redeemedDelta = t ? change(Number(t.redeemedQty ?? 0), Number(t.previousQty ?? 0)) : null

  const FILTERS: { id: Filter; label: string; n: number }[] = [
    { id: 'all', label: 'All', n: categories.length },
    { id: 'on', label: 'In the app', n: active.length },
    { id: 'off', label: 'Hidden', n: categories.length - active.length },
    { id: 'attention', label: 'Needs a look', n: needAttention.length },
  ]

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-[#0b0c10] p-6 text-white shadow-xl shadow-black/10 sm:p-7">
        <div className="auth-aurora pointer-events-none absolute inset-0 opacity-70" aria-hidden><span /><span /><span /></div>
        <div className="auth-grid pointer-events-none absolute inset-0" aria-hidden />
        {/* Floating category bubbles */}
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 lg:block" aria-hidden>
          {active.slice(0, 6).map((c, i) => (
            <motion.div key={c.id} className="absolute" style={{ top: `${6 + ((i * 17) % 24)}%`, right: `${30 + ((i * 29) % 34)}%` }}
              initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 0.55, scale: 1, y: [0, -10, 0] }}
              transition={{ opacity: { delay: 0.2 + i * 0.08 }, scale: { delay: 0.2 + i * 0.08, type: 'spring' }, y: { repeat: Infinity, duration: 4 + (i % 3), ease: 'easeInOut', delay: i * 0.3 } }}>
              <CategoryBubble c={c} size={40 + ((i * 13) % 24)} className="ring-2 ring-white/20" />
            </motion.div>
          ))}
        </div>
        <div className="relative z-10 flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-300 via-[#ff4d1c] to-[#e01a00] shadow-lg shadow-orange-600/40"><Shapes className="h-6 w-6" /></span>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
                <p className="mt-1 max-w-xl text-sm text-white/60">The menu groups every store files its dishes under. Customers tap them on the home screen, and cards can be limited to some of them.</p>
              </div>
            </div>
            <motion.button type="button" whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0b0c10] shadow-lg"><Plus className="h-4 w-4" />New category</motion.button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
            <HeroStat icon={Shapes} label="In the app" value={list.data ? active.length : undefined} hint={list.data ? `${categories.length - active.length} hidden` : undefined} tone="bg-gradient-to-br from-[#e01a00] to-[#ff6a00]" />
            <HeroStat icon={UtensilsCrossed} label="Menu items filed" value={t?.items != null ? Number(t.items) - Number(t.uncategorised ?? 0) : undefined} hint={t?.uncategorised ? `${t.uncategorised} without a category` : 'every item has one'} tone="bg-gradient-to-br from-amber-400 to-orange-600" />
            <HeroStat icon={Store} label="Stores using them" value={t?.storesUsing != null ? Number(t.storesUsing) : undefined} hint={t?.stores != null ? `of ${t.stores} stores` : undefined} tone="bg-gradient-to-br from-emerald-400 to-teal-600" />
            <HeroStat icon={CreditCard} label="Cards limited to some" value={t?.limitedCards != null ? Number(t.limitedCards) : undefined} hint={t?.cards != null ? `of ${t.cards} cards` : undefined} tone="bg-gradient-to-br from-sky-400 to-indigo-600" />
            <HeroStat icon={TrendingUp} label={`Items redeemed · ${days} days`} value={t?.redeemedQty != null ? Number(t.redeemedQty) : undefined}
              hint={!t?.redeemedQty && !t?.previousQty ? 'nothing redeemed yet' : redeemedDelta == null ? 'new this period' : `${redeemedDelta >= 0 ? '+' : ''}${redeemedDelta}% vs before`} tone="bg-gradient-to-br from-fuchsia-500 to-pink-600" />
          </div>
        </div>
      </motion.section>

      <div className="grid gap-5 xl:grid-cols-[1fr_330px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="sticky top-0 z-20 -mx-1 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card/85 p-2 shadow-sm backdrop-blur-md">
            {reordering ? (
              <>
                <p className="flex items-center gap-2 px-2 text-sm font-semibold text-foreground"><ArrowDownUp className="h-4 w-4 text-primary" />Drag to set the order customers see</p>
                <div className="ml-auto flex gap-2">
                  <button type="button" onClick={() => { setReordering(false); setDraft(null) }} className="rounded-xl px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted">Cancel</button>
                  <button type="button" disabled={!dirty || reorder.isPending}
                    onClick={() => reorder.mutate(order.map((c) => c.id), { onSuccess: () => { setReordering(false); setDraft(null) } })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"><Check className="h-4 w-4" />{reorder.isPending ? 'Saving…' : 'Save order'}</button>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-wrap gap-1">
                  {FILTERS.map((f) => (
                    <button key={f.id} type="button" onClick={() => setFilter(f.id)}
                      className={cn('relative rounded-xl px-3 py-1.5 text-xs font-medium transition-colors', filter === f.id ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                      {filter === f.id && <motion.span layoutId="cat-filter" className="absolute inset-0 rounded-xl bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                      <span className="relative">{f.label} <span className="opacity-70">{f.n}</span></span>
                    </button>
                  ))}
                </div>
                <div className="relative ml-auto min-w-[160px] flex-1 sm:max-w-[220px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search categories"
                    className="w-full rounded-xl border border-border bg-background py-1.5 pl-9 pr-8 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15" />
                  {q && <button type="button" onClick={() => setQ('')} aria-label="Clear" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"><X className="h-4 w-4" /></button>}
                </div>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort"
                  className="rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-medium">
                  <option value="app">App order</option><option value="popular">Most redeemed</option><option value="items">Most items</option><option value="az">A – Z</option>
                </select>
                <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Period"
                  className="rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-medium">
                  <option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option><option value={365}>1 year</option>
                </select>
                <button type="button" onClick={() => { setReordering(true); setDraft(categories) }} disabled={categories.length < 2}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50"><ArrowDownUp className="h-3.5 w-3.5" />Reorder</button>
              </>
            )}
          </div>

          {list.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-96 animate-pulse rounded-3xl bg-muted" />)}</div>
          ) : categories.length === 0 ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border py-20 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><LayoutGrid className="h-7 w-7" /></span>
              <p className="text-sm font-semibold text-foreground">No categories yet</p>
              <p className="max-w-sm text-xs text-muted-foreground">Add groups like Biryani, Tiffins or Juices. Stores file their menu items under them.</p>
              <button type="button" onClick={openCreate} className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"><Plus className="h-4 w-4" />Create the first one</button>
            </motion.div>
          ) : reordering ? (
            <Reorder.Group axis="y" values={order} onReorder={setDraft} className="flex flex-col gap-2">
              {order.map((c, i) => (
                <Reorder.Item key={c.id} value={c} whileDrag={{ scale: 1.03, boxShadow: '0 20px 40px rgba(0,0,0,0.15)' }}
                  onHoverStart={() => setHovered(c.id)} onHoverEnd={() => setHovered(undefined)}>
                  <ReorderRow c={c} index={i} />
                </Reorder.Item>
              ))}
            </Reorder.Group>
          ) : shown.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">No categories match.</p>
          ) : (
            <motion.div key={`${filter}-${sort}`} variants={staggerContainer} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              <AnimatePresence>
                {shown.map((c) => (
                  <div key={c.id} onMouseEnter={() => setHovered(c.id)} onMouseLeave={() => setHovered(undefined)}>
                    <CategoryCard c={c} s={statsOf(c.id)} rank={rankOf.get(c.id) ?? 0}
                      toggling={toggling && togglingVars?.id === c.id}
                      onEdit={() => openEdit(c)} onDelete={() => setDeleteTarget(c)}
                      onToggle={() => toggleStatus({ id: c.id, status: c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' })} />
                  </div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>

        <aside className="flex flex-col gap-4 xl:sticky xl:top-4 xl:self-start">
          <div className="rounded-3xl border border-border bg-card p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground"><Smartphone className="h-4 w-4 text-primary" />What customers see</p>
            <p className="mb-4 text-xs text-muted-foreground">{reordering ? 'Updates as you drag.' : 'The home screen row, in this order. Hidden ones don’t show.'}</p>
            <AppCategoryRow categories={order} highlight={hovered} />
          </div>

          {needAttention.length > 0 && (
            <div className="rounded-3xl border border-amber-300/60 bg-amber-50/60 p-4 dark:border-amber-400/20 dark:bg-amber-400/5">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground"><AlertTriangle className="h-4 w-4 text-amber-500" />Needs a look</p>
              <ul className="mt-2 space-y-2">
                {needAttention.slice(0, 5).map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => openEdit(c)} className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left hover:bg-amber-100/60 dark:hover:bg-amber-400/10">
                      <CategoryBubble c={c} size={32} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">{c.name}</span>
                        <span className="block text-[11px] text-amber-800 dark:text-amber-300">{categoryFlags(c, statsOf(c.id)).find((f) => f.tone !== 'sky')?.text}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <DonutCard title="Menu items by category" subtitle="Where stores file their dishes" icon={<UtensilsCrossed className="h-4 w-4" />} loading={insights.isLoading}
            rows={categories.map((c, i) => ({ name: c.name, value: statsOf(c.id).items, color: SERIES[i % SERIES.length] }))} />
        </aside>
      </div>

      <CategoryForm key={editing ? `edit-${editing.id}` : `create-${createNonce}`} open={formOpen} onClose={() => setFormOpen(false)} editing={editing} all={categories} />

      <DeleteConfirmation open={deleteTarget !== null} itemName={deleteTarget?.name} isLoading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteCategory(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })} />
    </div>
  )
}

export default CategoriesPage
