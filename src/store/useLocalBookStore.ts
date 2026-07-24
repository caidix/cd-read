import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'
import type { LocalChapter } from '@/types'

interface LocalBookState {
  /** bookId -> 章节列表（离线存储） */
  byId: Record<string, LocalChapter[]>
  addLocalBook: (id: string, chapters: LocalChapter[]) => void
  getChapters: (id: string) => LocalChapter[]
}

export const useLocalBookStore = create<LocalBookState>()(
  persist(
    (set, get) => ({
      byId: {},
      addLocalBook: (id, chapters) =>
        set((s) => ({ byId: { ...s.byId, [id]: chapters } })),
      getChapters: (id) => get().byId[id] ?? [],
    }),
    { name: 'local-book-store', storage: localForageStorage },
  ),
)
