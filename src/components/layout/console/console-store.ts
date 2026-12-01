import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export interface RecentPage { path: string; at: number }

interface ConsoleState {
  /** Sidebar pages the admin starred, in the order they pinned them. */
  pinned: string[]
  /** Last pages opened (top-level sidebar paths), newest first. */
  recent: RecentPage[]
  shortcutsOpen: boolean
  togglePin: (path: string) => void
  visit: (path: string) => void
  setShortcutsOpen: (open: boolean) => void
}

export const useConsoleStore = create<ConsoleState>()(
  persist(
    (set) => ({
      pinned: [],
      recent: [],
      shortcutsOpen: false,
      togglePin: (path) => set((s) => ({ pinned: s.pinned.includes(path) ? s.pinned.filter((p) => p !== path) : [...s.pinned, path].slice(-6) })),
      visit: (path) => set((s) => ({ recent: [{ path, at: Date.now() }, ...s.recent.filter((r) => r.path !== path)].slice(0, 6) })),
      setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
    }),
    {
      name: 'strike:console',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ pinned: s.pinned, recent: s.recent }),
    },
  ),
)
