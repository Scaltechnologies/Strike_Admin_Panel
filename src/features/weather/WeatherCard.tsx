import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { CloudLightning, CloudRain, Droplets, Lightbulb, MapPin, RefreshCw, Send, Snowflake, Sun, Sunrise, Sunset, ThermometerSun, Umbrella, Wind } from 'lucide-react'
import { cn } from '@/lib/utils'
import { hasPermission } from '@/core/auth/auth'
import { SkyScene } from './SkyScene'
import { businessTip, dayLabel, describe, emojiFor, hourLabel, round, timeLabel, useWeather, type CityWeather, type WeatherTip } from './weather'

const TIP_ICON: Record<WeatherTip['tone'], typeof Sun> = { rain: CloudRain, storm: CloudLightning, heat: ThermometerSun, cool: Snowflake, good: Sun }
const TIP_TONE: Record<WeatherTip['tone'], string> = {
  rain: 'from-sky-400 to-indigo-600',
  storm: 'from-violet-500 to-fuchsia-700',
  heat: 'from-amber-400 to-red-600',
  cool: 'from-cyan-300 to-blue-600',
  good: 'from-emerald-400 to-teal-600',
}

/** Big animated weather card for the dashboard — every store city, now, next 12 hours, 7 days and a tip. */
export function WeatherCard() {
  const { data, isLoading, isError, refetch, isFetching, dataUpdatedAt } = useWeather()
  const [pick, setPick] = useState(0)
  const list = data ?? []
  const w = list[Math.min(pick, Math.max(0, list.length - 1))]

  if (isLoading) {
    return <div id="weather" className="h-[420px] animate-pulse rounded-3xl bg-gradient-to-br from-sky-200 to-indigo-200 dark:from-sky-950 dark:to-indigo-950" />
  }
  if (isError || !w) {
    return (
      <div id="weather" className="flex items-center gap-3 rounded-3xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
        <CloudRain className="h-5 w-5" /> Weather isn’t available right now.
        <button type="button" onClick={() => void refetch()} className="ml-auto rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-muted">Try again</button>
      </div>
    )
  }

  const d = describe(w.now.code)
  return (
    <motion.section id="weather" layout className="relative scroll-mt-24 overflow-hidden rounded-3xl text-white shadow-xl">
      <SkyScene sky={d.sky} isDay={w.now.isDay} />

      <div className="relative z-10 flex flex-col gap-5 p-4 sm:p-6">
        {/* Top row: cities */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-white/15 p-2 backdrop-blur"><Umbrella className="h-4 w-4" /></span>
            <div>
              <p className="text-sm font-bold">Weather at your stores</p>
              <p className="text-[11px] text-white/70">India time · updated {new Date(dataUpdatedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}</p>
            </div>
          </div>
          <div className="flex max-w-full items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {list.map((c, i) => (
              <button key={c.city.name} type="button" onClick={() => setPick(i)}
                className={cn('relative shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                  i === pick ? 'text-slate-900' : 'bg-white/15 text-white hover:bg-white/25')}>
                {i === pick && <motion.span layoutId="wx-city" className="absolute inset-0 rounded-full bg-white shadow" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
                <span className="relative flex items-center gap-1">
                  <MapPin className="h-3 w-3" />{c.city.name}
                  <span className={cn('tabular-nums', i === pick ? 'text-slate-500' : 'text-white/70')}>{round(c.now.temp)}°</span>
                </span>
              </button>
            ))}
            <button type="button" onClick={() => void refetch()} aria-label="Refresh weather" className="shrink-0 rounded-full bg-white/15 p-1.5 hover:bg-white/25">
              <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={w.city.name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}
            className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <div className="flex min-w-0 flex-col gap-5">
              <NowPanel w={w} />
              <Hourly w={w} />
            </div>
            <Week w={w} />
          </motion.div>
        </AnimatePresence>

        <Tip tip={businessTip(w)} />
      </div>
    </motion.section>
  )
}

function NowPanel({ w }: { w: CityWeather }) {
  const d = describe(w.now.code)
  const today = w.days[0]
  const stats = [
    { icon: ThermometerSun, label: 'Feels like', value: `${round(w.now.feels)}°` },
    { icon: Droplets, label: 'Humidity', value: `${round(w.now.humidity)}%` },
    { icon: Wind, label: 'Wind', value: `${round(w.now.wind)} km/h` },
    { icon: Umbrella, label: 'Rain today', value: `${round(today?.rain ?? 0)}%` },
    { icon: Sunrise, label: 'Sunrise', value: timeLabel(w.sunrise) },
    { icon: Sunset, label: 'Sunset', value: timeLabel(w.sunset) },
  ]
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-4">
        <motion.span animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
          className="text-6xl drop-shadow-[0_8px_16px_rgba(0,0,0,0.25)] sm:text-7xl">{emojiFor(w.now.code, w.now.isDay)}</motion.span>
        <div>
          <p className="flex items-start text-6xl font-black leading-none tracking-tight tabular-nums drop-shadow sm:text-7xl">
            {round(w.now.temp)}<span className="mt-1 text-3xl font-bold">°C</span>
          </p>
          <p className="mt-1 text-base font-semibold">{d.label}</p>
          {today && <p className="text-xs text-white/75">High {round(today.max)}° · Low {round(today.min)}°</p>}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:max-w-[330px]">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-white/12 px-2.5 py-2 ring-1 ring-white/15 backdrop-blur-md">
            <s.icon className="h-3.5 w-3.5 text-white/80" />
            <p className="mt-1 text-[10px] uppercase tracking-wide text-white/65">{s.label}</p>
            <p className="text-sm font-bold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function Hourly({ w }: { w: CityWeather }) {
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/75">Next 12 hours</p>
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
        {w.next12.map((h, i) => {
          const d = describe(h.code)
          return (
            <motion.div key={h.time} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              className={cn('flex w-[62px] shrink-0 flex-col items-center gap-1 rounded-2xl px-1.5 py-2 ring-1 backdrop-blur-md',
                i === 0 ? 'bg-white/30 ring-white/40' : 'bg-white/10 ring-white/15')}>
              <span className="text-[10px] font-semibold text-white/80">{i === 0 ? 'Now' : hourLabel(h.time)}</span>
              <span className="text-xl" title={d.label}>{emojiFor(h.code, h.isDay)}</span>
              <span className="text-sm font-bold tabular-nums">{round(h.temp)}°</span>
              <span className="flex items-center gap-0.5 text-[10px] tabular-nums text-sky-100">
                <Droplets className="h-2.5 w-2.5" />{round(h.rain)}%
              </span>
              <span className="h-1 w-full overflow-hidden rounded-full bg-white/15">
                <span className="block h-full rounded-full bg-sky-200" style={{ width: `${Math.min(100, h.rain)}%` }} />
              </span>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

function Week({ w }: { w: CityWeather }) {
  const lo = Math.min(...w.days.map((d) => d.min))
  const hi = Math.max(...w.days.map((d) => d.max))
  const span = Math.max(1, hi - lo)
  return (
    <div className="rounded-2xl bg-black/15 p-3 ring-1 ring-white/15 backdrop-blur-md">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/75">7 days</p>
      <ul className="flex flex-col gap-1">
        {w.days.map((d, i) => {
          const x = describe(d.code)
          return (
            <motion.li key={d.date} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.04 }}
              className="grid grid-cols-[64px_24px_36px_1fr_30px] items-center gap-2 rounded-xl px-1.5 py-1 text-sm hover:bg-white/10">
              <span className="font-semibold">{dayLabel(d.date, i)}</span>
              <span className="text-base" title={x.label}>{x.emoji}</span>
              <span className={cn('flex items-center gap-0.5 text-[10px] tabular-nums', d.rain >= 40 ? 'text-sky-100' : 'text-white/40')}>
                <Droplets className="h-2.5 w-2.5" />{round(d.rain)}%
              </span>
              <span className="relative h-1.5 rounded-full bg-white/15">
                <span className="absolute inset-y-0 rounded-full bg-gradient-to-r from-sky-300 via-amber-300 to-orange-500"
                  style={{ left: `${((d.min - lo) / span) * 100}%`, right: `${100 - ((d.max - lo) / span) * 100}%` }} />
              </span>
              <span className="text-right text-xs tabular-nums"><b>{round(d.max)}°</b><span className="text-white/60"> {round(d.min)}°</span></span>
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}

function Tip({ tip }: { tip: WeatherTip }) {
  const Icon = TIP_ICON[tip.tone]
  const canPush = hasPermission('SEC_NOTIFICATIONS')
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
      className="flex flex-col gap-3 rounded-2xl bg-white/90 p-3 text-slate-900 shadow-lg sm:flex-row sm:items-center">
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow', TIP_TONE[tip.tone])}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500"><Lightbulb className="h-3 w-3" /> Business tip</p>
        <p className="text-sm font-bold">{tip.title}</p>
        <p className="text-xs text-slate-600">{tip.text}</p>
      </div>
      {canPush && (
        <Link to="/notifications" search={{ tab: 'send' } as never}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e01a00] to-[#ff6a00] px-3.5 py-2 text-xs font-semibold text-white shadow-md hover:shadow-lg">
          <Send className="h-3.5 w-3.5" /> Send a push
        </Link>
      )}
    </motion.div>
  )
}
