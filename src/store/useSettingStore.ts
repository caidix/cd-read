import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'

/**
 * 全局应用主题（影响 APP 外壳；阅读页有独立的阅读主题）
 * 取值对齐 design-tokens：纯白 / 磨砂 / 护眼 / 暗黑
 */
export type AppTheme = 'light' | 'frost' | 'sepia' | 'dark'

interface SettingState {
  theme: AppTheme
  /** 是否首次启动（用于引导） */
  setTheme: (t: AppTheme) => void
}

export const useSettingStore = create<SettingState>()(
  persist(
    (set) => ({
      // 默认纯白主题
      theme: 'light',
      setTheme: (theme) => {
        // 同步写入纯字符串 key，供 index.html 的 FOUC 脚本在首屏同步读取（防止刷新白闪）
        try {
          localStorage.setItem('cdread-theme', theme)
        } catch {
          /* 忽略隐私模式下的写入异常 */
        }
        set({ theme })
      },
    }),
    {
      name: 'setting-store',
      storage: localForageStorage,
    },
  ),
)
