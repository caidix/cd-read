import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'
import type { LocalChapter } from '@/types'

interface LocalBookState {
  /** bookId -> 章节列表（离线存储） */
  byId: Record<string, LocalChapter[]>
  addLocalBook: (id: string, chapters: LocalChapter[]) => void
  getChapters: (id: string) => LocalChapter[]
  /** 移出书架时按 bookId 删除本地章节数据，释放离线存储 */
  removeLocalBook: (id: string) => void
}

export const useLocalBookStore = create<LocalBookState>()(
  persist(
    (set, get) => ({
      byId: {},
      addLocalBook: (id, chapters) =>
        set((s) => ({ byId: { ...s.byId, [id]: chapters } })),
      getChapters: (id) => get().byId[id] ?? [],
      removeLocalBook: (id) =>
        set((s) => {
          if (!s.byId[id]) return s
          const next = { ...s.byId }
          delete next[id]
          return { byId: next }
        }),
    }),
    { name: 'local-book-store', storage: localForageStorage },
  ),
)
