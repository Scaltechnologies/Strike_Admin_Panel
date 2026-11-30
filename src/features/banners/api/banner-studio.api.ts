import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import axiosInstance from '@/api/axios'
import { bannersApi } from './banners.api'
import type { BannerPage, BannerResponse } from '../types/banner.types'

const BASE = '/api/admin/banners'
const OPTS = { retry: 1, meta: { suppressError: true } } as const

export function apiMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && !axios.isAxiosError(err)) return err.message || fallback
  if (axios.isAxiosError(err)) {
    const d = err.response?.data as { message?: string; error?: string } | undefined
    return d?.message || d?.error || fallback
  }
  return fallback
}

/** Every banner, ordered the way the carousel orders them. */
export function useAllBanners() {
  return useQuery({
    queryKey: ['banners', 'all'],
    queryFn: () => axiosInstance.get<BannerPage>(BASE, { params: { page: 0, size: 200 } }).then((r) =>
      [...r.data.content].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || a.id - b.id)),
    staleTime: 15_000,
    ...OPTS,
  })
}

/** Exactly what the customer app gets today (same public endpoint the app calls). */
export function useTodayBanners() {
  return useQuery({
    queryKey: ['banners', 'today'],
    queryFn: () => axiosInstance.get<BannerResponse[]>(`${BASE}/today`).then((r) => r.data),
    staleTime: 15_000,
    ...OPTS,
  })
}

export interface BannerDraft {
  title: string
  description: string
  validFrom: string
  validUntil: string
  isActive: boolean
}

export function useSaveBanner() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, draft, file, imageUrl }: { id?: number; draft: BannerDraft; file: File | null; imageUrl?: string }) => {
      const url = file ? await bannersApi.uploadImage(file) : imageUrl
      if (!url) throw new Error('Choose an image for the banner.')
      const body = {
        title: draft.title.trim(),
        description: draft.description.trim() || undefined,
        imageUrl: url,
        ...(draft.validFrom ? { validFrom: draft.validFrom } : id ? { noStartDate: true } : {}),
        ...(draft.validUntil ? { validUntil: draft.validUntil } : id ? { noEndDate: true } : {}),
        isActive: draft.isActive,
      }
      return id
        ? (await axiosInstance.put<BannerResponse>(`${BASE}/${id}`, body)).data
        : (await axiosInstance.post<BannerResponse>(BASE, body)).data
    },
    meta: { suppressError: true },
    onSuccess: (_d, v) => {
      void qc.invalidateQueries({ queryKey: ['banners'] })
      toast.success(v.id ? 'Banner saved.' : 'Banner added.')
    },
  })
}

export interface BannerPushResult { title: string; message: string; imageUrl: string | null }

/** Sends the banner to every customer as a push with its picture. */
export function useBannerPush() {
  return useMutation({
    mutationFn: ({ id, title, message, imageUrl }: { id: number; title: string; message: string; imageUrl?: string }) =>
      axiosInstance.post<BannerPushResult>(`${BASE}/${id}/push`, { title, message, imageUrl }).then((r) => r.data),
    meta: { suppressError: true },
  })
}

function useAct<T>(fn: (v: T) => Promise<unknown>, ok: string | ((v: T) => string), fail: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { suppressError: true },
    onSuccess: (_d, v) => { void qc.invalidateQueries({ queryKey: ['banners'] }); toast.success(typeof ok === 'function' ? ok(v) : ok) },
    onError: (e) => toast.error(apiMessage(e, fail)),
  })
}

export const useToggleBanner = () => useAct(
  ({ id, on }: { id: number; on: boolean }) =>
    axiosInstance.patch(`${BASE}/${id}/${on ? 'activate' : 'deactivate'}`, null, { params: on ? { notify: false } : undefined }),
  ({ on }) => (on ? 'Banner switched on.' : 'Banner switched off — it’s gone from the app.'),
  "Couldn't change the banner.",
)
export const useReorderBanners = () => useAct(
  (ids: number[]) => axiosInstance.patch(`${BASE}/reorder`, { ids }),
  'New order saved — the app shows it straight away.',
  "Couldn't save the new order.",
)
export const useDuplicateBanner = () => useAct(
  (id: number) => axiosInstance.post(`${BASE}/${id}/duplicate`),
  'Copy made — it’s switched off until you turn it on.',
  "Couldn't copy the banner.",
)
export const useDeleteBanner = () => useAct(
  (id: number) => axiosInstance.delete(`${BASE}/${id}`),
  'Banner deleted.',
  "Couldn't delete the banner.",
)
