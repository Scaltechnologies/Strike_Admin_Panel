import { cn } from '@/lib/utils'

interface BrandLoaderProps {
  /** Text under the loader. Pass null to hide it. */
  label?: string | null
  /** Loader width in px. */
  size?: number
  className?: string
}

export function BrandLoader({ label = 'Loading', size = 120, className }: BrandLoaderProps) {
  return (
    <div role="status" aria-live="polite" className={cn('flex flex-col items-center gap-4', className)}>
      <div className="strike-loader" style={{ width: size }} aria-hidden="true">
        <img src="/strike-bolt.png" alt="" draggable={false} />
        <div className="strike-meter">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
      <p className={label === null ? 'sr-only' : 'text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground'}>
        {label ?? 'Loading'}
      </p>
    </div>
  )
}
