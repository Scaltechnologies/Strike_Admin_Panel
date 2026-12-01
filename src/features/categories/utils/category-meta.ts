import type { CategoryResponse } from '../types/category.types'
import type { CategoryStats } from '../api/category-insights.api'

/** Same tint/ink pairs and hashing the customer app's home CategoriesRow uses, so previews match. */
export const APP_BG = ['#FEF2EF', '#FFF4E6', '#FDF1E7', '#FBEFE9', '#FFF7ED', '#FEF3F2']
export const APP_FG = ['#D63527', '#E08A2E', '#C9622B', '#B5502A', '#DB6B3C', '#C4432F']
const hashIndex = (name: string, mod: number) => name.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % mod
export const appTint = (name: string) => ({ bg: APP_BG[hashIndex(name, APP_BG.length)], fg: APP_FG[hashIndex(name, APP_FG.length)] })

/** Card header gradients when a category has no picture (picked by id so they stay put). */
export const HEADER_GRADIENTS = [
  'from-orange-400 via-rose-500 to-fuchsia-600',
  'from-amber-300 via-orange-500 to-red-600',
  'from-emerald-400 via-teal-500 to-cyan-600',
  'from-sky-400 via-indigo-500 to-violet-600',
  'from-pink-400 via-rose-500 to-red-500',
  'from-lime-400 via-emerald-500 to-teal-600',
]
export const headerGradient = (id: number) => HEADER_GRADIENTS[Math.abs(id) % HEADER_GRADIENTS.length]

export const EMPTY_STATS: Omit<CategoryStats, 'id'> = {
  items: 0, availableItems: 0, stores: 0, cards: 0, activeCards: 0, minPrice: null, maxPrice: null, avgPrice: null,
  redeemedQty: 0, redeemedValue: 0, redemptions: 0, previousQty: 0, lastRedeemedAt: null, spark: [], topStores: [],
}

export interface CategoryFlag { id: string; tone: 'red' | 'amber' | 'sky'; text: string }

/** Things worth fixing for one category, most important first. */
export function categoryFlags(c: CategoryResponse, s: Omit<CategoryStats, 'id'>): CategoryFlag[] {
  const flags: CategoryFlag[] = []
  const on = c.status === 'ACTIVE'
  if (!on && s.items > 0) flags.push({ id: 'hidden', tone: 'red', text: `Switched off — ${s.items} item${s.items === 1 ? '' : 's'} hidden from the app row` })
  if (on && s.items === 0) flags.push({ id: 'empty', tone: 'amber', text: 'No store uses it yet — tapping it in the app shows nothing' })
  if (on && s.items > 0 && s.availableItems === 0) flags.push({ id: 'stock', tone: 'amber', text: 'Every item in it is out of stock' })
  if (!c.imageUrl) flags.push({ id: 'image', tone: 'sky', text: 'No picture — the app shows a plain icon' })
  return flags
}

/** Why the delete button is off (vendor-service refuses these), or null when it can be deleted. */
export function deleteBlocker(s: Omit<CategoryStats, 'id'>): string | null {
  if (s.items > 0) return `Used by ${s.items} menu item${s.items === 1 ? '' : 's'} — switch it off instead`
  if (s.activeCards > 0) return `On ${s.activeCards} active card${s.activeCards === 1 ? '' : 's'} — remove it from them first`
  return null
}

/** Why switching off is refused (an active card is limited to it), or null. */
export function deactivateBlocker(s: Omit<CategoryStats, 'id'>): string | null {
  return s.activeCards > 0 ? `On ${s.activeCards} active card${s.activeCards === 1 ? '' : 's'} — remove it from them first` : null
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(es|s)$/, '')

/** An existing category whose name is basically the same (the app's search treats them alike). */
export function similarName(name: string, all: CategoryResponse[], selfId?: number): CategoryResponse | undefined {
  const n = norm(name)
  if (n.length < 3) return undefined
  return all.find((c) => c.id !== selfId && (norm(c.name) === n || (n.length > 4 && (norm(c.name).includes(n) || n.includes(norm(c.name))))))
}

export const inr = (v: number | null | undefined) =>
  v == null ? '—' : `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

export const change = (now: number, before: number): number | null =>
  before > 0 ? Math.round(((now - before) / before) * 100) : now > 0 ? null : 0
