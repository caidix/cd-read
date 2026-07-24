import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'

type Level = 0 | 1 | 2 | 3 | 4

function todayStr(): string {
  return new Date().toISOString().slice(0, 10)
}

function levelOf(min: number): Level {
  if (min <= 0) return 0
  if (min <= 10) return 1
  if (min <= 30) return 2
  if (min <= 60) return 3
  return 4
}

interface ReadingDataState {
  /** date(YYYY-MM-DD) -> 阅读分钟数 */
  days: Record<string, number>
  addMinutes: (n: number) => void
  getDay: (date: string) => number
  /** 近 7 天每日分钟（旧→新） */
  getWeek: () => number[]
  /** 近 35 天热力等级网格 */
  heatLevels: () => { date: string; level: Level }[]
  totalMinutes: () => number
  /** 连续阅读天数（含今天，断更则从 0 计） */
  streak: () => number
}

export const useReadingDataStore = create<ReadingDataState>()(
  persist(
    (set, get) => ({
      days: {},
      addMinutes: (n) => {
        const d = todayStr()
        set((s) => ({ days: { ...s.days, [d]: (s.days[d] ?? 0) + n } }))
      },
      getDay: (date) => get().days[date] ?? 0,
      getWeek: () => {
        const out: number[] = []
        const now = new Date()
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now)
          d.setDate(now.getDate() - i)
          out.push(get().days[d.toISOString().slice(0, 10)] ?? 0)
        }
        return out
      },
      heatLevels: () => {
        const out: { date: string; level: Level }[] = []
        const now = new Date()
        for (let i = 34; i >= 0; i--) {
          const d = new Date(now)
          d.setDate(now.getDate() - i)
          const ds = d.toISOString().slice(0, 10)
          out.push({ date: ds, level: levelOf(get().days[ds] ?? 0) })
        }
        return out
      },
      totalMinutes: () =>
        Object.values(get().days).reduce((a, b) => a + b, 0),
      streak: () => {
        let s = 0
        const now = new Date()
        for (let i = 0; ; i++) {
          const d = new Date(now)
          d.setDate(now.getDate() - i)
          const ds = d.toISOString().slice(0, 10)
          if ((get().days[ds] ?? 0) > 0) s++
          else break
        }
        return s
      },
    }),
    { name: 'reading-data-store', storage: localForageStorage },
  ),
)
