import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import axiosInstance from '@/api/axios'

export interface ConsoleStatus {
  maintenanceMode: boolean
  paymentMode: 'ONLINE_ONLY' | 'PAY_AT_STORE_ONLY' | 'BOTH' | string
  ms: number
}

/** The same public status the apps read (maintenance, payment mode), plus how fast the server answered. */
export function useConsoleStatus() {
  return useQuery({
    queryKey: ['console', 'status'],
    queryFn: async (): Promise<ConsoleStatus> => {
      const start = performance.now()
      const { data } = await axiosInstance.get<{ maintenanceMode: boolean; paymentMode: string }>('/api/app/status')
      return { maintenanceMode: !!data.maintenanceMode, paymentMode: data.paymentMode, ms: Math.round(performance.now() - start) }
    },
    refetchInterval: 60_000,
    staleTime: 30_000,
    retry: 1,
    meta: { suppressError: true },
  })
}

export const PAYMENT_LABEL: Record<string, string> = {
  ONLINE_ONLY: 'Online payments',
  PAY_AT_STORE_ONLY: 'Pay at store only',
  BOTH: 'Online + at store',
}

/** India time, ticking every 30 s. */
export function useIndiaClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(t)
  }, [])
  const time = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })
  const date = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
  const hour = Number(now.toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }))
  return { time, date, hour }
}
