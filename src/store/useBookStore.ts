import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'
import type { BookSearchItem, BookShelfItem, LocalChapter } from '@/types'
import { buildBookId } from '@/lib/utils'

interface BookState {
  books: BookShelfItem[]
  addBook: (item: BookSearchItem, sourceName: string) => BookShelfItem
  /** 本地导入：以 local 源加入书架（章节存 useLocalBookStore） */
  addLocalBook: (
    id: string,
    title: string,
    author: string | undefined,
    chapters: LocalChapter[],
  ) => BookShelfItem
  removeBook: (id: string) => void
  updateProgress: (id: string, chapter: number, position: number) => void
  updateMeta: (id: string, patch: Partial<BookShelfItem>) => void
  getBook: (id: string) => BookShelfItem | undefined
}

export const useBookStore = create<BookState>()(
  persist(
    (set, get) => ({
      books: [],
      addBook: (item, sourceName) => {
        const id = buildBookId(item.sourceId, item.bookUrl)
        const existing = get().books.find((b) => b.id === id)
        if (existing) return existing

        const now = Date.now()
        const book: BookShelfItem = {
          id,
          sourceId: item.sourceId,
          sourceName,
          bookUrl: item.bookUrl,
          title: item.title,
          author: item.author,
          cover: item.cover,
          intro: item.intro,
          latest: item.latest,
          lastReadChapter: 0,
          lastReadPosition: 0,
          updatedAt: now,
          createdAt: now,
        }
        set((s) => ({ books: [book, ...s.books] }))
        return book
      },
      removeBook: (id) => set((s) => ({ books: s.books.filter((b) => b.id !== id) })),
      updateProgress: (id, chapter, position) =>
        set((s) => ({
          books: s.books.map((b) =>
            b.id === id
              ? {
                  ...b,
                  lastReadChapter: chapter,
                  lastReadPosition: position,
                  updatedAt: Date.now(),
                }
              : b,
          ),
        })),
      updateMeta: (id, patch) =>
        set((s) => ({
          books: s.books.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        })),
      getBook: (id) => get().books.find((b) => b.id === id),
      addLocalBook: (id, title, author, chapters) => {
        if (get().books.some((b) => b.id === id)) {
          return get().books.find((b) => b.id === id)!
        }
        const now = Date.now()
        const book: BookShelfItem = {
          id,
          sourceId: 'local',
          sourceName: '本地导入',
          bookUrl: `local://${id}`,
          title,
          author,
          latest: '',
          lastReadChapter: 0,
          lastReadPosition: 0,
          totalChapters: chapters.length,
          cachedAll: true,
          updatedAt: now,
          createdAt: now,
        }
        set((s) => ({ books: [book, ...s.books] }))
        return book
      },
    }),
    {
      name: 'book-store',
      storage: localForageStorage,
    },
  ),
)
