import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Activity, AlertTriangle, Check, ChevronRight, Crown, Fingerprint, KeyRound, LogOut, MoreHorizontal, Pencil, PieChart as PieIcon,
  Plus, Power, Search, ShieldAlert, ShieldCheck, Trophy, UserX, Users, X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { SECTIONS } from '@/constants/sections'
import { Panel, Sparkline } from '@/features/dashboard/components/dashboard-ui'
import { staggerContainer, riseIn } from '@/features/dashboard/utils/dashboard-format'
import { DonutCard } from '@/features/analytics/components/AnalyticsCharts'
import { SERIES } from '@/features/analytics/api/analytics-insights.api'
import { describeDevice, humanize, initials } from '@/features/audit-logs/utils/audit-display'
import { areaMeta } from '@/features/profile/utils/profile-meta'
import { formatDateTime, formatRelative } from '@/utils/helpers/date'
import type { TeamAdmin, TeamOverview } from '../api/admin-team.api'
import { PRESENCE, SEVERITY_TONE, adminFlags, lastSeen, presenceOf, sectionsOf } from '../utils/admin-meta'

export interface TeamActions {
  edit: (a: TeamAdmin) => void
  resetPassword: (a: TeamAdmin) => void
  toggle: (a: TeamAdmin) => void
  signOut: (a: TeamAdmin) => void
}

const axis = { fontSize: 11, fill: 'var(--color-muted-foreground)' }
const dayLabel = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const roleLabel = (r: string) => (r === 'SUPER_ADMIN' ? 'Super Admin' : r === 'SUB_ADMIN' ? 'Admin' : humanize(r))

export function AdminAvatar({ a, size = 'md' }: { a: Pick<TeamAdmin, 'name' | 'role' | 'active'>; size?: 'md' | 'lg' }) {
  return (
    <span className={cn('flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br font-bold text-white shadow-md',
      size === 'lg' ? 'h-14 w-14 text-lg' : 'h-11 w-11 text-sm',
      !a.active ? 'from-zinc-400 to-zinc-600' : a.role === 'SUPER_ADMIN' ? 'from-amber-300 via-orange-500 to-[#e01a00]' : 'from-sky-400 to-indigo-600')}>
      {initials(a.name)}
    </span>
  )
}

function CardMenu({ a, self, actions }: { a: TeamAdmin; self: boolean; actions: TeamActions }) {
  const [open, setOpen] = useState(false)
  const items = [
    { label: 'Edit details & access', icon: Pencil, run: () => actions.edit(a) },
    ...(self ? [] : [
      { label: 'Set a new password', icon: KeyRound, run: () => actions.resetPassword(a) },
      ...(a.active ? [{ label: 'Sign out everywhere', icon: LogOut, run: () => actions.signOut(a) }] : []),
      { label: a.active ? 'Switch off login' : 'Switch login back on', icon: Power, run: () => actions.toggle(a), danger: a.active },
    ]),
  ]
  return (
    <div className="relative" onClick={(e) => e.preventDefault()}>
      <button type="button" aria-label={`Actions for ${a.name}`} aria-expanded={open} onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><MoreHorizontal className="h-4 w-4" /></button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} aria-hidden />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="absolute right-0 top-9 z-40 w-56 rounded-xl border border-border bg-popover p-1.5 shadow-xl" role="menu">
              {items.map((it) => (
                <button key={it.label} type="button" role="menuitem" onClick={() => { setOpen(false); it.run() }}
                  className={cn('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
                    'danger' in it && it.danger ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-400/10' : 'text-foreground hover:bg-muted')}>
                  <it.icon className="h-4 w-4" />{it.label}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function AdminCard({ a, self, now, actions, max }: { a: TeamAdmin; self: boolean; now: number; actions: TeamActions; max: number }) {
  const p = PRESENCE[presenceOf(a, now)]
  const flags = adminFlags(a, now)
  const sections = sectionsOf(a.permissions)
  const isSuper = a.role === 'SUPER_ADMIN'
  const seen = lastSeen(a)
  const top = a.topArea ? areaMeta(a.topArea) : null
  return (
    <motion.div variants={riseIn} whileHover={{ y: -4 }} className={cn('group relative', !a.active && 'opacity-70')}>
      <Link to="/admins/$adminId" params={{ adminId: String(a.id) }}
        className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-xl hover:shadow-black/[0.05]">
        <span className={cn('pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br opacity-15 blur-2xl transition-opacity group-hover:opacity-30',
          isSuper ? 'from-amber-400 to-orange-600' : 'from-sky-400 to-indigo-600')} aria-hidden />
        <div className="flex items-start gap-3">
          <div className="relative">
            <AdminAvatar a={a} />
            <span className={cn('absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-card', p.dot, presenceOf(a, now) === 'now' && 'animate-pulse')} title={p.label} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 truncate font-semibold text-foreground">{a.name}{self && <span className="rounded-full bg-muted px-1.5 py-px text-[10px] font-semibold text-muted-foreground">You</span>}</p>
            <p className="truncate text-xs text-muted-foreground">{a.email}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold',
                isSuper ? 'bg-amber-100 text-amber-800 dark:bg-amber-400/10 dark:text-amber-300' : 'bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300')}>
                {isSuper ? <Crown className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}{roleLabel(a.role)}
              </span>
              <span className={cn('text-[11px] font-medium', p.text)}>{p.label}{seen && a.active && presenceOf(a, now) !== 'now' ? ` · ${formatRelative(seen)}` : ''}</span>
            </div>
          </div>
          <CardMenu a={a} self={self} actions={actions} />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            { v: a.actions, l: 'changes' },
            { v: a.daysActive, l: 'days active' },
            { v: a.signIns, l: 'sign-ins' },
          ].map((s) => (
            <div key={s.l} className="rounded-xl bg-muted/40 py-2">
              <p className="text-base font-bold tabular-nums text-foreground">{s.v}</p>
              <p className="text-[10px] text-muted-foreground">{s.l}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 h-10">
          {a.spark.some((v) => v > 0)
            ? <Sparkline values={a.spark} color={isSuper ? '#f97316' : '#3b82f6'} className="h-10 w-full" />
            : <p className="flex h-full items-center justify-center text-[11px] text-muted-foreground">No changes in this period</p>}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1 text-[11px]">
          {isSuper ? <span className="text-muted-foreground">Opens every section</span>
            : sections.length === 0 ? <span className="text-amber-600 dark:text-amber-400">No sections yet</span>
            : <>
                <span className="mr-0.5 text-muted-foreground">{sections.length}/{SECTIONS.length} sections:</span>
                {sections.slice(0, 3).map((c) => <span key={c} className="rounded-full bg-muted px-1.5 py-px text-muted-foreground">{SECTIONS.find((s) => s.code === c)?.label}</span>)}
                {sections.length > 3 && <span className="text-muted-foreground">+{sections.length - 3}</span>}
              </>}
        </div>

        <div className="mt-auto pt-3">
          {flags.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {flags.slice(0, 2).map((f) => <span key={f.id} className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold', SEVERITY_TONE[f.severity])}><AlertTriangle className="h-3 w-3" />{f.text}</span>)}
              {flags.length > 2 && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">+{flags.length - 2} more</span>}
            </div>
          ) : a.active ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400"><Check className="h-3 w-3" />All good{top ? ` · mostly ${top.label.toLowerCase()}` : ''}</span>
          ) : <span className="inline-flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400"><UserX className="h-3 w-3" />Can’t sign in</span>}
        </div>
        {max > 0 && a.actions > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-0.5 bg-muted"><div className="h-full bg-gradient-to-r from-[#e01a00] to-[#ff6a00]" style={{ width: `${(a.actions / max) * 100}%` }} /></div>
        )}
      </Link>
    </motion.div>
  )
}

type Filter = 'all' | 'super' | 'admin' | 'attention' | 'off'

export function TeamGrid({ data, loading, selfId, now, actions, onAdd }: {
  data?: TeamOverview; loading: boolean; selfId?: string; now: number; actions: TeamActions; onAdd: () => void
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')
  const admins = useMemo(() => data?.admins ?? [], [data])
  const counts: Record<Filter, number> = {
    all: admins.length,
    super: admins.filter((a) => a.role === 'SUPER_ADMIN' && a.active).length,
    admin: admins.filter((a) => a.role !== 'SUPER_ADMIN' && a.active).length,
    attention: admins.filter((a) => adminFlags(a, now).some((f) => f.severity !== 'low')).length,
    off: admins.filter((a) => !a.active).length,
  }
  const shown = admins.filter((a) => {
    if (q && !`${a.name} ${a.email}`.toLowerCase().includes(q.toLowerCase())) return false
    if (filter === 'super') return a.role === 'SUPER_ADMIN' && a.active
    if (filter === 'admin') return a.role !== 'SUPER_ADMIN' && a.active
    if (filter === 'attention') return adminFlags(a, now).some((f) => f.severity !== 'low')
    if (filter === 'off') return !a.active
    return true
  })
  const max = Math.max(0, ...admins.map((a) => a.actions))
  const FILTERS: { id: Filter; label: string }[] = [
    { id: 'all', label: 'Everyone' }, { id: 'super', label: 'Super Admins' }, { id: 'admin', label: 'Admins' },
    { id: 'attention', label: 'Needs a look' }, { id: 'off', label: 'Switched off' },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" onClick={() => setFilter(f.id)}
              className={cn('relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors', filter === f.id ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
              {filter === f.id && <motion.span layoutId="admins-filter" className="absolute inset-0 rounded-lg bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <span className="relative">{f.label} <span className="opacity-70">{counts[f.id]}</span></span>
            </button>
          ))}
        </div>
        <div className="relative ml-auto min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find by name or email"
            className="w-full rounded-xl border border-border bg-card py-2 pl-9 pr-8 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15" />
          {q && <button type="button" onClick={() => setQ('')} aria-label="Clear" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"><X className="h-4 w-4" /></button>}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />)}</div>
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((a) => <AdminCard key={a.id} a={a} self={String(a.id) === selfId} now={now} actions={actions} max={max} />)}
          {filter === 'all' && !q && (
            <motion.button variants={riseIn} type="button" onClick={onAdd} whileHover={{ y: -4 }}
              className="flex min-h-[18rem] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border p-6 text-center text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Plus className="h-6 w-6" /></span>
              <span className="text-sm font-semibold">Add an admin</span>
              <span className="max-w-[14rem] text-xs">Give someone their own login with only the sections they need</span>
            </motion.button>
          )}
          {shown.length === 0 && (filter !== 'all' || q) && <p className="col-span-full py-12 text-center text-sm text-muted-foreground">No admins match.</p>}
        </motion.div>
      )}
    </div>
  )
}

export function TeamActivity({ data, loading, days, onDays }: { data?: TeamOverview; loading: boolean; days: number; onDays: (d: number) => void }) {
  const admins = useMemo(() => [...(data?.admins ?? [])].filter((a) => a.actions > 0).sort((x, y) => y.actions - x.actions), [data])
  const stacked = admins.slice(0, 6)
  const rows = useMemo(() => (data?.series ?? []).map((s, i) => {
    const r: Record<string, number | string> = { day: s.day }
    let rest = Number(s.actions)
    for (const a of stacked) { r[`a${a.id}`] = a.spark[i] ?? 0; rest -= a.spark[i] ?? 0 }
    if (admins.length > stacked.length) r.others = Math.max(0, rest)
    return r
  }), [data, stacked, admins.length])
  const names = new Map(stacked.map((a) => [`a${a.id}`, a.name]))
  const total = admins.reduce((s, a) => s + a.actions, 0)

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Who changed what in the panel. Sign-ins and page views aren’t counted.</p>
        <div className="flex rounded-xl border border-border bg-card p-1 text-xs font-medium">
          {[7, 30, 90].map((d) => (
            <button key={d} type="button" onClick={() => onDays(d)} className={cn('relative rounded-lg px-3 py-1.5', days === d ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
              {days === d && <motion.span layoutId="team-days" className="absolute inset-0 rounded-lg bg-primary" />}
              <span className="relative">{d} days</span>
            </button>
          ))}
        </div>
      </div>

      <Panel title="Team activity by day" subtitle={`${total.toLocaleString('en-IN')} changes in ${days} days, by admin`} icon={<Activity className="h-4 w-4" />}>
        {loading ? <div className="h-72 animate-pulse rounded-xl bg-muted" /> : (
          <>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                  <XAxis dataKey="day" tickFormatter={dayLabel} tick={axis} tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: 'var(--color-muted)', opacity: 0.5 }}
                    contentStyle={{ background: 'var(--color-popover)', border: '1px solid var(--color-border)', borderRadius: 12, fontSize: 12 }}
                    labelFormatter={(d) => dayLabel(String(d))} formatter={(v, k) => [v, names.get(String(k)) ?? 'Others']} />
                  {stacked.map((a, i) => <Bar key={a.id} dataKey={`a${a.id}`} stackId="t" fill={SERIES[i % SERIES.length]} maxBarSize={22} />)}
                  {admins.length > stacked.length && <Bar dataKey="others" stackId="t" fill="var(--color-muted-foreground)" maxBarSize={22} />}
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {stacked.map((a, i) => <span key={a.id} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES[i % SERIES.length] }} />{a.name}</span>)}
              {stacked.length === 0 && <span>No changes in this period</span>}
            </div>
          </>
        )}
      </Panel>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Most active" subtitle={`Changes in ${days} days`} icon={<Trophy className="h-4 w-4" />}>
          {admins.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No changes yet</p> : (
            <ol className="space-y-3">
              {admins.slice(0, 8).map((a, i) => (
                <li key={a.id}>
                  <Link to="/admins/$adminId" params={{ adminId: String(a.id) }} className="group flex items-center gap-3">
                    <span className="w-4 text-xs font-bold text-muted-foreground">{i + 1}</span>
                    <AdminAvatar a={a} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground group-hover:text-primary">{a.name}</span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted">
                        <motion.span className="block h-full rounded-full" style={{ background: SERIES[i % SERIES.length] }} initial={{ width: 0 }} animate={{ width: `${(a.actions / admins[0].actions) * 100}%` }} transition={{ duration: 0.7 }} />
                      </span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-foreground">{a.actions}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Panel>
        <DonutCard title="What the team works on" subtitle="Changes by area" icon={<PieIcon className="h-4 w-4" />} loading={loading}
          rows={(data?.areas ?? []).map((r, i) => ({ name: areaMeta(r.area).label, value: Number(r.count), color: SERIES[i % SERIES.length] }))} />
        <Panel title="Latest team changes" subtitle="Newest first" icon={<Users className="h-4 w-4" />}>
          {!data?.recent.length ? <p className="py-10 text-center text-sm text-muted-foreground">Nothing yet</p> : (
            <ul className="max-h-80 divide-y divide-border overflow-y-auto pr-1">
              {data.recent.map((r) => {
                const m = areaMeta(r.entityType)
                return (
                  <li key={r.id} className="flex items-start gap-2.5 py-2.5">
                    <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', r.outcome === 'FAILED' ? 'bg-rose-100 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300' : 'bg-primary/10 text-primary')}><m.icon className="h-3.5 w-3.5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-foreground">{r.summary?.trim() || humanize(r.action)}</span>
                      <span className="block truncate text-xs text-muted-foreground">{r.actorName ?? `Admin #${r.actorId}`} · {formatRelative(r.createdAt)}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>
    </motion.div>
  )
}

export function TeamSecurity({ data, loading, now, actions, selfId }: { data?: TeamOverview; loading: boolean; now: number; actions: TeamActions; selfId?: string }) {
  const [showMinor, setShowMinor] = useState(false)
  const admins = data?.admins ?? []
  const supers = admins.filter((a) => a.role === 'SUPER_ADMIN' && a.active)
  const watch = admins.flatMap((a) => adminFlags(a, now).map((f) => ({ a, f })))
    .sort((x, y) => ['high', 'medium', 'low'].indexOf(x.f.severity) - ['high', 'medium', 'low'].indexOf(y.f.severity))
  const byId = new Map(admins.map((a) => [a.id, a]))
  const visible = watch.filter((w) => showMinor || w.f.severity !== 'low')

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        {[
          { icon: Crown, tone: 'from-amber-400 to-orange-600', title: `${supers.length} Super Admin${supers.length === 1 ? '' : 's'}`,
            body: supers.length === 1 ? 'Only one person can manage admins and payment keys. Add a second trusted Super Admin as a backup.'
              : supers.length > 3 ? 'That’s a lot of full-access logins. Consider moving some to Admin with only the sections they need.'
              : 'A healthy number: a backup exists without too many full-access logins.', warn: supers.length === 1 || supers.length > 3 },
          { icon: ShieldAlert, tone: 'from-rose-500 to-red-600', title: `${data?.failedSignIns.length ?? 0} failed sign-in${data?.failedSignIns.length === 1 ? '' : 's'}`,
            body: 'Wrong passwords on admin logins in the last 7 days, including emails that don’t belong to any admin.', warn: (data?.failedSignIns.length ?? 0) > 0 },
          { icon: Fingerprint, tone: 'from-sky-400 to-indigo-600', title: `${watch.filter((w) => w.f.severity !== 'low').length} thing${watch.filter((w) => w.f.severity !== 'low').length === 1 ? '' : 's'} to look at`,
            body: 'Unused logins, admins who never signed in, and accounts that can’t open any section.', warn: watch.some((w) => w.f.severity !== 'low') },
        ].map((c) => (
          <motion.div key={c.title} variants={riseIn} className={cn('rounded-2xl border p-4', c.warn ? 'border-amber-300/60 bg-amber-50/60 dark:border-amber-400/20 dark:bg-amber-400/5' : 'border-border bg-card')}>
            <div className="flex items-center gap-3">
              <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow', c.tone)}><c.icon className="h-5 w-5" /></span>
              <p className="text-base font-semibold text-foreground">{c.title}</p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{c.body}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Watchlist" subtitle="Suggestions to keep admin logins safe" icon={<AlertTriangle className="h-4 w-4" />}>
          {loading ? <div className="h-40 animate-pulse rounded-xl bg-muted" /> : visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Nothing important to look at. Every login is in good shape.</p>
          ) : (
            <ul className="space-y-2">
              {visible.map(({ a, f }) => {
                const self = String(a.id) === selfId
                return (
                  <li key={`${a.id}-${f.id}`} className="flex items-center gap-3 rounded-xl border border-border p-2.5">
                    <AdminAvatar a={a} />
                    <div className="min-w-0 flex-1">
                      <Link to="/admins/$adminId" params={{ adminId: String(a.id) }} className="block truncate text-sm font-medium text-foreground hover:text-primary">{a.name}</Link>
                      <span className={cn('mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold', SEVERITY_TONE[f.severity])}>{f.text}</span>
                    </div>
                    {f.id === 'dormant' && !self && <button type="button" onClick={() => actions.toggle(a)} className="shrink-0 rounded-lg border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-400/30 dark:text-rose-300 dark:hover:bg-rose-400/10">Switch off</button>}
                    {f.id === 'failed' && !self && a.lastLoginAt && <button type="button" onClick={() => actions.signOut(a)} className="shrink-0 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold hover:bg-muted">Sign out</button>}
                    {f.id === 'password' && !self && <button type="button" onClick={() => actions.resetPassword(a)} className="shrink-0 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold hover:bg-muted">Set password</button>}
                    {(f.id === 'nosections' || f.id === 'phone') && <button type="button" onClick={() => actions.edit(a)} className="shrink-0 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold hover:bg-muted">Edit</button>}
                    {f.id === 'never' && <span className="shrink-0 text-[11px] text-muted-foreground">Added {a.createdAt ? formatRelative(a.createdAt) : ''}</span>}
                  </li>
                )
              })}
            </ul>
          )}
          {!loading && watch.some((w) => w.f.severity === 'low') && (
            <button type="button" onClick={() => setShowMinor((v) => !v)} className="mt-3 text-xs font-semibold text-primary hover:underline">
              {showMinor ? 'Hide minor items' : `Show minor items (${watch.filter((w) => w.f.severity === 'low').length})`}
            </button>
          )}
        </Panel>

        <Panel title="Failed sign-ins" subtitle="Last 7 days, newest first" icon={<ShieldAlert className="h-4 w-4" />}>
          {!data?.failedSignIns.length ? <p className="py-10 text-center text-sm text-muted-foreground">No wrong-password attempts this week.</p> : (
            <ul className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
              {data.failedSignIns.map((f) => {
                const who = f.adminId != null ? byId.get(f.adminId) : undefined
                return (
                  <li key={f.id} className="flex items-center gap-3 rounded-xl bg-rose-50/70 px-3 py-2 dark:bg-rose-400/5">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-rose-500" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{who ? who.name : <span>Unknown email <span className="font-mono text-xs">{f.email}</span></span>}</p>
                      <p className="truncate text-xs text-muted-foreground">{describeDevice(f.userAgent)} · {f.ipAddress ?? 'unknown network'}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground" title={formatDateTime(f.createdAt)}>{formatRelative(f.createdAt)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>
    </motion.div>
  )
}

export function AccessMatrix({ data, loading, onEdit }: { data?: TeamOverview; loading: boolean; onEdit: (a: TeamAdmin) => void }) {
  const admins = (data?.admins ?? []).filter((a) => a.active)
  const groups = Array.from(new Set(SECTIONS.map((s) => s.group)))
  return (
    <Panel title="Who can open what" subtitle="Every active admin against every section. Super Admins open everything." icon={<ShieldCheck className="h-4 w-4" />}>
      {loading ? <div className="h-72 animate-pulse rounded-xl bg-muted" /> : (
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[900px] border-separate border-spacing-0 text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-card pb-2 text-left font-semibold text-muted-foreground">Admin</th>
                {groups.map((g) => <th key={g} colSpan={SECTIONS.filter((s) => s.group === g).length} className="border-b border-border pb-1 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">{g}</th>)}
                <th />
              </tr>
              <tr>
                <th className="sticky left-0 z-10 bg-card" />
                {SECTIONS.map((s) => (
                  <th key={s.code} className="h-28 px-1 align-bottom font-medium text-muted-foreground">
                    <span className="inline-block whitespace-nowrap [writing-mode:vertical-rl] rotate-180">{s.label}</span>
                  </th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {admins.map((a) => {
                const mine = new Set<string>(sectionsOf(a.permissions))
                const all = a.role === 'SUPER_ADMIN'
                return (
                  <tr key={a.id} className="group">
                    <td className="sticky left-0 z-10 border-t border-border bg-card py-2 pr-3 group-hover:bg-muted/40">
                      <Link to="/admins/$adminId" params={{ adminId: String(a.id) }} className="flex items-center gap-2">
                        <span className="min-w-0">
                          <span className="block max-w-[11rem] truncate text-sm font-medium text-foreground hover:text-primary">{a.name}</span>
                          <span className="block text-[10px] text-muted-foreground">{roleLabel(a.role)}</span>
                        </span>
                      </Link>
                    </td>
                    {SECTIONS.map((s) => {
                      const on = all || mine.has(s.code)
                      return (
                        <td key={s.code} className="border-t border-border px-1 py-2 text-center group-hover:bg-muted/40">
                          <span className={cn('mx-auto flex h-6 w-6 items-center justify-center rounded-md',
                            on ? (all ? 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300') : 'bg-muted/50 text-transparent')}
                            title={`${a.name} · ${s.label}: ${on ? 'can open' : 'no access'}`}>
                            {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                          </span>
                        </td>
                      )
                    })}
                    <td className="border-t border-border pl-2 text-right group-hover:bg-muted/40">
                      {!all && <button type="button" onClick={() => onEdit(a)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10"><Pencil className="h-3 w-3" />Change</button>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-emerald-200 dark:bg-emerald-400/30" />Given to this Admin</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-200 dark:bg-amber-400/30" />Super Admin (everything)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-muted" />No access</span>
            <Link to="/admins" search={{ tab: 'team' }} className="ml-auto inline-flex items-center gap-1 font-semibold text-primary hover:underline">Back to the team <ChevronRight className="h-3 w-3" /></Link>
          </div>
        </div>
      )}
    </Panel>
  )
}
