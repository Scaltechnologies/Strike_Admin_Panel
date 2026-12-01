import { Link } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, CreditCard, IndianRupee, Receipt, UserPlus, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { hasPermission } from '@/core/auth/auth'
import { AnimatedNumber } from '@/features/dashboard/components/dashboard-ui'
import { pctChange, usePulse } from '../console/console-api'

const inrShort = (n: number) => (n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(1)}K` : `₹${Math.round(n)}`)

function Tile({ icon: Icon, label, now, before, money, tone, delay }: {
  icon: LucideIcon; label: string; now: number; before: number; money?: boolean; tone: string; delay: number
}) {
  const d = pctChange(now, before)
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="rounded-xl bg-white/[0.04] px-2.5 py-2 ring-1 ring-white/[0.06]" title={`Yesterday by now: ${money ? inrShort(before) : before}`}>
      <div className="flex items-center justify-between">
        <Icon className={cn('h-3.5 w-3.5', tone)} />
        {d !== 0 && (
          <span className={cn('flex items-center text-[9px] font-bold', d == null || d > 0 ? 'text-emerald-300' : 'text-rose-300')}>
            {d == null ? 'new' : <>{d > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}{Math.abs(d)}%</>}
          </span>
        )}
      </div>
      <p className="mt-1 text-[15px] font-bold leading-none text-white"><AnimatedNumber value={now} format={money ? inrShort : undefined} /></p>
      <p className="mt-0.5 truncate text-[10px] text-white/45">{label}</p>
    </motion.div>
  )
}

/** "Today so far" in the sidebar: sales, cards sold, redemptions and new customers vs yesterday by now. */
export function TodayPulse({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = usePulse()
  if (!data?.allowed) return null
  const hours = data.hourlySales ?? []
  const max = Math.max(1, ...hours)
  const nowHour = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }))
  const pts = hours.slice(0, nowHour + 1).map((v, i) => `${(i / 23) * 100},${28 - (v / max) * 24}`)

  return (
    <Link to={hasPermission('SEC_DASHBOARD') ? '/dashboard' : '/analytics'} onClick={onNavigate} className="group block rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-2.5 transition-colors hover:border-white/20">
      <div className="mb-2 flex items-center justify-between px-0.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">Today so far</p>
        <span className="flex items-center gap-1 text-[10px] text-emerald-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />live</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Tile icon={IndianRupee} label="Sales" now={Number(data.sales ?? 0)} before={Number(data.salesYesterday ?? 0)} money tone="text-orange-300" delay={0} />
        <Tile icon={CreditCard} label="Cards sold" now={Number(data.cardsSold ?? 0)} before={Number(data.cardsSoldYesterday ?? 0)} tone="text-sky-300" delay={0.05} />
        <Tile icon={Receipt} label="Redemptions" now={Number(data.redemptions ?? 0)} before={Number(data.redemptionsYesterday ?? 0)} tone="text-amber-300" delay={0.1} />
        <Tile icon={UserPlus} label="New customers" now={Number(data.newCustomers ?? 0)} before={Number(data.newCustomersYesterday ?? 0)} tone="text-fuchsia-300" delay={0.15} />
      </div>
      {pts.length > 1 && (
        <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="mt-2 h-7 w-full" aria-label="Sales by hour today">
          <defs>
            <linearGradient id="pulseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff6a00" stopOpacity="0.45" /><stop offset="100%" stopColor="#ff6a00" stopOpacity="0" /></linearGradient>
          </defs>
          <path d={`M0,30 L${pts.join(' L')} L${(nowHour / 23) * 100},30 Z`} fill="url(#pulseFill)" />
          <motion.polyline points={pts.join(' ')} fill="none" stroke="#ff8a3d" strokeWidth="1.5" vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: 'easeOut' }} />
        </svg>
      )}
    </Link>
  )
}
