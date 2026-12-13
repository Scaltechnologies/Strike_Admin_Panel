import { useQuery } from '@tanstack/react-query'
import { hasPermission } from '@/core/auth/auth'
import { storesApi } from '@/features/stores/api/stores.api'

/**
 * Weather for every city Strike has stores in. Forecasts come from Open-Meteo (free, no key).
 * Calls go straight from the browser with plain fetch — never through the API client, so no
 * login token ever leaves for the weather service. Only city coordinates are sent.
 */

// ── Cities ─────────────────────────────────────────────────────────────────

interface City { name: string; lat: number; lon: number }

/** Known cities used to name a group of stores (nearest within 45 km wins). */
const KNOWN_CITIES: City[] = [
  { name: 'Hyderabad', lat: 17.385, lon: 78.4867 },
  { name: 'Secunderabad', lat: 17.4399, lon: 78.4983 },
  { name: 'Warangal', lat: 17.9689, lon: 79.5941 },
  { name: 'Karimnagar', lat: 18.4386, lon: 79.1288 },
  { name: 'Nizamabad', lat: 18.6725, lon: 78.094 },
  { name: 'Khammam', lat: 17.2473, lon: 80.1514 },
  { name: 'Nalgonda', lat: 17.0575, lon: 79.2684 },
  { name: 'Mahbubnagar', lat: 16.7488, lon: 78.0035 },
  { name: 'Vijayawada', lat: 16.5062, lon: 80.648 },
  { name: 'Guntur', lat: 16.3067, lon: 80.4365 },
  { name: 'Visakhapatnam', lat: 17.6868, lon: 83.2185 },
  { name: 'Kakinada', lat: 16.9891, lon: 82.2475 },
  { name: 'Rajahmundry', lat: 17.0005, lon: 81.804 },
  { name: 'Eluru', lat: 16.7107, lon: 81.0952 },
  { name: 'Bhimavaram', lat: 16.5449, lon: 81.5212 },
  { name: 'Machilipatnam', lat: 16.1875, lon: 81.1389 },
  { name: 'Ongole', lat: 15.5057, lon: 80.0499 },
  { name: 'Nellore', lat: 14.4426, lon: 79.9865 },
  { name: 'Tirupati', lat: 13.6288, lon: 79.4192 },
  { name: 'Kurnool', lat: 15.8281, lon: 78.0373 },
  { name: 'Anantapur', lat: 14.6819, lon: 77.6006 },
  { name: 'Kadapa', lat: 14.4673, lon: 78.8242 },
  { name: 'Srikakulam', lat: 18.2949, lon: 83.8938 },
  { name: 'Vizianagaram', lat: 18.1067, lon: 83.3956 },
  { name: 'Amalapuram', lat: 16.5787, lon: 82.0061 },
  { name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  { name: 'Chennai', lat: 13.0827, lon: 80.2707 },
  { name: 'Mumbai', lat: 19.076, lon: 72.8777 },
  { name: 'Pune', lat: 18.5204, lon: 73.8567 },
  { name: 'Delhi', lat: 28.6139, lon: 77.209 },
  { name: 'Kolkata', lat: 22.5726, lon: 88.3639 },
  { name: 'Ahmedabad', lat: 23.0225, lon: 72.5714 },
  { name: 'Kochi', lat: 9.9312, lon: 76.2673 },
]
const HOME: City = KNOWN_CITIES[0]

function km(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = (d: number) => (d * Math.PI) / 180
  const dLat = r(bLat - aLat), dLon = r(bLon - aLon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}

export interface WeatherCity { name: string; lat: number; lon: number; stores: number }

/** Groups stores into cities; Hyderabad when there are no stores (or the admin can't see them). */
export function citiesFromStores(points: { lat: number; lon: number }[]): WeatherCity[] {
  const byName = new Map<string, WeatherCity>()
  for (const p of points) {
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon) || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) continue
    let best: City | null = null, bestKm = Infinity
    for (const c of KNOWN_CITIES) {
      const d = km(p.lat, p.lon, c.lat, c.lon)
      if (d < bestKm) { bestKm = d; best = c }
    }
    const city = best && bestKm <= 45 ? best : { name: `Near ${p.lat.toFixed(2)}, ${p.lon.toFixed(2)}`, lat: p.lat, lon: p.lon }
    const cur = byName.get(city.name)
    if (cur) cur.stores += 1
    else byName.set(city.name, { name: city.name, lat: city.lat, lon: city.lon, stores: 1 })
  }
  const list = [...byName.values()].sort((a, b) => b.stores - a.stores).slice(0, 8)
  return list.length ? list : [{ ...HOME, stores: 0 }]
}

// ── Weather codes (WMO) ────────────────────────────────────────────────────

export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'storm' | 'snow'

export function describe(code: number): { label: string; sky: Sky; emoji: string } {
  if (code === 0) return { label: 'Clear sky', sky: 'clear', emoji: '☀️' }
  if (code === 1) return { label: 'Mostly clear', sky: 'clear', emoji: '🌤️' }
  if (code === 2) return { label: 'Partly cloudy', sky: 'partly', emoji: '⛅' }
  if (code === 3) return { label: 'Overcast', sky: 'cloudy', emoji: '☁️' }
  if (code === 45 || code === 48) return { label: 'Foggy', sky: 'fog', emoji: '🌫️' }
  if (code >= 51 && code <= 57) return { label: 'Drizzle', sky: 'drizzle', emoji: '🌦️' }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: code === 65 || code === 82 ? 'Heavy rain' : code === 61 || code === 80 ? 'Light rain' : 'Rain', sky: 'rain', emoji: '🌧️' }
  }
  if (code >= 71 && code <= 77) return { label: 'Snow', sky: 'snow', emoji: '❄️' }
  if (code === 85 || code === 86) return { label: 'Snow showers', sky: 'snow', emoji: '🌨️' }
  if (code >= 95) return { label: 'Thunderstorm', sky: 'storm', emoji: '⛈️' }
  return { label: 'Fair', sky: 'partly', emoji: '🌤️' }
}

/** Emoji that respects night time (moon instead of sun). */
export function emojiFor(code: number, isDay: boolean): string {
  const d = describe(code)
  if (isDay) return d.emoji
  if (d.sky === 'clear') return '🌙'
  if (d.sky === 'partly') return '☁️'
  return d.emoji
}

// ── Forecast ──────────────────────────────────────────────────────────────

export interface HourPoint { time: string; temp: number; rain: number; code: number; isDay: boolean }
export interface DayPoint { date: string; max: number; min: number; rain: number; code: number }

export interface CityWeather {
  city: WeatherCity
  now: { time: string; temp: number; feels: number; humidity: number; wind: number; rainMm: number; code: number; isDay: boolean }
  next12: HourPoint[]
  days: DayPoint[]
  sunrise: string | null
  sunset: string | null
}

interface OpenMeteo {
  current: { time: string; temperature_2m: number; apparent_temperature: number; relative_humidity_2m: number; wind_speed_10m: number; precipitation: number; weather_code: number; is_day: number }
  hourly: { time: string[]; temperature_2m: number[]; precipitation_probability: (number | null)[]; weather_code: number[]; is_day: number[] }
  daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: (number | null)[]; weather_code: number[]; sunrise: string[]; sunset: string[] }
}

async function fetchForecast(cities: WeatherCity[]): Promise<CityWeather[]> {
  const params = new URLSearchParams({
    latitude: cities.map((c) => c.lat.toFixed(3)).join(','),
    longitude: cities.map((c) => c.lon.toFixed(3)).join(','),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation,weather_code,is_day',
    hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
    timezone: 'Asia/Kolkata',
    forecast_days: '7',
  })
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (!res.ok) throw new Error(`Weather service answered ${res.status}`)
  const json = (await res.json()) as OpenMeteo | OpenMeteo[]
  const list = Array.isArray(json) ? json : [json]
  return list.map((w, i) => {
    const hourKey = w.current.time.slice(0, 13)
    const start = Math.max(0, w.hourly.time.findIndex((t) => t.slice(0, 13) >= hourKey))
    const next12: HourPoint[] = w.hourly.time.slice(start, start + 12).map((t, k) => ({
      time: t,
      temp: w.hourly.temperature_2m[start + k],
      rain: w.hourly.precipitation_probability[start + k] ?? 0,
      code: w.hourly.weather_code[start + k],
      isDay: w.hourly.is_day[start + k] === 1,
    }))
    return {
      city: cities[i],
      now: {
        time: w.current.time,
        temp: w.current.temperature_2m,
        feels: w.current.apparent_temperature,
        humidity: w.current.relative_humidity_2m,
        wind: w.current.wind_speed_10m,
        rainMm: w.current.precipitation,
        code: w.current.weather_code,
        isDay: w.current.is_day === 1,
      },
      next12,
      days: w.daily.time.map((d, k) => ({
        date: d,
        max: w.daily.temperature_2m_max[k],
        min: w.daily.temperature_2m_min[k],
        rain: w.daily.precipitation_probability_max[k] ?? 0,
        code: w.daily.weather_code[k],
      })),
      sunrise: w.daily.sunrise[0] ?? null,
      sunset: w.daily.sunset[0] ?? null,
    }
  })
}

/** Store coordinates → cities (cached 30 min). */
function useWeatherCities() {
  const canSeeStores = hasPermission('SEC_STORES')
  return useQuery({
    queryKey: ['weather', 'cities', canSeeStores],
    queryFn: async (): Promise<WeatherCity[]> => {
      if (!canSeeStores) return citiesFromStores([])
      try {
        const page = await storesApi.list(0, 300, { status: '', q: '' })
        return citiesFromStores(
          page.content
            .filter((s) => s.latitude != null && s.longitude != null)
            .map((s) => ({ lat: Number(s.latitude), lon: Number(s.longitude) })),
        )
      } catch {
        return citiesFromStores([])
      }
    },
    staleTime: 30 * 60_000,
    gcTime: 60 * 60_000,
    retry: 0,
    meta: { suppressError: true },
  })
}

/** Weather for every store city, refreshed every 20 minutes. */
export function useWeather() {
  const cities = useWeatherCities()
  const key = (cities.data ?? []).map((c) => `${c.name}:${c.lat.toFixed(2)},${c.lon.toFixed(2)}`).join('|')
  const weather = useQuery({
    queryKey: ['weather', 'forecast', key],
    queryFn: () => fetchForecast(cities.data!),
    enabled: !!cities.data?.length,
    staleTime: 15 * 60_000,
    refetchInterval: 20 * 60_000,
    retry: 1,
    meta: { suppressError: true },
  })
  return { ...weather, isLoading: cities.isLoading || weather.isLoading }
}

// ── Helpers for display ───────────────────────────────────────────────────

export const round = (n: number) => Math.round(n)

/** "15:00" (India time string) → "3 PM". */
export function hourLabel(iso: string): string {
  const h = Number(iso.slice(11, 13))
  if (h === 0) return '12 AM'
  if (h === 12) return '12 PM'
  return h > 12 ? `${h - 12} PM` : `${h} AM`
}

export function timeLabel(iso: string | null): string {
  if (!iso) return '—'
  const h = Number(iso.slice(11, 13)), m = iso.slice(14, 16)
  const ap = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 || 12}:${m} ${ap}`
}

export function dayLabel(date: string, index: number): string {
  if (index === 0) return 'Today'
  if (index === 1) return 'Tomorrow'
  return new Date(`${date}T12:00:00+05:30`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' })
}

export interface WeatherTip { tone: 'rain' | 'heat' | 'storm' | 'good' | 'cool'; title: string; text: string }

/** Turns the forecast into one practical tip for running Strike today. */
export function businessTip(w: CityWeather): WeatherTip {
  const c = w.city.name
  const hour = Number(w.now.time.slice(11, 13))
  const tomorrow = w.days[1]
  if ((hour >= 21 || hour < 5) && tomorrow) {
    const t = describe(tomorrow.code)
    if (t.sky === 'storm') return { tone: 'storm', title: `Storms expected in ${c} tomorrow`, text: 'Plan a “stay in” push for the morning — walk-ins will be low.' }
    if (tomorrow.rain >= 60 || t.sky === 'rain') return { tone: 'rain', title: `Rain likely in ${c} tomorrow (${round(tomorrow.rain)}%)`, text: 'Walk-ins usually drop in the rain. Schedule a cosy “hot meal on your card” push for late morning.' }
    if (tomorrow.max >= 37) return { tone: 'heat', title: `Hot day tomorrow in ${c} — up to ${round(tomorrow.max)}°`, text: 'Line up a midday push for juices, smoothies and fruit bowls.' }
    return { tone: 'good', title: `Tomorrow looks pleasant in ${c} — ${round(tomorrow.max)}° / ${round(tomorrow.min)}°`, text: 'Good conditions for walk-ins. Plan a lunchtime offer for around 12 PM.' }
  }
  const storm = w.next12.find((h) => h.code >= 95)
  if (storm) return { tone: 'storm', title: `Thunderstorm likely in ${c} around ${hourLabel(storm.time)}`, text: 'Expect very few walk-ins. A “stay in — your card works for takeaway too” push works well before it starts.' }
  const wet = w.next12.find((h) => h.rain >= 60)
  if (wet || describe(w.now.code).sky === 'rain') {
    const when = wet ? hourLabel(wet.time) : 'now'
    return { tone: 'rain', title: `Rain in ${c} ${wet ? `from about ${when}` : 'right now'}`, text: 'Walk-ins usually drop in the rain. Send a cosy “hot meal on your card” push to nearby customers to keep stores busy.' }
  }
  const hot = Math.max(...w.next12.map((h) => h.temp), w.now.temp)
  if (hot >= 37) return { tone: 'heat', title: `Hot day in ${c} — up to ${round(hot)}°`, text: 'Juices, smoothies and fruit bowls sell best in the heat. A midday push for cold items can lift sales.' }
  if (w.now.temp <= 18) return { tone: 'cool', title: `Cool weather in ${c} — ${round(w.now.temp)}°`, text: 'Hot breakfasts, coffee and soups are the pick. Promote morning cards before 10 AM.' }
  return { tone: 'good', title: `Pleasant weather in ${c}`, text: 'Good conditions for walk-ins. A lunchtime offer around 12 PM usually gets the best response.' }
}
