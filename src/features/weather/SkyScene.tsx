import { cn } from '@/lib/utils'
import type { Sky } from './weather'

/** Animated sky behind the weather card: sun rays, moon and stars, drifting clouds, rain and lightning. */

const BG: Record<string, string> = {
  'clear-day': 'from-[#2b8cff] via-[#4fa8ff] to-[#ffb347]',
  'clear-night': 'from-[#0b1033] via-[#1a1450] to-[#3b1d5e]',
  'partly-day': 'from-[#3a8dde] via-[#6aaee8] to-[#f6b26b]',
  'partly-night': 'from-[#111633] via-[#232a52] to-[#3a2d5c]',
  'cloudy-day': 'from-[#5f7690] via-[#7b8ea6] to-[#a3a9b8]',
  'cloudy-night': 'from-[#1c2333] via-[#2a3245] to-[#3a3f52]',
  'fog-day': 'from-[#8c9aa8] via-[#a7b1bc] to-[#c9ced4]',
  'fog-night': 'from-[#272d38] via-[#363d4a] to-[#454b57]',
  'drizzle-day': 'from-[#4d6684] via-[#5f7896] to-[#7e8ea6]',
  'drizzle-night': 'from-[#151c2c] via-[#1f2a40] to-[#2b3450]',
  'rain-day': 'from-[#34465e] via-[#435673] to-[#5b6b86]',
  'rain-night': 'from-[#0e1422] via-[#172034] to-[#232c45]',
  'storm-day': 'from-[#1f2533] via-[#2d3346] to-[#4a3f63]',
  'storm-night': 'from-[#090b14] via-[#141827] to-[#2a1f45]',
  'snow-day': 'from-[#8fb3d9] via-[#b4cde6] to-[#e3edf7]',
  'snow-night': 'from-[#1c2a40] via-[#2b3c58] to-[#3e5070]',
}

const DROPS = Array.from({ length: 46 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 13) % 20) / 10,
  duration: 0.55 + ((i * 7) % 5) / 10,
  height: 10 + ((i * 11) % 14),
}))
const STARS = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 29 + 7) % 100,
  top: (i * 17 + 3) % 62,
  size: 1 + (i % 3),
  delay: ((i * 7) % 30) / 10,
}))
const CLOUDS = [
  { top: '6%', w: 220, delay: 0, dur: 46, o: 0.55 },
  { top: '22%', w: 300, delay: -18, dur: 60, o: 0.4 },
  { top: '48%', w: 180, delay: -32, dur: 52, o: 0.35 },
  { top: '64%', w: 260, delay: -8, dur: 70, o: 0.3 },
]

export function SkyScene({ sky, isDay, className }: { sky: Sky; isDay: boolean; className?: string }) {
  const key = `${sky}-${isDay ? 'day' : 'night'}`
  const wet = sky === 'rain' || sky === 'drizzle' || sky === 'storm'
  const cloudy = sky !== 'clear'
  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br transition-colors duration-1000', BG[key] ?? BG['partly-day'], className)} aria-hidden>
      {/* Sun */}
      {isDay && (sky === 'clear' || sky === 'partly') && (
        <div className="absolute -right-16 -top-16 h-72 w-72">
          <div className="wx-spin absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(255,236,160,0.35)_12deg,transparent_24deg,transparent_45deg,rgba(255,236,160,0.3)_57deg,transparent_69deg,transparent_90deg,rgba(255,236,160,0.35)_102deg,transparent_114deg,transparent_135deg,rgba(255,236,160,0.3)_147deg,transparent_159deg,transparent_180deg,rgba(255,236,160,0.35)_192deg,transparent_204deg,transparent_225deg,rgba(255,236,160,0.3)_237deg,transparent_249deg,transparent_270deg,rgba(255,236,160,0.35)_282deg,transparent_294deg,transparent_315deg,rgba(255,236,160,0.3)_327deg,transparent_339deg)]" />
          <div className="wx-pulse absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-yellow-200 via-amber-300 to-orange-400 shadow-[0_0_80px_30px_rgba(255,200,80,0.55)]" />
        </div>
      )}
      {/* Moon + stars */}
      {!isDay && (
        <>
          {STARS.map((s, i) => (
            <span key={i} className="wx-twinkle absolute rounded-full bg-white"
              style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }} />
          ))}
          {!wet && (
            <div className="absolute right-10 top-6 h-20 w-20 rounded-full bg-gradient-to-br from-slate-100 to-slate-300 shadow-[0_0_60px_18px_rgba(226,232,255,0.35)]">
              <span className="absolute left-4 top-5 h-3 w-3 rounded-full bg-slate-300/80" />
              <span className="absolute bottom-5 right-5 h-4 w-4 rounded-full bg-slate-300/70" />
            </div>
          )}
        </>
      )}
      {/* Clouds */}
      {cloudy && CLOUDS.map((c, i) => (
        <span key={i} className="wx-drift absolute -left-1/3 rounded-full bg-white blur-2xl"
          style={{ top: c.top, width: c.w, height: c.w * 0.38, opacity: sky === 'partly' ? c.o * 0.7 : c.o, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` }} />
      ))}
      {/* Fog bands */}
      {sky === 'fog' && [20, 45, 70].map((t, i) => (
        <span key={t} className="wx-drift absolute -left-1/2 h-10 w-[150%] rounded-full bg-white/40 blur-xl" style={{ top: `${t}%`, animationDuration: `${40 + i * 12}s` }} />
      ))}
      {/* Rain */}
      {wet && DROPS.slice(0, sky === 'drizzle' ? 22 : 46).map((d, i) => (
        <span key={i} className="wx-rain absolute -top-8 w-px rounded-full bg-gradient-to-b from-transparent to-white/70"
          style={{ left: `${d.left}%`, height: d.height, animationDelay: `${d.delay}s`, animationDuration: `${d.duration}s` }} />
      ))}
      {/* Snow */}
      {sky === 'snow' && DROPS.slice(0, 30).map((d, i) => (
        <span key={i} className="wx-snow absolute -top-4 h-1.5 w-1.5 rounded-full bg-white/90"
          style={{ left: `${d.left}%`, animationDelay: `${d.delay * 2}s`, animationDuration: `${d.duration * 8}s` }} />
      ))}
      {/* Lightning */}
      {sky === 'storm' && <span className="wx-flash absolute inset-0 bg-white" />}
      {/* Readability shade */}
      <span className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/5 to-transparent" />
    </div>
  )
}
