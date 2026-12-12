import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axiosInstance from '@/api/axios'

export type ChatFilter = 'WAITING' | 'OPEN' | 'RESOLVED' | 'ALL'
export type ChatStatus = 'OPEN' | 'RESOLVED'
export type Sender = 'USER' | 'ADMIN' | 'SYSTEM'

export interface ChatSummary {
  waiting: number
  unread: number
  open: number
  resolvedToday: number
  messagesToday: number
  avgReplySeconds: number | null
  oldestWaitingSince: string | null
  teamOnline: boolean
}

export interface ChatListItem {
  id: number
  userId: number
  name: string | null
  mobile: string | null
  avatar: string | null
  banned: boolean
  status: ChatStatus
  lastMessageAt: string
  lastPreview: string | null
  lastSender: Sender | null
  unread: number
  customerUnread: number
  waitingSince: string | null
  handledBy: string | null
  typing: boolean
}

export interface ChatMessage {
  id: number
  from: Sender
  senderName: string | null
  text: string | null
  imageUrl: string | null
  createdAt: string
  clientId: string | null
}

export interface ChatCustomer {
  userId: number
  name: string | null
  mobile: string | null
  email: string | null
  avatar: string | null
  joinedAt: string | null
  banned: boolean
  cardsBought?: number
  totalSpent?: number
  lastPurchaseAt?: string | null
  redemptions?: number
}

export interface ChatThread {
  id: number
  status: ChatStatus
  messages: ChatMessage[]
  hasMore: boolean
  customerReadAt: string | null
  waitingSince: string | null
  unread: number
  customerTyping: boolean
  teamTyping?: string
  customer?: ChatCustomer
}

export const supportKeys = {
  all: ['support-chat'] as const,
  list: (filter: ChatFilter, q: string) => ['support-chat', 'list', filter, q] as const,
}

export function useChatList(filter: ChatFilter, q: string) {
  return useQuery({
    queryKey: supportKeys.list(filter, q),
    queryFn: () =>
      axiosInstance
        .get<{ chats: ChatListItem[]; summary: ChatSummary }>('/api/admin/support/chats', { params: { filter, q: q || undefined, limit: 150 } })
        .then((r) => r.data),
    refetchInterval: () => (document.hidden ? 15_000 : 4_000),
    placeholderData: (prev) => prev,
  })
}

export const fetchThread = (id: number, params: { after?: number; before?: number } = {}) =>
  axiosInstance.get<ChatThread>(`/api/admin/support/chats/${id}`, { params }).then((r) => r.data)

export const sendText = (id: number, text: string, clientId: string) =>
  axiosInstance.post<ChatMessage>(`/api/admin/support/chats/${id}/messages`, { text, clientId }).then((r) => r.data)

export const sendPhoto = (id: number, file: File, text: string, clientId: string) => {
  const form = new FormData()
  form.append('file', file)
  if (text) form.append('text', text)
  form.append('clientId', clientId)
  return axiosInstance.post<ChatMessage>(`/api/admin/support/chats/${id}/messages`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then((r) => r.data)
}

export const markRead = (id: number) => axiosInstance.post(`/api/admin/support/chats/${id}/read`).then(() => undefined)
export const pingTyping = (id: number) => axiosInstance.post(`/api/admin/support/chats/${id}/typing`).then(() => undefined)

export function useSetChatStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: ChatStatus }) =>
      axiosInstance.patch(`/api/admin/support/chats/${id}/status`, { status }).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: supportKeys.all }),
  })
}

export const startChat = (userId: number) =>
  axiosInstance.post<{ id: number }>('/api/admin/support/start', { userId }).then((r) => r.data)
