import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import {
  AlertTriangle, ArrowUpRight, CreditCard, Eye, GripVertical, ImageOff, Info, Pencil, Search, Store, Trash2, TrendingUp, UtensilsCrossed,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { resolveImageUrl } from '@/utils/helpers/media-url'
import { Sparkline } from '@/features/dashboard/components/dashboard-ui'
import { riseIn } from '@/features/dashboard/utils/dashboard-format'
import { Delta } from '@/features/analytics/components/AnalyticsCharts'
import type { CategoryResponse } from '../types/category.types'
import type { CategoryStats } from '../api/category-insights.api'
import { appTint, categoryFlags, change, deactivateBlocker, deleteBlocker, headerGradient, inr } from '../utils/category-meta'

type Stats = Omit<CategoryStats, 'id'>

/** A category's picture, or the same tinted fork-and-knife the customer app falls back to. */
export function CategoryBubble({ c, size = 56, className }: { c: Pick<CategoryResponse, 'name' | 'imageUrl'>; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false)
  const url = resolveImageUrl(c.imageUrl)
  const tint = appTint(c.name || '?')
  return (
    <span className={cn('flex shrink-0 items-center justify-center overflow-hidden rounded-full shadow-sm ring-1 ring-black/5', className)}
      style={{ width: size, height: size, background: tint.bg }}>
      {url && !failed
        ? <img src={url} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
        : <UtensilsCrossed style={{ color: tint.fg, width: size * 0.42, height: size * 0.42 }} />}
    </span>
  )
}

/** The customer app's home "categories" row: active ones only, in display order. */
export function AppCategoryRow({ categories, highlight }: { categories: CategoryResponse[]; highlight?: number }) {
  const shown = categories.filter((c) => c.status === 'ACTIVE')
  return (
    <div className="mx-auto w-full max-w-[300px] rounded-[2.4rem] border-[10px] border-zinc-900 bg-white p-0 shadow-2xl dark:border-zinc-700">
      <div className="mx-auto mt-1.5 h-5 w-24 rounded-full bg-zinc-900 dark:bg-zinc-700" />
      <div className="px-4 pb-5 pt-3 text-zinc-900">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] text-zinc-500">Good evening 👋</p>
            <p className="text-sm font-bold">What are you craving?</p>
          </div>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FEF2EF] text-[#D63527]"><Search className="h-3.5 w-3.5" /></span>
        </div>
        <div className="mt-3 h-16 rounded-2xl bg-gradient-to-r from-[#e01a00] to-[#ff6a00] opacity-90" />
        <p className="mt-4 text-xs font-bold">Categories</p>
        <div className="-mx-1 mt-2 flex gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {shown.length === 0 && <p className="py-4 text-[11px] text-zinc-400">No categories switched on — this row is hidden.</p>}
          {shown.map((c, i) => (
            <motion.div key={c.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, type: 'spring', stiffness: 300, damping: 24 }}
              className="flex w-14 shrink-0 flex-col items-center gap-1">
              <span className={cn('rounded-full p-0.5 transition-all', highlight === c.id ? 'ring-2 ring-[#e01a00] ring-offset-1' : '')}>
                <CategoryBubble c={c} size={48} />
              </span>
              <span className="line-clamp-1 w-full text-center text-[10px] font-medium text-zinc-700">{c.name}</span>
            </motion.div>
          ))}
        </div>
        <div className="mt-4 space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-2.5 rounded-xl bg-zinc-50 p-2">
              <div className="h-10 w-10 rounded-lg bg-zinc-200" />
              <div className="flex-1 space-y-1.5 pt-1"><div className="h-2 w-3/4 rounded bg-zinc-200" /><div className="h-2 w-1/2 rounded bg-zinc-200" /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const TONE = {
  red: 'bg-rose-100 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-400/10 dark:text-amber-300',
  sky: 'bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300',
}

function Switch({ on, disabled, onClick, title }: { on: boolean; disabled?: boolean; onClick: () => void; title?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={onClick} title={title}
      className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60', on ? 'bg-emerald-500' : 'bg-white/30 ring-1 ring-white/40')}>
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow', on ? 'right-0.5' : 'left-0.5')} />
    </button>
  )
}

export function CategoryCard({ c, s, rank, onEdit, onToggle, onDelete, toggling }: {
  c: CategoryResponse; s: Stats; rank: number
  onEdit: () => void; onToggle: () => void; onDelete: () => void; toggling: boolean
}) {
  const url = resolveImageUrl(c.imageUrl)
  const [imgFailed, setImgFailed] = useState(false)
  const on = c.status === 'ACTIVE'
  const flags = categoryFlags(c, s)
  const delBlock = deleteBlocker(s)
  const offBlock = on ? deactivateBlocker(s) : null
  const stockPct = s.items ? Math.round((s.availableItems / s.items) * 100) : 0
  const delta = change(s.redeemedQty, s.previousQty)

  return (
    <motion.article variants={riseIn} layout whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      className={cn('group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-shadow hover:shadow-2xl hover:shadow-black/[0.08]', !on && 'opacity-80')}>
      <div className="relative h-40 overflow-hidden">
        {url && !imgFailed
          ? <img src={url} alt="" onError={() => setImgFailed(true)} className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
          : <div className={cn('flex h-full w-full items-center justify-center bg-gradient-to-br', headerGradient(c.id))}>
              <motion.span animate={{ rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, repeatDelay: 3, duration: 1.2 }}>
                {url ? <ImageOff className="h-10 w-10 text-white/70" /> : <UtensilsCrossed className="h-12 w-12 text-white/80" />}
              </motion.span>
            </div>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className="rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur" title="Position in the app’s category row">#{rank}</span>
          {!on && <span className="rounded-full bg-zinc-900/70 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur">Hidden</span>}
        </div>
        <div className="absolute right-3 top-3">
          <Switch on={on} disabled={toggling || !!offBlock} onClick={onToggle} title={offBlock ?? (on ? 'Switch off — hide it from the app' : 'Switch on — show it in the app')} />
        </div>
        <div className="absolute inset-x-4 bottom-3">
          <h3 className="truncate text-lg font-bold text-white drop-shadow">{c.name}</h3>
          <p className="line-clamp-1 text-xs text-white/75">{c.description || 'No description'}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { icon: UtensilsCrossed, v: s.items, l: 'items' },
            { icon: Store, v: s.stores, l: s.stores === 1 ? 'store' : 'stores' },
            { icon: CreditCard, v: s.cards, l: s.cards === 1 ? 'card' : 'cards' },
          ].map((x) => (
            <div key={x.l} className="rounded-xl bg-muted/50 px-1 py-2">
              <x.icon className="mx-auto mb-0.5 h-3.5 w-3.5 text-muted-foreground" />
              <p className="text-base font-bold tabular-nums leading-tight text-foreground">{x.v}</p>
              <p className="text-[10px] text-muted-foreground">{x.l}</p>
            </div>
          ))}
        </div>

        {s.items > 0 && (
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">In stock</span>
              <span className={cn('font-semibold tabular-nums', stockPct < 50 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground')}>{s.availableItems}/{s.items}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <motion.div initial={{ width: 0 }} animate={{ width: `${stockPct}%` }} transition={{ duration: 0.8, ease: 'easeOut' }}
                className={cn('h-full rounded-full', stockPct < 50 ? 'bg-amber-500' : 'bg-emerald-500')} />
            </div>
          </div>
        )}

        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground"><TrendingUp className="h-3 w-3" />Redeemed</p>
            <p className="flex items-center gap-1.5 text-sm font-bold tabular-nums text-foreground">{s.redeemedQty.toLocaleString('en-IN')}
              {(s.redeemedQty > 0 || s.previousQty > 0) && <Delta value={delta} />}</p>
            {s.minPrice != null && <p className="text-[11px] text-muted-foreground">{s.minPrice === s.maxPrice ? inr(s.minPrice) : `${inr(s.minPrice)} – ${inr(s.maxPrice)}`}</p>}
          </div>
          <div className="h-10 w-28">
            {s.spark.some((v) => v > 0)
              ? <Sparkline values={s.spark} color="#ff6a00" className="h-10 w-28" />
              : <p className="pt-3 text-right text-[10px] text-muted-foreground">No redemptions yet</p>}
          </div>
        </div>

        {s.topStores.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {s.topStores.map((st) => (
              <span key={st.id} className="max-w-[9rem] truncate rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground" title={`${st.name}: ${st.items} items`}>{st.name}</span>
            ))}
            {s.stores > s.topStores.length && <span className="text-[10px] text-muted-foreground">+{s.stores - s.topStores.length}</span>}
          </div>
        )}

        {flags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {flags.map((f) => <span key={f.id} className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold', TONE[f.tone])}><AlertTriangle className="h-3 w-3" />{f.text}</span>)}
          </div>
        )}

        <div className="mt-auto flex items-center gap-1.5 border-t border-border pt-3">
          <Link to="/categories/$categoryId" params={{ categoryId: String(c.id) }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/15">
            <Eye className="h-3.5 w-3.5" />Open <ArrowUpRight className="h-3 w-3" />
          </Link>
          <button type="button" onClick={onEdit} title="Edit" className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil className="h-4 w-4" /></button>
          <button type="button" onClick={onDelete} disabled={!!delBlock} title={delBlock ?? 'Delete'}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-red-500/10 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted-foreground"><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>
    </motion.article>
  )
}

/** One row in reorder mode: drag handle, picture, name, position. */
export function ReorderRow({ c, index }: { c: CategoryResponse; index: number }) {
  return (
    <div className="flex cursor-grab items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm active:cursor-grabbing">
      <GripVertical className="h-5 w-5 shrink-0 text-muted-foreground" />
      <span className="w-7 text-center text-sm font-bold tabular-nums text-muted-foreground">{index + 1}</span>
      <CategoryBubble c={c} size={40} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-foreground">{c.name}</span>
        <span className="block text-[11px] text-muted-foreground">{c.status === 'ACTIVE' ? 'Shown in the app' : 'Hidden — keeps its place for when it’s switched on'}</span>
      </span>
      {c.status !== 'ACTIVE' && <Info className="h-4 w-4 text-muted-foreground" />}
    </div>
  )
}
