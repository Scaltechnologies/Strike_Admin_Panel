import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useConsoleStore } from '../console/console-store'

/** Star shown on hover beside a sidebar page: pins it to the "Pinned" group at the top. */
export function PinStar({ path, title }: { path: string; title: string }) {
  const pinned = useConsoleStore((s) => s.pinned.includes(path))
  const toggle = useConsoleStore((s) => s.togglePin)
  return (
    <motion.button type="button" whileTap={{ scale: 0.8 }}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(path) }}
      aria-label={pinned ? `Unpin ${title}` : `Pin ${title}`} title={pinned ? 'Unpin' : 'Pin to the top'}
      className={cn('absolute right-1.5 top-1/2 z-10 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md opacity-0 transition-opacity',
        'hover:bg-white/10 focus-visible:opacity-100 group-hover/row:opacity-100')}>
      <Star className={cn('h-3.5 w-3.5', pinned ? 'fill-amber-300 text-amber-300' : 'text-white/50')} />
    </motion.button>
  )
}
