import { useCallback, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { Activity, Crown, Grid3x3, LayoutGrid, Plus, ShieldAlert, ShieldCheck, UserCheck, Users, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth-store'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { ErrorState } from '@/components/common/ErrorState'
import { TabError } from '@/components/common/TabError'
import { AnimatedNumber } from '@/features/dashboard/components/dashboard-ui'
import { useAdminList, useSetAdminActive } from './hooks/useAdmins'
import { useSignOutAdmin, useTeam, type TeamAdmin } from './api/admin-team.api'
import { AdminForm } from './components/AdminForm'
import { ResetPasswordForm } from './components/ResetPasswordForm'
import { AccessMatrix, TeamActivity, TeamGrid, TeamSecurity, type TeamActions } from './components/TeamViews'
import type { AdminAccount } from './types/admin.types'
import { adminFlags, presenceOf, type AdminsTab } from './utils/admin-meta'

const TABS: { id: AdminsTab; label: string; icon: LucideIcon }[] = [
  { id: 'team', label: 'Team', icon: LayoutGrid },
  { id: 'activity', label: 'Who did what', icon: Activity },
  { id: 'security', label: 'Login safety', icon: ShieldAlert },
  { id: 'access', label: 'Access matrix', icon: Grid3x3 },
]

function HeroStat({ icon: Icon, label, value, hint, tone, onClick }: { icon: LucideIcon; label: string; value: number | undefined; hint?: string; tone: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-left backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white/[0.12]">
      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-lg', tone)}><Icon className="h-4 w-4" /></span>
      <span className="min-w-0">
        <span className="block text-xl font-bold leading-none text-white">{value == null ? '—' : <AnimatedNumber value={value} />}</span>
        <span className="mt-1 block line-clamp-2 text-[11px] leading-snug text-white/60 sm:truncate">{label}</span>
        {hint && <span className="block truncate text-[10px] text-white/40">{hint}</span>}
      </span>
    </button>
  )
}

/** Stand-in for the edit form when the full account list hasn't loaded yet. */
const toAccount = (a: TeamAdmin): AdminAccount => ({
  id: a.id, email: a.email, name: a.name, role: a.role, active: a.active, branchId: null, permissions: a.permissions,
  phone: a.phone, lastLoginAt: a.lastLoginAt, createdAt: a.createdAt ?? '', updatedAt: '',
})

export function AdminsPage({ tab = 'team' }: { tab?: AdminsTab }) {
  const navigate = useNavigate()
  const selfId = useAuthStore((s) => s.user?.id)
  const [days, setDays] = useState(30)
  const team = useTeam(days)
  const list = useAdminList()
  const [now] = useState(() => Date.now())
  const { mutate: setActive, isPending: toggling } = useSetAdminActive()
  const signOut = useSignOutAdmin()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AdminAccount | null>(null)
  const [createNonce, setCreateNonce] = useState(0)
  const [resetTarget, setResetTarget] = useState<Pick<AdminAccount, 'id' | 'name' | 'email'> | null>(null)
  const [statusTarget, setStatusTarget] = useState<TeamAdmin | null>(null)
  const [signOutTarget, setSignOutTarget] = useState<TeamAdmin | null>(null)

  const go = (id: AdminsTab) => void navigate({ to: '/admins', search: { tab: id === 'team' ? undefined : id }, replace: true })
  const openCreate = useCallback(() => { setEditing(null); setCreateNonce((n) => n + 1); setFormOpen(true) }, [])
  const actions: TeamActions = {
    edit: (a) => { setEditing(list.data?.find((x) => x.id === a.id) ?? toAccount(a)); setFormOpen(true) },
    resetPassword: (a) => setResetTarget({ id: a.id, name: a.name, email: a.email }),
    toggle: (a) => setStatusTarget(a),
    signOut: (a) => setSignOutTarget(a),
  }

  const admins = team.data?.admins ?? []
  const active = admins.filter((a) => a.active)
  const activeToday = active.filter((a) => ['now', 'today'].includes(presenceOf(a, now))).length
  const supers = active.filter((a) => a.role === 'SUPER_ADMIN').length
  const attention = admins.filter((a) => adminFlags(a, now).some((f) => f.severity !== 'low')).length
  const changes = admins.reduce((s, a) => s + a.actions, 0)

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-[#0b0c10] p-6 text-white shadow-xl shadow-black/10 sm:p-7">
        <div className="auth-aurora pointer-events-none absolute inset-0 opacity-70" aria-hidden><span /><span /><span /></div>
        <div className="auth-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="pointer-events-none absolute -right-6 -top-6 text-white/[0.05]" aria-hidden><Users className="h-44 w-44" /></div>
        <div className="relative z-10 flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-300 via-[#ff4d1c] to-[#e01a00] shadow-lg shadow-orange-600/40"><ShieldCheck className="h-6 w-6" /></span>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Admins</h1>
                <p className="mt-1 max-w-xl text-sm text-white/60">Everyone who can sign in to this panel: what they can open, what they’ve been doing, and how safe their logins are.</p>
              </div>
            </div>
            <div className="flex -space-x-2">
              {active.slice(0, 5).map((a) => (
                <Link key={a.id} to="/admins/$adminId" params={{ adminId: String(a.id) }} title={a.name}
                  className={cn('flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#0b0c10] text-xs font-bold transition-transform hover:z-10 hover:-translate-y-1',
                    a.role === 'SUPER_ADMIN' ? 'bg-gradient-to-br from-amber-300 to-orange-600' : 'bg-gradient-to-br from-sky-400 to-indigo-600')}>
                  {a.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                </Link>
              ))}
              <motion.button type="button" whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} onClick={openCreate}
                className="!ml-3 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#0b0c10] shadow-lg"><Plus className="h-4 w-4" />Add admin</motion.button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
            <HeroStat icon={Users} label="Active logins" value={team.data ? active.length : undefined} hint={team.data ? `${admins.length - active.length} switched off` : undefined} tone="bg-gradient-to-br from-sky-400 to-indigo-600" onClick={() => go('team')} />
            <HeroStat icon={UserCheck} label="Active today" value={team.data ? activeToday : undefined} hint="changed something or signed in" tone="bg-gradient-to-br from-emerald-400 to-teal-600" onClick={() => go('team')} />
            <HeroStat icon={Crown} label="Super Admins" value={team.data ? supers : undefined} hint={supers === 1 ? 'add a backup' : 'full access'} tone="bg-gradient-to-br from-amber-400 to-orange-600" onClick={() => go('access')} />
            <HeroStat icon={Activity} label={`Changes · ${days} days`} value={team.data ? changes : undefined} hint="by the whole team" tone="bg-gradient-to-br from-[#e01a00] to-[#ff6a00]" onClick={() => go('activity')} />
            <HeroStat icon={ShieldAlert} label="Need a look" value={team.data ? attention : undefined} hint={team.data ? `${team.data.failedSignIns.length} failed sign-ins this week` : undefined} tone="bg-gradient-to-br from-rose-500 to-red-600" onClick={() => go('security')} />
          </div>
        </div>
      </motion.section>

      <nav aria-label="Admins sections" className="sticky top-0 z-20 -mx-1 overflow-x-auto rounded-2xl border border-border bg-card/85 p-1.5 shadow-sm backdrop-blur-md">
        <div role="tablist" className="flex min-w-max gap-1">
          {TABS.map(({ id, label, icon: Icon }) => {
            const on = tab === id
            return (
              <button key={id} type="button" role="tab" aria-selected={on} onClick={() => go(id)}
                className={cn('relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-medium transition-colors', on ? 'text-white' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                {on && <motion.span layoutId="admins-tab-pill" className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#e01a00] to-[#ff6a00] shadow-md shadow-red-500/25" transition={{ type: 'spring', stiffness: 480, damping: 36 }} />}
                <Icon className="relative h-4 w-4" /><span className="relative">{label}</span>
                {id === 'security' && attention > 0 && <span className="relative rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-amber-950">{attention}</span>}
              </button>
            )
          })}
        </div>
      </nav>

      {team.isError ? <ErrorState onRetry={() => void team.refetch()} /> : (
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          <ErrorBoundary key={tab} fallback={<TabError />}>
            {tab === 'team' && <TeamGrid data={team.data} loading={team.isLoading} selfId={selfId} now={now} actions={actions} onAdd={openCreate} />}
            {tab === 'activity' && <TeamActivity data={team.data} loading={team.isLoading} days={days} onDays={setDays} />}
            {tab === 'security' && <TeamSecurity data={team.data} loading={team.isLoading} now={now} actions={actions} selfId={selfId} />}
            {tab === 'access' && <AccessMatrix data={team.data} loading={team.isLoading} onEdit={actions.edit} />}
          </ErrorBoundary>
        </motion.div>
      )}

      <p className="text-xs text-muted-foreground">
        To change your own email or password, use your <Link to="/profile" className="font-medium text-primary hover:underline">Profile</Link>.
      </p>

      <AdminForm key={editing ? `edit-${editing.id}` : `create-${createNonce}`} open={formOpen} onClose={() => setFormOpen(false)}
        editing={editing} isSelf={editing ? String(editing.id) === selfId : false} />
      <ResetPasswordForm key={resetTarget?.id ?? 'none'} target={resetTarget} onClose={() => setResetTarget(null)} />

      <ConfirmationDialog open={statusTarget !== null}
        title={statusTarget?.active ? `Switch off ${statusTarget.name}’s login?` : `Switch ${statusTarget?.name ?? ''}’s login back on?`}
        description={statusTarget?.active
          ? `${statusTarget.email} is signed out everywhere right away and can’t sign in. Their history stays. You can switch it back on any time.`
          : `${statusTarget?.email ?? ''} can sign in again with their existing password.`}
        confirmLabel={statusTarget?.active ? 'Switch off' : 'Switch on'} variant={statusTarget?.active ? 'destructive' : 'default'} isLoading={toggling}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => statusTarget && setActive({ id: statusTarget.id, active: !statusTarget.active }, { onSuccess: () => setStatusTarget(null) })} />

      <ConfirmationDialog open={signOutTarget !== null} title={`Sign ${signOutTarget?.name ?? ''} out everywhere?`}
        description="Every browser they’re signed in on is signed out right away. Their password doesn’t change, so they can sign in again. Use this for a lost laptop or a shared computer."
        confirmLabel="Sign out" variant="destructive" isLoading={signOut.isPending}
        onCancel={() => setSignOutTarget(null)}
        onConfirm={() => signOutTarget && signOut.mutate(signOutTarget.id, { onSettled: () => setSignOutTarget(null) })} />
    </div>
  )
}

export default AdminsPage
