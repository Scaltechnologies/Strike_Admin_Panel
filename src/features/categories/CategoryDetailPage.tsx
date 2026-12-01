import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  AlertTriangle, ArrowLeft, CreditCard, IndianRupee, Leaf, Package, Pencil, Store, TrendingUp, UtensilsCrossed,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { resolveImageUrl } from '@/utils/helpers/media-url'
import { ErrorState } from '@/components/common/ErrorState'
import { Panel } from '@/features/dashboard/components/dashboard-ui'
import { staggerContainer } from '@/features/dashboard/utils/dashboard-format'
import { KpiTile } from '@/features/analytics/components/AnalyticsCharts'
import { SERIES } from '@/features/analytics/api/analytics-insights.api'
import { useCategoryList, useUpdateCategoryStatus } from './hooks/useCategories'
import { useCategoryDetail, useCategoryInsights } from './api/category-insights.api'
import { CategoryForm } from './components/CategoryForm'
import { AppCategoryRow, CategoryBubble } from './components/CategoryViews'
import { EMPTY_STATS, categoryFlags, deactivateBlocker, headerGradient, inr } from './utils/category-meta'

const axis = { fontSize: 11, fill: 'var(--color-muted-foreground)' }
const dayLabel = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export function CategoryDetailPage({ categoryId }: { categoryId: number }) {
  const [days, setDays] = useState(30)
  const [editOpen, setEditOpen] = useState(false)
  const list = useCategoryList()
  const insights = useCategoryInsights(days)
  const detail = useCategoryDetail(categoryId, days)
  const toggle = useUpdateCategoryStatus()

  const all = [...(list.data ?? [])].sort((a, b) => (a.displayOrder ?? 1e9) - (b.displayOrder ?? 1e9) || a.id - b.id)
  const c = all.find((x) => x.id === categoryId)
  const s = insights.data?.categories.find((x) => x.id === categoryId) ?? EMPTY_STATS
  const d = detail.data

  if (list.isError || detail.isError) return <div className="p-6"><ErrorState onRetry={() => { void list.refetch(); void detail.refetch() }} /></div>
  if (list.data && !c) return <div className="p-6"><ErrorState title="Category not found" description="It may have been deleted." /></div>

  const on = c?.status === 'ACTIVE'
  const rank = c ? all.findIndex((x) => x.id === c.id) + 1 : 0
  const url = resolveImageUrl(c?.imageUrl)
  const flags = c ? categoryFlags(c, s) : []
  const offBlock = on ? deactivateBlocker(s) : null
  const veg = d?.items.filter((i) => i.itemType === 'VEG').length ?? 0
  const maxStoreItems = Math.max(1, ...(d?.stores ?? []).map((x) => x.items))

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <Link to="/categories" className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />All categories</Link>

      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl text-white shadow-xl">
        <div className="absolute inset-0">
          {url ? <motion.img initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 1.2, ease: 'easeOut' }} src={url} alt="" className="h-full w-full object-cover" />
            : <div className={cn('h-full w-full bg-gradient-to-br', headerGradient(categoryId))} />}
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/20" />
        </div>
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-5 p-6 sm:p-8">
          <div className="flex items-center gap-5">
            {c && <motion.div initial={{ scale: 0.5, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}>
              <CategoryBubble c={c} size={84} className="ring-4 ring-white/25" />
            </motion.div>}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold backdrop-blur">#{rank} in the app</span>
                <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', on ? 'bg-emerald-400/20 text-emerald-100' : 'bg-zinc-500/40 text-white')}>{on ? 'Shown to customers' : 'Hidden'}</span>
              </div>
              <h1 className="mt-2 text-3xl font-bold tracking-tight">{c?.name ?? '…'}</h1>
              <p className="mt-1 max-w-xl text-sm text-white/70">{c?.description || 'No description yet.'}</p>
            </div>
          </div>
          {c && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setEditOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#0b0c10] shadow-lg transition-transform hover:-translate-y-0.5"><Pencil className="h-4 w-4" />Edit</button>
              <button type="button" disabled={toggle.isPending || !!offBlock} title={offBlock ?? undefined}
                onClick={() => toggle.mutate({ id: c.id, status: on ? 'INACTIVE' : 'ACTIVE' })}
                className={cn('rounded-xl px-4 py-2 text-sm font-semibold backdrop-blur disabled:opacity-60', on ? 'border border-white/25 bg-white/10 hover:bg-white/20' : 'bg-emerald-500 hover:bg-emerald-600')}>
                {on ? 'Hide from app' : 'Show in app'}
              </button>
            </div>
          )}
        </div>
        {(flags.length > 0 || offBlock) && (
          <div className="relative z-10 flex flex-wrap gap-2 px-6 pb-5 sm:px-8">
            {flags.map((f) => <span key={f.id} className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-xs text-white/90 backdrop-blur"><AlertTriangle className="h-3.5 w-3.5 text-amber-300" />{f.text}</span>)}
            {offBlock && <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-xs text-white/90 backdrop-blur">Can’t hide: {offBlock.toLowerCase()}</span>}
          </div>
        )}
      </motion.section>

      <div className="flex justify-end">
        <div className="flex rounded-xl border border-border bg-card p-1 text-xs font-medium">
          {[7, 30, 90, 365].map((n) => (
            <button key={n} type="button" onClick={() => setDays(n)} className={cn('relative rounded-lg px-3 py-1.5', days === n ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
              {days === n && <motion.span layoutId="cat-days" className="absolute inset-0 rounded-lg bg-primary" />}
              <span className="relative">{n === 365 ? '1 year' : `${n} days`}</span>
            </button>
          ))}
        </div>
      </div>

      <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile label="Menu items" icon={UtensilsCrossed} tone="from-[#e01a00] to-[#ff6a00]" now={s.items} loading={insights.isLoading} hint={`${s.availableItems} in stock · ${veg} veg`} />
        <KpiTile label="Stores using it" icon={Store} tone="from-emerald-400 to-teal-600" now={s.stores} loading={insights.isLoading} hint={s.avgPrice != null ? `average price ${inr(s.avgPrice)}` : undefined} />
        <KpiTile label="Items redeemed" icon={TrendingUp} tone="from-fuchsia-500 to-pink-600" now={s.redeemedQty} before={s.previousQty} spark={s.spark} loading={insights.isLoading} hint={`${s.redemptions} redemptions`} />
        <KpiTile label="Value redeemed (₹)" icon={IndianRupee} tone="from-amber-400 to-orange-600" now={Math.round(Number(s.redeemedValue))} loading={insights.isLoading} hint={s.cards ? `on ${s.cards} card${s.cards === 1 ? '' : 's'}` : 'no cards limited to it'} />
      </motion.div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Redeemed per day" subtitle={`Items from this category, last ${days} days`} icon={<TrendingUp className="h-4 w-4" />} className="xl:col-span-2">
          {detail.isLoading ? <div className="h-64 animate-pulse rounded-xl bg-muted" /> : (d?.series ?? []).every((x) => !x.qty) ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground"><TrendingUp className="h-8 w-8 opacity-30" />Nothing redeemed from this category in this period.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={d?.series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs><linearGradient id="catBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff6a00" /><stop offset="100%" stopColor="#e01a00" /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                  <XAxis dataKey="day" tickFormatter={dayLabel} tick={axis} tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: 'var(--color-muted)', opacity: 0.5 }} contentStyle={{ background: 'var(--color-popover)', border: '1px solid var(--color-border)', borderRadius: 12, fontSize: 12 }}
                    labelFormatter={(v) => dayLabel(String(v))} formatter={(v, n) => [n === 'qty' ? v : inr(Number(v)), n === 'qty' ? 'Items' : 'Value']} />
                  <Bar dataKey="qty" fill="url(#catBar)" radius={[6, 6, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
        <Panel title="In the app" subtitle="Highlighted in the home row" icon={<Package className="h-4 w-4" />}>
          <AppCategoryRow categories={all} highlight={categoryId} />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Best-selling items" subtitle={`${d?.items.length ?? 0} item${d?.items.length === 1 ? '' : 's'}, most redeemed first`} icon={<UtensilsCrossed className="h-4 w-4" />}>
          {detail.isLoading ? <div className="h-48 animate-pulse rounded-xl bg-muted" /> : !d?.items.length ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No store has filed an item here yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {d.items.slice(0, 12).map((it, i) => (
                <motion.li key={it.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="flex items-center gap-3 py-2.5">
                  <span className="w-5 text-center text-xs font-bold text-muted-foreground">{i + 1}</span>
                  {it.imageUrl ? <img src={resolveImageUrl(it.imageUrl) ?? ''} alt="" className="h-10 w-10 rounded-lg object-cover" />
                    : <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground"><UtensilsCrossed className="h-4 w-4" /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 truncate text-sm font-medium text-foreground">
                      <span className={cn('h-2.5 w-2.5 shrink-0 rounded-sm border', it.itemType === 'VEG' ? 'border-emerald-600 bg-emerald-500' : it.itemType === 'NON_VEG' ? 'border-red-600 bg-red-500' : 'border-border bg-muted')} title={it.itemType ?? ''} />
                      {it.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{it.storeName ?? 'Store'} · {inr(it.price)}{it.availabilityStatus && it.availabilityStatus !== 'AVAILABLE' && <span className="ml-1 font-semibold text-amber-600">· out of stock</span>}</span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-bold tabular-nums text-foreground">{it.redeemedQty}</span>
                    <span className="block text-[10px] text-muted-foreground">redeemed</span>
                  </span>
                </motion.li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="flex flex-col gap-4">
          <Panel title="Stores using it" subtitle={`${d?.stores.length ?? 0} store${d?.stores.length === 1 ? '' : 's'}`} icon={<Store className="h-4 w-4" />}>
            {!d?.stores.length ? <p className="py-6 text-center text-sm text-muted-foreground">No stores yet.</p> : (
              <ul className="space-y-3">
                {d.stores.slice(0, 8).map((st, i) => (
                  <li key={st.id}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate text-foreground">{st.name ?? `Store #${st.id}`}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{st.items} item{st.items === 1 ? '' : 's'} · {st.minPrice === st.maxPrice ? inr(st.minPrice) : `${inr(st.minPrice)}–${inr(st.maxPrice)}`}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <motion.div className="h-full rounded-full" style={{ background: SERIES[i % SERIES.length] }} initial={{ width: 0 }} animate={{ width: `${(st.items / maxStoreItems) * 100}%` }} transition={{ duration: 0.7, delay: i * 0.05 }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Cards limited to it" subtitle="Cards that can only be used on some categories" icon={<CreditCard className="h-4 w-4" />}>
            {!d?.cards.length ? <p className="py-6 text-center text-sm text-muted-foreground">No card is limited to this category.</p> : (
              <ul className="space-y-2">
                {d.cards.map((cd) => (
                  <li key={cd.id}>
                    <Link to="/cards/$cardId" params={{ cardId: String(cd.id) }} className="flex items-center gap-3 rounded-xl border border-border p-2.5 hover:bg-muted/40">
                      <span className="flex h-9 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-[#e01a00] to-[#ff6a00] text-white"><CreditCard className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">{cd.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{cd.storeName ?? 'Store'}{cd.cardPrice != null && ` · ${inr(cd.cardPrice)}`}</span>
                      </span>
                      <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold', cd.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300' : 'bg-muted text-muted-foreground')}>{cd.isActive ? 'On sale' : 'Paused'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {s.minPrice != null && (
            <Panel title="Prices" subtitle="Across every store" icon={<Leaf className="h-4 w-4" />}>
              <div className="relative mt-2 h-2 rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500">
                {s.avgPrice != null && s.maxPrice !== s.minPrice && (
                  <motion.span initial={{ left: 0 }} animate={{ left: `${((Number(s.avgPrice) - Number(s.minPrice)) / (Number(s.maxPrice) - Number(s.minPrice))) * 100}%` }} transition={{ duration: 0.8 }}
                    className="absolute -top-1 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-foreground shadow" title="Average" />
                )}
              </div>
              <div className="mt-2 flex justify-between text-xs">
                <span><b className="text-foreground">{inr(s.minPrice)}</b> <span className="text-muted-foreground">cheapest</span></span>
                <span><b className="text-foreground">{inr(s.avgPrice)}</b> <span className="text-muted-foreground">average</span></span>
                <span><b className="text-foreground">{inr(s.maxPrice)}</b> <span className="text-muted-foreground">priciest</span></span>
              </div>
            </Panel>
          )}
        </div>
      </div>

      {c && <CategoryForm key={`edit-${c.id}-${c.name}-${c.imageUrl}`} open={editOpen} onClose={() => setEditOpen(false)} editing={c} all={all} />}
    </div>
  )
}

export default CategoryDetailPage
