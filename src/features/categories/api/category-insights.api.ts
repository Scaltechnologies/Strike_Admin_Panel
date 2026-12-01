import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import axiosInstance from '@/api/axios'

const BASE = '/api/admin/categories'

export interface CategoryStats {
  id: number
  items: number
  availableItems: number
  stores: number
  cards: number
  activeCards: number
  minPrice: number | null
  maxPrice: number | null
  avgPrice: number | null
  redeemedQty: number
  redeemedValue: number
  redemptions: number
  previousQty: number
  lastRedeemedAt: string | null
  spark: number[]
  topStores: { id: number; name: string; items: number }[]
}

export interface CategoryInsights {
  days: number
  categories: CategoryStats[]
  series: { day: string; qty: number }[]
  totals: {
    items?: number
    uncategorised?: number
    storesWithMenu?: number
    storesUsing?: number
    stores?: number
    cards?: number
    limitedCards?: number
    redeemedQty?: number
    previousQty?: number
    redeemedValue?: number
  }
}

export interface CategoryDetail {
  days: number
  stores: { id: number; name: string | null; items: number; availableItems: number; minPrice: number | null; maxPrice: number | null; redeemedQty: number }[]
  items: { id: number; name: string; price: number; itemType: string | null; availabilityStatus: string | null; imageUrl: string | null; storeName: string | null; redeemedQty: number; redeemedValue: number }[]
  cards: { id: number; name: string; cardPrice: number | null; isActive: boolean; storeName: string | null }[]
  series: { day: string; qty: number; value: number }[]
}

export const useCategoryInsights = (days: number) =>
  useQuery({
    queryKey: ['categories', 'insights', days],
    queryFn: () => axiosInstance.get<CategoryInsights>(`${BASE}/insights`, { params: { days } }).then((r) => r.data),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    meta: { suppressError: true },
  })

export const useCategoryDetail = (id: number, days: number) =>
  useQuery({
    queryKey: ['categories', 'detail', id, days],
    queryFn: () => axiosInstance.get<CategoryDetail>(`${BASE}/${id}/insights`, { params: { days } }).then((r) => r.data),
    placeholderData: keepPreviousData,
    meta: { suppressError: true },
  })

export function useReorderCategories() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: number[]) => axiosInstance.patch(`${BASE}/reorder`, { ids }),
    meta: { suppressError: true },
    onSuccess: () => {
      toast.success('New order saved — the app shows categories in this order now.')
      void qc.invalidateQueries({ queryKey: ['categories'] })
    },
    onError: () => toast.error('Couldn’t save the new order.'),
  })
}
