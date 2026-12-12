import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { apiError } from '@/features/settings/api/settings-overview.api'
import { fetchThread, markRead, sendPhoto, sendText, supportKeys, type ChatCustomer, type ChatMessage, type ChatStatus } from './support-chat.api'
import { newClientId } from '../utils/chat-meta'

const POLL_MS = 2_500
const POLL_HIDDEN_MS = 10_000

/** A message on screen: saved ones from the server, plus ours still on their way (or failed). */
export interface ShownMessage extends ChatMessage {
  pending?: boolean
  failed?: string
  localImage?: string
  retry?: () => void
}

interface ThreadState {
  messages: ShownMessage[]
  status: ChatStatus
  customer?: ChatCustomer
  customerReadAt: string | null
  waitingSince: string | null
  customerTyping: boolean
  teamTyping?: string
  hasMore: boolean
  loading: boolean
  error?: string
}

const EMPTY: ThreadState = { messages: [], status: 'OPEN', customerReadAt: null, waitingSince: null, customerTyping: false, hasMore: false, loading: true }

function merge(list: ShownMessage[], incoming: ChatMessage[]) {
  if (!incoming.length) return list
  const byId = new Set(list.filter((m) => m.id > 0).map((m) => m.id))
  const fresh = incoming.filter((m) => !byId.has(m.id))
  // A saved copy of one of our pending messages replaces it.
  const ids = new Set(fresh.map((m) => m.clientId).filter(Boolean))
  const kept = list.filter((m) => !(m.pending && m.clientId && ids.has(m.clientId)) && !(m.failed && m.clientId && ids.has(m.clientId)))
  return [...kept, ...fresh].sort((a, b) => {
    if (a.id > 0 && b.id > 0) return a.id - b.id
    if (a.id < 0 && b.id < 0) return a.createdAt.localeCompare(b.createdAt)
    return a.id < 0 ? 1 : -1   // unsent ones stay at the bottom
  })
}

/**
 * Keeps one conversation live: loads the latest messages, polls for new ones every few seconds,
 * sends with an instant (optimistic) bubble, and marks the customer's messages read while open.
 * `onIncoming` is called with customer messages that arrive after the first load (for the sound).
 */
export function useChatThread(chatId: number | null, onIncoming?: (m: ChatMessage[]) => void) {
  const qc = useQueryClient()
  const [state, setState] = useState<ThreadState>(EMPTY)
  const last = useRef(0)
  const incomingRef = useRef(onIncoming)
  useEffect(() => { incomingRef.current = onIncoming })

  const read = useCallback((id: number) => {
    if (document.hidden) return
    void markRead(id).then(() => qc.invalidateQueries({ queryKey: supportKeys.all })).catch(() => undefined)
  }, [qc])

  useEffect(() => {
    if (chatId == null) return
    let stopped = false
    let timer: number | undefined
    // The pane is keyed by chat id, so state starts empty for every conversation.
    last.current = 0

    const tick = async (first: boolean) => {
      try {
        const res = await fetchThread(chatId, first ? {} : { after: last.current })
        if (stopped) return
        const maxId = res.messages.reduce((m, x) => Math.max(m, x.id), last.current)
        const fromCustomer = res.messages.filter((m) => m.from === 'USER')
        last.current = maxId
        setState((s) => ({
          ...s,
          messages: first ? merge([], res.messages) : merge(s.messages, res.messages),
          status: res.status,
          customer: res.customer ?? s.customer,
          customerReadAt: res.customerReadAt,
          waitingSince: res.waitingSince,
          customerTyping: res.customerTyping,
          teamTyping: res.teamTyping,
          hasMore: first ? res.hasMore : s.hasMore,
          loading: false,
          error: undefined,
        }))
        if (!first && fromCustomer.length) incomingRef.current?.(fromCustomer)
        if (res.unread > 0 || (!first && fromCustomer.length)) read(chatId)
      } catch (e) {
        if (!stopped && first) setState((s) => ({ ...s, loading: false, error: apiError(e, 'Could not open this chat.') }))
      } finally {
        if (!stopped) timer = window.setTimeout(() => void tick(false), document.hidden ? POLL_HIDDEN_MS : POLL_MS)
      }
    }
    void tick(true)

    // Coming back to the tab: catch up and mark read straight away.
    const onVisible = () => { if (!document.hidden) { window.clearTimeout(timer); void tick(false) } }
    document.addEventListener('visibilitychange', onVisible)
    return () => { stopped = true; window.clearTimeout(timer); document.removeEventListener('visibilitychange', onVisible) }
  }, [chatId, read])

  const loadOlder = useCallback(async () => {
    if (chatId == null) return
    const oldest = state.messages.find((m) => m.id > 0)?.id
    if (!oldest) return
    const res = await fetchThread(chatId, { before: oldest })
    setState((s) => ({ ...s, messages: merge(s.messages, res.messages), hasMore: res.messages.length >= 50 }))
  }, [chatId, state.messages])

  const send = useCallback((text: string, file?: File) => {
    if (chatId == null) return
    const clientId = newClientId()
    const localImage = file ? URL.createObjectURL(file) : undefined
    const temp: ShownMessage = {
      id: -Date.now(), from: 'ADMIN', senderName: null, text: text || null, imageUrl: null,
      createdAt: new Date().toISOString(), clientId, pending: true, localImage,
    }
    const attempt = () => {
      setState((s) => ({ ...s, messages: s.messages.map((m) => (m.clientId === clientId ? { ...m, pending: true, failed: undefined } : m)) }))
      const req = file ? sendPhoto(chatId, file, text, clientId) : sendText(chatId, text, clientId)
      req.then((saved) => {
        setState((s) => ({ ...s, status: 'OPEN', waitingSince: null, messages: merge(s.messages, [saved]) }))
        void qc.invalidateQueries({ queryKey: supportKeys.all })
      }).catch((e) => {
        setState((s) => ({
          ...s,
          messages: s.messages.map((m) => (m.clientId === clientId ? { ...m, pending: false, failed: apiError(e, 'Not sent'), retry: attempt } : m)),
        }))
      })
    }
    setState((s) => ({ ...s, messages: [...s.messages, temp] }))
    attempt()
  }, [chatId, qc])

  const setStatus = useCallback((status: ChatStatus) => setState((s) => ({ ...s, status })), [])

  return { ...state, loadOlder, send, setStatus }
}
