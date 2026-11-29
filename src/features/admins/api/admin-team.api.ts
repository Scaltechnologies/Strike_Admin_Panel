import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import axiosInstance from '@/api/axios'
import type { MyOverview } from '@/features/profile/api/profile.api'
import { apiErrorMessage } from '../hooks/useAdmins'
import type { AdminAccount } from '../types/admin.types'

const BASE = '/api/admin/auth/admins'

export interface TeamAdmin {
  id: number
  name: string
  email: string
  role: string
  active: boolean
  phone: string | null
  permissions: string | null
  lastLoginAt: string | null
  createdAt: string | null
  actions: number
  actionsToday: number
  failedActions: number
  daysActive: number
  lastActionAt: string | null
  signIns: number
  failedWeek: number
  devices: number
  lastUserAgent: string | null
  lastIp: string | null
  passwordChangedAt: string | null
  topArea: string | null
  spark: number[]
  sessionsEndedAt: string | null
}

export interface TeamOverview {
  days: number
  admins: TeamAdmin[]
  series: { day: string; actions: number }[]
  failedSignIns: { id: number; email: string | null; adminId: number | null; ipAddress: string | null; userAgent: string | null; details: string | null; createdAt: string }[]
  recent: { id: number; actorId: number; actorName: string | null; action: string; summary: string | null; entityType: string | null; entityId: number | null; outcome: string | null; createdAt: string }[]
  areas: { area: string; count: number }[]
}

export type AdminInsights = MyOverview & { admin: AdminAccount }

export const teamKeys = {
  team: (days: number) => ['admin-team', days] as const,
  insights: (id: number, days: number) => ['admin-team', 'insights', id, days] as const,
}

export const useTeam = (days: number) =>
  useQuery({
    queryKey: teamKeys.team(days),
    queryFn: () => axiosInstance.get<TeamOverview>(`${BASE}/team`, { params: { days } }).then((r) => r.data),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })

export const useAdminInsights = (id: number, days: number) =>
  useQuery({
    queryKey: teamKeys.insights(id, days),
    queryFn: () => axiosInstance.get<AdminInsights>(`${BASE}/${id}/insights`, { params: { days } }).then((r) => r.data),
    placeholderData: keepPreviousData,
  })

export function useSignOutAdmin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => axiosInstance.post(`${BASE}/${id}/sign-out`).then((r) => r.data),
    meta: { suppressError: true },
    onSuccess: () => {
      toast.success('Signed out on every device. They can sign in again with their password.')
      void qc.invalidateQueries({ queryKey: ['admin-team'] })
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Couldn’t sign them out.')),
  })
}
