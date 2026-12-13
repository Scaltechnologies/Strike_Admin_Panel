import { motion } from 'framer-motion'
import { Crop, Download, FileImage, Maximize2, Ruler, ScanLine } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BEST_MAX_KB, IDEAL_SIZE, MIN_SIZE, SAFE_AREA, downloadBannerTemplate } from '../utils/banner-meta'

const SPECS = [
  { icon: Ruler, label: 'Exact size', value: `${IDEAL_SIZE.w} × ${IDEAL_SIZE.h} px`, tone: 'from-[#ff6a00] to-[#e01a00]' },
  { icon: Crop, label: 'Shape', value: '2.2 : 1 (wide)', tone: 'from-fuchsia-500 to-violet-600' },
  { icon: Maximize2, label: 'Smallest', value: `${MIN_SIZE.w} × ${MIN_SIZE.h} px`, tone: 'from-sky-400 to-indigo-600' },
  { icon: FileImage, label: 'File', value: `JPG / PNG / WebP · under ${BEST_MAX_KB} KB best`, tone: 'from-emerald-400 to-teal-600' },
] as const

/** Always-visible banner size card shown beside the upload box. */
export function BannerSizeGuide({ safeArea, onToggleSafeArea }: { safeArea: boolean; onToggleSafeArea: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-orange-500/20 bg-gradient-to-br from-orange-50 via-rose-50 to-violet-50 p-3 dark:from-orange-500/[0.07] dark:via-rose-500/[0.05] dark:to-violet-500/[0.07]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-foreground">Banner size guide</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={onToggleSafeArea} aria-pressed={safeArea}
            className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
              safeArea ? 'border-orange-500 bg-orange-500 text-white' : 'border-border bg-background hover:bg-muted')}>
            <ScanLine className="h-3 w-3" /> {safeArea ? 'Hide safe area' : 'Show safe area'}
          </button>
          <button type="button" onClick={downloadBannerTemplate}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium hover:bg-muted">
            <Download className="h-3 w-3" /> Template
          </button>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {SPECS.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="flex min-w-0 items-center gap-2 rounded-xl bg-background/80 p-2 shadow-sm">
            <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white', s.tone)}><s.icon className="h-3.5 w-3.5" /></span>
            <span className="min-w-0">
              <span className="block text-[10px] uppercase tracking-wide text-muted-foreground">{s.label}</span>
              <span className="block text-xs font-semibold leading-snug text-foreground">{s.value}</span>
            </span>
          </motion.div>
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        Keep text, prices and logos inside the middle area — the app rounds the corners and puts the slide dots along the bottom
        ({Math.round(SAFE_AREA.bottom * 100)}% of the height). Designing in Canva? Use “Custom size” {IDEAL_SIZE.w} × {IDEAL_SIZE.h} px.
      </p>
    </div>
  )
}

/** Dashed overlay drawn on the preview to show the always-visible area. */
export function SafeAreaOverlay() {
  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      <span className="absolute border-2 border-dashed border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]"
        style={{ left: `${SAFE_AREA.x * 100}%`, right: `${SAFE_AREA.x * 100}%`, top: `${SAFE_AREA.top * 100}%`, bottom: `${SAFE_AREA.bottom * 100}%` }} />
      <span className="absolute inset-x-0 bottom-[3%] flex justify-center gap-1">
        <span className="h-1.5 w-3 rounded-full bg-white" /><span className="h-1.5 w-1.5 rounded-full bg-white/70" /><span className="h-1.5 w-1.5 rounded-full bg-white/70" />
      </span>
      <span className="absolute left-1/2 -translate-x-1/2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] text-white" style={{ top: `${SAFE_AREA.top * 100 + 2}%` }}>Text & logos inside here</span>
    </span>
  )
}
