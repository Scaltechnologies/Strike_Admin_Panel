import { memo } from 'react'
import { motion } from 'framer-motion'
import { useUIStore } from '@/store/ui-store'
import { SidebarBody } from './SidebarBody'

const EXPANDED_WIDTH = 264
const COLLAPSED_WIDTH = 80

export const Sidebar = memo(function Sidebar() {
  const collapsed = useUIStore((s) => s.sidebarCollapsed)
  return (
    <motion.aside initial={false} animate={{ width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH }}
      transition={{ type: 'spring', stiffness: 320, damping: 34 }}
      className="relative hidden h-full shrink-0 overflow-hidden border-r border-black/20 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.5)] lg:block"
      aria-label="Sidebar navigation">
      <SidebarBody collapsed={collapsed} />
    </motion.aside>
  )
})
