import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'
import type { Bookmark } from '@/types'

interface BookmarkState {
  bookmarks: Bookmark[]
  add: (b: Omit<Bookmark, 'id' | 'createdAt'>) => Bookmark
  remove: (id: string) => void
  byBook: (bookId: string) => Bookmark[]
  has: (bookId: string, chapterIndex: number) => boolean
}

const uid = () => `bm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`

export const useBookmarkStore = create<BookmarkState>()(
  persist(
    (set, get) => ({
      bookmarks: [],
      add: (b) => {
        const bm: Bookmark = { ...b, id: uid(), createdAt: Date.now() }
        set((s) => ({ bookmarks: [bm, ...s.bookmarks] }))
        return bm
      },
      remove: (id) =>
        set((s) => ({ bookmarks: s.bookmarks.filter((x) => x.id !== id) })),
      byBook: (bookId) => get().bookmarks.filter((x) => x.bookId === bookId),
      has: (bookId, chapterIndex) =>
        get().bookmarks.some(
          (x) => x.bookId === bookId && x.chapterIndex === chapterIndex,
        ),
    }),
    { name: 'bookmark-store', storage: localForageStorage },
  ),
)
