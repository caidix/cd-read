import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localForageStorage } from '@/lib/storage'
import type { Annotation } from '@/types'

interface AnnotationState {
  annotations: Annotation[]
  add: (a: Omit<Annotation, 'id' | 'createdAt'>) => Annotation
  remove: (id: string) => void
  update: (id: string, patch: Partial<Annotation>) => void
  byBook: (bookId: string) => Annotation[]
}

const uid = () => `an_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`

export const useAnnotationStore = create<AnnotationState>()(
  persist(
    (set, get) => ({
      annotations: [],
      add: (a) => {
        const an: Annotation = { ...a, id: uid(), createdAt: Date.now() }
        set((s) => ({ annotations: [an, ...s.annotations] }))
        return an
      },
      remove: (id) =>
        set((s) => ({ annotations: s.annotations.filter((x) => x.id !== id) })),
      update: (id, patch) =>
        set((s) => ({
          annotations: s.annotations.map((x) =>
            x.id === id ? { ...x, ...patch } : x,
          ),
        })),
      byBook: (bookId) => get().annotations.filter((x) => x.bookId === bookId),
    }),
    { name: 'annotation-store', storage: localForageStorage },
  ),
)
