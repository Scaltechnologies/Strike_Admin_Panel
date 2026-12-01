import { useCallback, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useUIStore } from '@/store/ui-store'
import { SidebarBody } from './SidebarBody'

export function MobileSidebar() {
  const { mobileSidebarOpen, setMobileSidebarOpen } = useUIStore()
  const close = useCallback(() => setMobileSidebarOpen(false), [setMobileSidebarOpen])

  useEffect(() => {
    if (!mobileSidebarOpen) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [mobileSidebarOpen, close])

  useEffect(() => {
    document.body.style.overflow = mobileSidebarOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileSidebarOpen])

  return (
    <AnimatePresence>
      {mobileSidebarOpen && (
        <>
          <motion.div key="backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden" onClick={close} aria-hidden />
          <motion.div key="drawer" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="fixed inset-y-0 left-0 z-50 w-72 shadow-2xl lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
            <SidebarBody collapsed={false} mobile onClose={close} />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
