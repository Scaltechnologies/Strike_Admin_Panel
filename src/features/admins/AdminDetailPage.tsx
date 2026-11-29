import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import {
  Activity, AlertTriangle, ArrowLeft, CalendarCheck, Check, Clock, Crown, Globe, KeyRound, LayoutDashboard, Lock, LogOut, Mail,
  Pencil, Phone, Power, ShieldCheck, Unlock, UserCog,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth-store'
import { SECTIONS, SECTION_NOTES } from '@/constants/sections'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { ErrorState } from '@/components/common/ErrorState'
import { TabError } from '@/components/common/TabError'
import { Panel } from '@/features/dashboard/components/dashboard-ui'
import { describeDevice } from '@/features/audit-logs/utils/audit-display'
import { ProfileOverview } from '@/features/profile/components/ProfileOverview'
import { ActivityTab } from '@/features/profile/components/ActivityTab'
import { SignInHistory } from '@/features/profile/components/SecurityTab'
import { useMySignIns } from '@/features/profile/api/profile.api'
import { formatDate, formatDateTime, formatRelative } from '@/utils/helpers/date'
import { useAdminInsights, useSignOutAdmin } from './api/admin-team.api'
import { useSetAdminActive } from './hooks/useAdmins'
import { AdminForm } from './components/AdminForm'
import { ResetPasswordForm } from './components/ResetPasswordForm'
import { AdminAvatar } from './components/TeamViews'
import { PRESENCE, SEVERITY_TONE, adminFlags, presenceOf, sectionsOf, type AdminDetailTab } from './utils/admin-meta'

const TABS: { id: AdminDetailTab; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'activity', label: 'Everything they changed', icon: Activity },
  { id: 'sign-ins', label: 'Sign-ins', icon: Globe },
  { id: 'access', label: 'Access', icon: ShieldCheck },
]
const NO_HEALTH = { score: 0, checks: [] }

function Fact({ label, value, warn }: { label: string; value: React.ReactNode; warn?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn('text-right font-medium', warn ? 'text-amber-600 dark:text-amber-400' : 'text-foreground')}>{value}</span>
    </div>
  )
}

export function AdminDetailPage({ adminId, tab = 'overview' }: { adminId: number; tab?: AdminDetailTab }) {
  const navigate = useNavigate()
  const selfId = useAuthStore((s) => s.user?.id)
  const [days, setDays] = useState(30)
  const q = useAdminInsights(adminId, days)
  const signIns = useMySignIns(adminId)
  const [now] = useState(() => Date.now())
  const [editOpen, setEditOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [confirm, setConfirm] = useState<'toggle' | 'signout' | null>(null)
  const { mutate: setActive, isPending: toggling } = useSetAdminActive()
  const signOut = useSignOutAdmin()
  const go = (id: AdminDetailTab) => void navigate({ to: '/admins/$adminId', params: { adminId: String(adminId) }, search: { tab: id === 'overview' ? undefined : id }, replace: true })

  if (q.isError) return <div className="p-6"><ErrorState onRetry={() => void q.refetch()} /></div>
  const d = q.data
  const a = d?.admin
  const self = String(adminId) === selfId
  const isSuper = a?.role === 'SUPER_ADMIN'
  const view = a && d ? {
    ...a, lastActionAt: d.activity.lastActionAt, passwordChangedAt: d.account.passwordChangedAt, failedWeek: Number(d.signIns.failedWeek),
  } : null
  const presence = view ? presenceOf(view, now) : 'never'
  const flags = view ? adminFlags(view, now) : []
  const sections = new Set<string>(sectionsOf(a?.permissions))
  const groups = Array.from(new Set(SECTIONS.map((s) => s.group)))
  const firstName = a?.name.split(/\s+/)[0] ?? 'They'

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <Link to="/admins" className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />All admins</Link>

      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-[#0b0c10] p-6 text-white shadow-xl shadow-black/10 sm:p-7">
        <div className="auth-aurora pointer-events-none absolute inset-0 opacity-70" aria-hidden><span /><span /><span /></div>
        <div className="auth-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
          {!a ? <div className="h-16 w-80 animate-pulse rounded-2xl bg-white/10" /> : (
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative">
                <AdminAvatar a={a} size="lg" />
                <span className={cn('absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-[#0b0c10]', PRESENCE[presence].dot)} />
              </div>
              <div className="min-w-0">
                <h1 className="flex items-center gap-2 truncate text-2xl font-bold tracking-tight">{a.name}{self && <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-semibold">You</span>}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/60">
                  <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold',
                    isSuper ? 'bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/30' : 'bg-sky-400/15 text-sky-200 ring-1 ring-sky-300/30')}>
                    {isSuper ? <Crown className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}{isSuper ? 'Super Admin' : 'Admin'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-white/80"><span className={cn('h-2 w-2 rounded-full', PRESENCE[presence].dot)} />{PRESENCE[presence].label}</span>
                  <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{a.email}</span>
                  {a.phone && <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{a.phone}</span>}
                  {a.createdAt && <span className="inline-flex items-center gap-1.5"><CalendarCheck className="h-3.5 w-3.5" />Added {formatDate(a.createdAt)}</span>}
                  {a.lastLoginAt && <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />Last sign-in {formatRelative(a.lastLoginAt)}</span>}
                </div>
              </div>
            </div>
          )}
          {a && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setEditOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-[#0b0c10] shadow-lg hover:-translate-y-0.5 transition-transform"><Pencil className="h-4 w-4" />Edit</button>
              {!self && <>
                <button type="button" onClick={() => setResetOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-semibold hover:bg-white/15"><KeyRound className="h-4 w-4" />Set password</button>
                {a.active && <button type="button" onClick={() => setConfirm('signout')} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-semibold hover:bg-white/15"><LogOut className="h-4 w-4" />Sign out everywhere</button>}
                <button type="button" onClick={() => setConfirm('toggle')} className={cn('inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold',
                  a.active ? 'border border-rose-300/40 bg-rose-500/15 text-rose-100 hover:bg-rose-500/25' : 'bg-emerald-500 text-white hover:bg-emerald-600')}>
                  <Power className="h-4 w-4" />{a.active ? 'Switch off' : 'Switch on'}
                </button>
              </>}
            </div>
          )}
        </div>
        {flags.length > 0 && (
          <div className="relative z-10 mt-5 flex flex-wrap gap-2">
            {flags.map((f) => <span key={f.id} className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', SEVERITY_TONE[f.severity])}><AlertTriangle className="h-3.5 w-3.5" />{f.text}</span>)}
          </div>
        )}
      </motion.section>

      <nav aria-label="Admin sections" className="sticky top-0 z-20 -mx-1 overflow-x-auto rounded-2xl border border-border bg-card/85 p-1.5 shadow-sm backdrop-blur-md">
        <div role="tablist" className="flex min-w-max gap-1">
          {TABS.map(({ id, label, icon: Icon }) => {
            const on = tab === id
            return (
              <button key={id} type="button" role="tab" aria-selected={on} onClick={() => go(id)}
                className={cn('relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-medium transition-colors', on ? 'text-white' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                {on && <motion.span layoutId="admin-detail-pill" className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#e01a00] to-[#ff6a00] shadow-md shadow-red-500/25" transition={{ type: 'spring', stiffness: 480, damping: 36 }} />}
                <Icon className="relative h-4 w-4" /><span className="relative">{label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <ErrorBoundary key={tab} fallback={<TabError />}>
          {tab === 'overview' && (
            <ProfileOverview data={d} loading={q.isLoading} days={days} onDays={setDays} health={NO_HEALTH} go={() => undefined}
              other={firstName} onSeeAll={() => go('activity')}
              sidePanel={
                <Panel title="Login facts" subtitle="How this account is used" icon={<UserCog className="h-4 w-4" />}>
                  {!d ? <div className="h-48 animate-pulse rounded-xl bg-muted" /> : (
                    <div className="divide-y divide-border">
                      <Fact label="Status" value={a?.active ? 'Can sign in' : 'Switched off'} warn={!a?.active} />
                      <Fact label="Password last changed" value={d.account.passwordChangedAt ? formatRelative(d.account.passwordChangedAt) : 'Never (since added)'} warn={flags.some((f) => f.id === 'password')} />
                      <Fact label="Wrong passwords · 7 days" value={d.signIns.failedWeek} warn={Number(d.signIns.failedWeek) > 0} />
                      <Fact label="Browsers used" value={d.signIns.devices} />
                      <Fact label="Last device" value={d.account.previousSignIn ? describeDevice(signIns.data?.find((s) => s.action === 'ADMIN_LOGIN')?.userAgent) : '—'} />
                      <Fact label="Last signed out everywhere" value={d.account.sessionsEndedAt ? formatRelative(d.account.sessionsEndedAt) : 'Never'} />
                      <Fact label="First change" value={d.activity.firstActionAt ? formatDate(d.activity.firstActionAt) : '—'} />
                    </div>
                  )}
                </Panel>
              } />
          )}
          {tab === 'activity' && <ActivityTab adminId={adminId} areas={d?.areas ?? []} title={`Everything ${firstName} changed`} emptyText="Nothing yet." />}
          {tab === 'sign-ins' && <SignInHistory rows={signIns.data ?? []} loading={signIns.isLoading} subtitle={`Every time someone signed in, or tried to, as ${a?.email ?? 'this admin'}`} />}
          {tab === 'access' && a && (
            <div className="flex flex-col gap-4">
              <div className={cn('flex flex-wrap items-center gap-4 rounded-2xl border p-5', isSuper ? 'border-amber-300/60 bg-amber-50 dark:border-amber-400/20 dark:bg-amber-400/5' : 'border-border bg-card')}>
                <span className={cn('flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br text-white', isSuper ? 'from-amber-400 to-orange-600' : 'from-sky-400 to-indigo-600')}>{isSuper ? <Crown className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-foreground">{isSuper ? `${firstName} is a Super Admin` : `${firstName} can open ${sections.size} of ${SECTIONS.length} sections`}</p>
                  <p className="text-sm text-muted-foreground">{isSuper ? 'Opens every section and can manage other admins.' : 'In each section they can both view and make changes.'}</p>
                </div>
                <button type="button" onClick={() => setEditOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"><Pencil className="h-4 w-4" />Change access</button>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {groups.map((g) => (
                  <Panel key={g} title={g}>
                    <ul className="space-y-1.5">
                      {SECTIONS.filter((s) => s.group === g).map((s) => {
                        const ok = isSuper || sections.has(s.code)
                        return (
                          <li key={s.code} className={cn('flex items-center gap-3 rounded-xl p-2', !ok && 'opacity-60')}>
                            <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', ok ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300' : 'bg-muted text-muted-foreground')}>{ok ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium text-foreground">{s.label}</span>
                              {SECTION_NOTES[s.code] && <span className="block text-xs text-muted-foreground">{SECTION_NOTES[s.code]}</span>}
                            </span>
                            {ok ? <Check className="h-4 w-4 text-emerald-500" /> : <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">No access</span>}
                          </li>
                        )
                      })}
                    </ul>
                  </Panel>
                ))}
              </div>
              {a.updatedAt && <p className="text-xs text-muted-foreground">Account last changed {formatDateTime(a.updatedAt)}.</p>}
            </div>
          )}
        </ErrorBoundary>
      </motion.div>

      {a && <AdminForm key={`edit-${a.id}-${a.updatedAt}`} open={editOpen} onClose={() => setEditOpen(false)} editing={a} isSelf={self} />}
      {a && <ResetPasswordForm key={`reset-${resetOpen}`} target={resetOpen ? a : null} onClose={() => setResetOpen(false)} />}
      <ConfirmationDialog open={confirm === 'toggle'} title={a?.active ? `Switch off ${a?.name}’s login?` : `Switch ${a?.name ?? ''}’s login back on?`}
        description={a?.active ? 'They’re signed out everywhere right away and can’t sign in. Their history stays, and you can switch it back on any time.' : 'They can sign in again with their existing password.'}
        confirmLabel={a?.active ? 'Switch off' : 'Switch on'} variant={a?.active ? 'destructive' : 'default'} isLoading={toggling}
        onCancel={() => setConfirm(null)}
        onConfirm={() => a && setActive({ id: a.id, active: !a.active }, { onSuccess: () => { setConfirm(null); void q.refetch() } })} />
      <ConfirmationDialog open={confirm === 'signout'} title={`Sign ${a?.name ?? ''} out everywhere?`}
        description="Every browser they’re signed in on is signed out right away. Their password doesn’t change."
        confirmLabel="Sign out" variant="destructive" isLoading={signOut.isPending}
        onCancel={() => setConfirm(null)}
        onConfirm={() => signOut.mutate(adminId, { onSettled: () => { setConfirm(null); void q.refetch() } })} />
    </div>
  )
}

export default AdminDetailPage
