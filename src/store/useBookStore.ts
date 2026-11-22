import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage, removeCachedBook } from '@/lib/storage'
import type { BookSearchItem, BookShelfItem, LocalChapter, AltSource } from '@/types'
import { buildBookId } from '@/lib/utils'
import { useLocalBookStore } from '@/store/useLocalBookStore'
import { useBookmarkStore } from '@/store/useBookmarkStore'
import { useAnnotationStore } from '@/store/useAnnotationStore'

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
  updateProgress: (id: string, chapter: number, position?: number) => void
  updateMeta: (id: string, patch: Partial<BookShelfItem>) => void
  getBook: (id: string) => BookShelfItem | undefined
  /** 换源：切换当前源绑定，旧源入 altSources；清旧源章节缓存避免泄漏 */
  switchSource: (id: string, alt: AltSource) => void
  /** 追加一个可用书源绑定（不切换） */
  addAltSource: (id: string, alt: AltSource) => void
  /** 标记整本已缓存 */
  setCachedAll: (id: string, v: boolean) => void
  /** 追更检查：写入最新章节数，若有新增则置 hasUpdate */
  markUpdate: (id: string, count: number) => void
  /** 清除更新提醒（进入阅读时调用） */
  clearUpdate: (id: string) => void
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
      removeBook: (id) => {
        set((s) => ({ books: s.books.filter((b) => b.id !== id) }))
        // 串联清理关联数据，避免删除书籍后残留缓存 / 本地章节 / 书签 / 批注
        void removeCachedBook(id)
        useLocalBookStore.getState().removeLocalBook(id)
        useBookmarkStore.getState().removeByBook(id)
        useAnnotationStore.getState().removeByBook(id)
      },
      updateProgress: (id, chapter, position) =>
        set((s) => ({
          books: s.books.map((b) =>
            b.id === id
              ? {
                  ...b,
                  lastReadChapter: chapter,
                  ...(position !== undefined ? { lastReadPosition: position } : {}),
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

      switchSource: (id, alt) => {
        const book = get().books.find((b) => b.id === id)
        if (!book) return
        // 若目标源即当前源，无需切换
        if (book.sourceId === alt.sourceId && book.bookUrl === alt.bookUrl) return
        // 将「当前绑定」收进 altSources（去重）
        const cur: AltSource = {
          sourceId: book.sourceId,
          sourceName: book.sourceName,
          bookUrl: book.bookUrl,
        }
        const alts = (book.altSources ?? []).filter(
          (a) => !(a.sourceId === alt.sourceId && a.bookUrl === alt.bookUrl),
        )
        alts.push(cur)
        set((s) => ({
          books: s.books.map((b) =>
            b.id === id
              ? {
                  ...b,
                  sourceId: alt.sourceId,
                  sourceName: alt.sourceName,
                  bookUrl: alt.bookUrl,
                  altSources: alts,
                  totalChapters: undefined,
                  cachedAll: false,
                  hasUpdate: false,
                }
              : b,
          ),
        }))
        // 清掉旧源章节/目录缓存，避免切换到新源后读到旧正文
        void removeCachedBook(id)
      },

      addAltSource: (id, alt) =>
        set((s) => ({
          books: s.books.map((b) => {
            if (b.id !== id) return b
            const exists = (b.altSources ?? []).some(
              (a) => a.sourceId === alt.sourceId && a.bookUrl === alt.bookUrl,
            )
            if (exists) return b
            return { ...b, altSources: [...(b.altSources ?? []), alt] }
          }),
        })),

      setCachedAll: (id, v) =>
        set((s) => ({
          books: s.books.map((b) => (b.id === id ? { ...b, cachedAll: v } : b)),
        })),

      markUpdate: (id, count) =>
        set((s) => ({
          books: s.books.map((b) => {
            if (b.id !== id) return b
            const prev = b.totalChapters ?? 0
            const hasNew = count > prev
            return {
              ...b,
              totalChapters: count,
              hasUpdate: hasNew ? true : b.hasUpdate,
              lastCheckAt: Date.now(),
            }
          }),
        })),

      clearUpdate: (id) =>
        set((s) => ({
          books: s.books.map((b) =>
            b.id === id ? { ...b, hasUpdate: false } : b,
          ),
        })),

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
