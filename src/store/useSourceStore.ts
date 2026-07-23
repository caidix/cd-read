import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'
import type { SourceConfig } from '@/types'
import { builtinSources } from '@/config/sources'

interface SourceState {
  sources: SourceConfig[]
  addSource: (source: SourceConfig) => void
  updateSource: (id: string, patch: Partial<SourceConfig>) => void
  removeSource: (id: string) => void
  toggleSource: (id: string) => void
  getSource: (id: string) => SourceConfig | undefined
}

export const useSourceStore = create<SourceState>()(
  persist(
    (set, get) => ({
      // 首次启动以内置模板种子；之后以持久化数据为准
      sources: builtinSources,
      addSource: (source) =>
        set((s) => ({ sources: [...s.sources, source] })),
      updateSource: (id, patch) =>
        set((s) => ({
          sources: s.sources.map((x) => (x.id === id ? { ...x, ...patch } : x)),
        })),
      removeSource: (id) =>
        set((s) => ({ sources: s.sources.filter((x) => x.id !== id) })),
      toggleSource: (id) =>
        set((s) => ({
          sources: s.sources.map((x) =>
            x.id === id ? { ...x, enabled: !x.enabled } : x,
          ),
        })),
      getSource: (id) => get().sources.find((x) => x.id === id),
    }),
    {
      name: 'source-store',
      storage: localForageStorage,
    },
  ),
)
