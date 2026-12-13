import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { describe, emojiFor, round, useWeather } from './weather'

/** Small header pill: each store city's temperature, rotating every few seconds. Opens the dashboard card. */
export function WeatherPill() {
  const { data } = useWeather()
  const [i, setI] = useState(0)
  const count = data?.length ?? 0

  useEffect(() => {
    if (count < 2) return
    const t = window.setInterval(() => setI((n) => (n + 1) % count), 5000)
    return () => window.clearInterval(t)
  }, [count])

  if (!data || count === 0) return null
  const w = data[i % count]
  const d = describe(w.now.code)

  return (
    <Link to="/dashboard" hash="weather" title={`${w.city.name}: ${d.label}, ${round(w.now.temp)}°C — open weather`}
      className="group hidden h-9 items-center gap-1.5 overflow-hidden rounded-xl border border-border bg-card/70 pl-2 pr-3 text-xs shadow-sm transition-colors hover:bg-card md:flex">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={w.city.name} initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }} className="flex items-center gap-1.5">
          <motion.span animate={{ rotate: d.sky === 'clear' ? [0, 12, 0] : 0, y: d.sky === 'clear' ? 0 : [0, -2, 0] }}
            transition={{ repeat: Infinity, duration: 2.6 }} className="text-base leading-none">{emojiFor(w.now.code, w.now.isDay)}</motion.span>
          <span className="font-semibold tabular-nums text-foreground">{round(w.now.temp)}°</span>
          <span className="max-w-[90px] truncate text-muted-foreground">{w.city.name}</span>
        </motion.span>
      </AnimatePresence>
    </Link>
  )
}
