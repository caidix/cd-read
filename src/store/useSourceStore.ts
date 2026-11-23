import { create } from 'zustand'
import type { StoreApi } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'
import { fetchHtml } from '@/lib/fetcher'
import { warn } from '@/lib/logger'
import { parseSourceConfigs } from '@/services/sourceCodec'
import { mergeSources } from '@/lib/sourceMerge'
import { toast } from '@/components/Toast'
import type { SourceConfig } from '@/types'
import { builtinSources } from '@/config/sources'

/** 内置示例源 id（用于兼容升级前已持久化、尚未带 builtin 标记的旧数据） */
const BUILTIN_IDS = new Set(builtinSources.map((s) => s.id))
/** 是否内置示例源：新数据看 builtin 标记，旧数据看 id 命中 */
const isBuiltin = (s: SourceConfig): boolean => s.builtin === true || BUILTIN_IDS.has(s.id)
/** 移除全部内置示例源；返回是否实际删除了内容 */
const purgeBuiltinSources = (
  set: StoreApi<SourceState>['setState'],
  get: StoreApi<SourceState>['getState'],
): boolean => {
  if (!get().sources.some((s) => isBuiltin(s))) return false
  set((s) => ({ sources: s.sources.filter((x) => !isBuiltin(x)) }))
  return true
}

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
  /** 一键清空：移除全部用户导入源与订阅，重置回内置示例源 */
  clearAllSources: () => void
}

export const useSourceStore = create<SourceState>()(
  persist(
    (set, get) => ({
      // 首次启动以内置模板种子；之后以持久化数据为准
      sources: builtinSources,
      subscriptions: [],

      addSource: (source) => {
        set((s) => ({ sources: [...s.sources, source] }))
        // 导入真实（非示例）单源后，清理内置示例源
        if (!isBuiltin(source)) purgeBuiltinSources(set, get)
      },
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
        let lastErr = ''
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
            lastErr = e instanceof Error ? e.message : String(e)
            warn(`[subscription] 刷新失败 ${sub.url}:`, e)
          }
        }
        if (ok === 0) {
          // 全部失败：抛出真实原因，便于用户定位（CORS / 链接失效 / 格式错误）
          const msg = lastErr ? `订阅同步失败：${lastErr}` : '订阅同步失败，请检查链接或网络'
          throw new Error(msg)
        }
        const purged = purgeBuiltinSources(set, get)
        const base =
          ok < subs.length ? `已同步 ${ok}/${subs.length}，部分订阅失败` : '订阅已刷新'
        toast(purged ? `${base}，已移除内置示例源` : base)
      },

      clearAllSources: () =>
        set({ sources: [...builtinSources], subscriptions: [] }),

      importSources: (text) => {
        const list = parseSourceConfigs(text)
        if (list.length === 0) {
          toast('未识别到有效书源')
          return
        }
        set((s) => ({ sources: mergeSources(s.sources, list) }))
        // 仅当本次导入包含真实（非示例）源时，清理内置示例源；
        // 若只导入了示例源（如「加载示例」演示按钮），则保留不删。
        const importedReal = list.some((s) => !isBuiltin(s))
        if (importedReal) {
          const purged = purgeBuiltinSources(set, get)
          toast(`已合并 ${list.length} 个书源${purged ? '，已移除内置示例源' : ''}`)
        } else {
          toast(`已加载 ${list.length} 个示例源（演示）`)
        }
      },
    }),
    {
      name: 'source-store',
      storage: localForageStorage,
    },
  ),
)
