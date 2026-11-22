import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'
import type { ReaderSettings } from '@/types'

const DEFAULT_SETTINGS: ReaderSettings = {
  theme: 'light',
  mode: 'scroll',
  fontSize: 18,
  lineHeight: 1.8,
  fontFamily: 'system',
  padding: 20,
  brightness: 1,
  pageAnim: 'slide',
  ttsVoice: '',
  ttsRate: 1,
  autoReadSeconds: 8,
}

interface ReaderState extends ReaderSettings {
  update: (patch: Partial<ReaderSettings>) => void
  reset: () => void
}

export const useReaderStore = create<ReaderState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      update: (patch) => set(patch),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    {
      name: 'reader-store',
      storage: localForageStorage,
    },
  ),
)

/** 字体族映射 */
export const READER_FONT_CSS: Record<ReaderSettings['fontFamily'], string> = {
  system:
    "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif",
  serif: "'Songti SC', 'SimSun', 'Noto Serif SC', serif",
  kai: "'Kaiti SC', 'KaiTi', 'STKaiti', serif",
}
