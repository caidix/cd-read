import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'

/** 全局应用主题（影响 APP 外壳；阅读页有独立的阅读主题） */
export type AppTheme = 'light' | 'eye' | 'dark'

interface SettingState {
  theme: AppTheme
  /** 是否首次启动（用于引导） */
  setTheme: (t: AppTheme) => void
}

export const useSettingStore = create<SettingState>()(
  persist(
    (set) => ({
      theme: 'light',
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'setting-store',
      storage: localForageStorage,
    },
  ),
)
