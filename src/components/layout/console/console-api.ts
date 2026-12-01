import { keepPreviousData, useQuery } from '@tanstack/react-query'
import axiosInstance from '@/api/axios'

export interface Pulse {
  allowed: boolean
  sales?: number
  salesYesterday?: number
  cardsSold?: number
  cardsSoldYesterday?: number
  redemptions?: number
  redemptionsYesterday?: number
  newCustomers?: number
  newCustomersYesterday?: number
  hourlySales?: number[]
}

/** Today so far vs yesterday up to the same time. Refreshes every minute. */
export const usePulse = () =>
  useQuery({
    queryKey: ['console', 'pulse'],
    queryFn: () => axiosInstance.get<Pulse>('/api/admin/console/pulse').then((r) => r.data),
    refetchInterval: 60_000,
    staleTime: 30_000,
    retry: 1,
    meta: { suppressError: true },
  })

export interface SearchHits {
  customers?: { id: number; name: string | null; mobile: string | null; banned: boolean }[]
  vendors?: { id: number; name: string | null; mobile: string | null; status: string | null }[]
  stores?: { id: number; name: string | null; address: string | null; vendorId: number | null; status: string | null }[]
  cards?: { id: number; name: string | null; price: number | null; isActive: boolean }[]
  coupons?: { id: number; code: string | null; title: string | null; isActive: boolean; approvalStatus: string | null }[]
  categories?: { id: number; name: string; status: string }[]
}

export const useConsoleSearch = (q: string) =>
  useQuery({
    queryKey: ['console', 'search', q],
    queryFn: () => axiosInstance.get<SearchHits>('/api/admin/console/search', { params: { q } }).then((r) => r.data),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    retry: 0,
    meta: { suppressError: true },
  })

/** Percent change vs yesterday, or null when there was nothing yesterday. */
export const pctChange = (now = 0, before = 0): number | null =>
  before > 0 ? Math.round(((now - before) / before) * 100) : now > 0 ? null : 0
