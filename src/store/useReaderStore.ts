import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'
import type { ReaderSettings } from '@/types'

const DEFAULT_SETTINGS: ReaderSettings = {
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
      update: (patch) => {
        // 亮度镜像写 localStorage，供 index.html 首屏脚本同步设置遮罩（防夜间首帧全亮）
        if (patch.brightness !== undefined) {
          try {
            localStorage.setItem('cdread-brightness', String(patch.brightness))
          } catch {
            /* 忽略隐私模式下的写入异常 */
          }
        }
        set(patch)
      },
      reset: () => {
        try {
          localStorage.setItem('cdread-brightness', String(DEFAULT_SETTINGS.brightness))
        } catch {
          /* 忽略 */
        }
        set(DEFAULT_SETTINGS)
      },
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
