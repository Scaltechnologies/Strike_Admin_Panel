import { create } from 'zustand'

interface SupportChatState {
  /** The conversation open on screen right now (its new messages don't need a pop-up alert). */
  openChatId: number | null
  setOpenChatId: (id: number | null) => void
}

export const useSupportChatStore = create<SupportChatState>()((set) => ({
  openChatId: null,
  setOpenChatId: (openChatId) => set({ openChatId }),
}))
