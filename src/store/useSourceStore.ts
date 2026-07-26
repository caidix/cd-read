import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'
import { fetchHtml } from '@/lib/fetcher'
import { parseSourceConfigs } from '@/services/sourceCodec'
import { mergeSources } from '@/lib/sourceMerge'
import { toast } from '@/components/Toast'
import type { SourceConfig } from '@/types'
import { builtinSources } from '@/config/sources'

/** 书源订阅：粘贴一个书源仓库 URL（JSON / YAML 数组），一键拉取并合并 */
export interface SourceSubscription {
  url: string
  updatedAt: number
}

interface SourceState {
  sources: SourceConfig[]
  subscriptions: SourceSubscription[]
  addSource: (source: SourceConfig) => void
  updateSource: (id: string, patch: Partial<SourceConfig>) => void
  removeSource: (id: string) => void
  toggleSource: (id: string) => void
  getSource: (id: string) => SourceConfig | undefined
  /** 新增订阅（去重）并立即拉取一次 */
  addSubscription: (url: string) => Promise<void>
  removeSubscription: (url: string) => void
  /** 刷新全部订阅：拉取 URL → 解析 → 按 id 合并（保留已存在的启用状态） */
  refreshSubscriptions: () => Promise<void>
  /** 直接合并一段书源文本（示例 / 批量粘贴），不触发网络 */
  importSources: (text: string) => void
}

export const useSourceStore = create<SourceState>()(
  persist(
    (set, get) => ({
      // 首次启动以内置模板种子；之后以持久化数据为准
      sources: builtinSources,
      subscriptions: [],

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

      addSubscription: async (url) => {
        const u = url.trim()
        if (!u) return
        const exists = get().subscriptions.some((x) => x.url === u)
        if (!exists) {
          set((s) => ({ subscriptions: [...s.subscriptions, { url: u, updatedAt: 0 }] }))
        }
        await get().refreshSubscriptions()
      },

      removeSubscription: (url) =>
        set((s) => ({
          subscriptions: s.subscriptions.filter((x) => x.url !== url),
        })),

      refreshSubscriptions: async () => {
        const subs = get().subscriptions
        if (subs.length === 0) return
        let ok = 0
        for (const sub of subs) {
          try {
            const text = await fetchHtml(sub.url)
            const list = parseSourceConfigs(text)
            set((s) => ({
              sources: mergeSources(s.sources, list),
              subscriptions: s.subscriptions.map((x) =>
                x.url === sub.url ? { ...x, updatedAt: Date.now() } : x,
              ),
            }))
            ok += 1
          } catch (e) {
            console.warn(`[subscription] 刷新失败 ${sub.url}:`, e)
          }
        }
        if (ok === 0) toast('订阅同步失败，请检查链接或网络')
        else if (ok < subs.length) toast(`已同步 ${ok}/${subs.length}，部分订阅失败`)
        else toast('订阅已刷新')
      },

      importSources: (text) => {
        const list = parseSourceConfigs(text)
        set((s) => ({ sources: mergeSources(s.sources, list) }))
        toast(`已合并 ${list.length} 个书源`)
      },
    }),
    {
      name: 'source-store',
      storage: localForageStorage,
    },
  ),
)
