import type { ReactNode } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { Sidebar } from '@/components/layout/sidebar/Sidebar'
import { MobileSidebar } from '@/components/layout/sidebar/MobileSidebar'
import { Header } from '@/components/layout/header/Header'
import { NewsBar } from '@/components/layout/header/NewsBar'
import { TopLoadingBar } from '@/components/layout/TopLoadingBar'
import { AlertsWatcher } from '@/features/alerts/AlertsWatcher'
import { KeyboardShortcuts } from '@/components/layout/console/KeyboardShortcuts'

interface DashboardLayoutProps {
  children: ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  // Only the path (not ?tab=…) re-plays the entrance, so switching tabs inside a page stays instant.
  const path = useRouterState({ select: (s) => s.location.pathname })
  return (
    <div className="flex h-screen overflow-hidden bg-background supports-[height:100dvh]:h-dvh">
      <TopLoadingBar />
      <AlertsWatcher />
      <KeyboardShortcuts />
      <Sidebar />
      <MobileSidebar />
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Soft ambient light behind every page */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#ff6a00]/[0.06] blur-3xl dark:bg-[#ff6a00]/[0.05]" />
          <div className="absolute -bottom-48 left-1/4 h-[26rem] w-[26rem] rounded-full bg-fuchsia-500/[0.04] blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(0,0,0,0.045)_1px,transparent_0)] [background-size:22px_22px] dark:bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.035)_1px,transparent_0)]" />
        </div>
        <Header />
        <NewsBar />
        <main id="main-content" className="relative flex-1 overflow-y-auto" tabIndex={-1}>
          {/* Fade only: a transform here would trap the pages' fixed drawers and dialogs inside this box. */}
          <motion.div key={path} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, ease: "easeOut" }}>
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  )
}
