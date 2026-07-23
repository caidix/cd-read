import localforage from 'localforage'
import { createJSONStorage } from 'zustand/middleware'
import type { ChapterItem } from '@/types'

/**
 * 本地缓存 / 持久化层
 *
 * 分层设计：
 *  - kv：小体量键值（书架元数据、设置、书源配置），供 Zustand persist 使用
 *  - chapters：大容量章节正文缓存（localForage IndexedDB，远超 localStorage 5MB 上限）
 *
 * 原生层（Capacitor）可通过实现下方 SqliteAdapter 接口接入 @capacitor-community/sqlite，
 * 业务层无需改动。
 */

const DB_NAME = 'pure-reader'

export const kvStore = localforage.createInstance({
  name: DB_NAME,
  storeName: 'kv',
  description: '书架 / 设置 / 书源 元数据',
})

export const chapterStore = localforage.createInstance({
  name: DB_NAME,
  storeName: 'chapters',
  description: '章节正文离线缓存',
})

/** 目录（章节列表）离线缓存，关掉网络也能续读 */
export const catalogStore = localforage.createInstance({
  name: DB_NAME,
  storeName: 'catalog',
  description: '目录离线缓存',
})

/** Zustand persist 使用的异步存储（底层为 localForage） */
export const localForageStorage = createJSONStorage(() => ({
  getItem: async (name: string) => {
    const value = await kvStore.getItem<string>(name)
    return value ?? null
  },
  setItem: async (name: string, value: string) => {
    await kvStore.setItem(name, value)
  },
  removeItem: async (name: string) => {
    await kvStore.removeItem(name)
  },
}))

/* ===== 章节缓存读写 ===== */
const chapterKey = (bookId: string, index: number) => `${bookId}#${index}`

export async function getCachedChapter(bookId: string, index: number): Promise<string | null> {
  return (await chapterStore.getItem<string>(chapterKey(bookId, index))) ?? null
}

export async function setCachedChapter(
  bookId: string,
  index: number,
  content: string,
): Promise<void> {
  await chapterStore.setItem(chapterKey(bookId, index), content)
}

export async function removeCachedBook(bookId: string): Promise<void> {
  const keys: string[] = []
  await chapterStore.iterate<string, void>((_value, key) => {
    if (typeof key === 'string' && key.startsWith(`${bookId}#`)) keys.push(key)
  })
  await catalogStore.removeItem(`cat#${bookId}`)
  await Promise.all(keys.map((k) => chapterStore.removeItem(k)))
}

/* ===== 目录缓存读写（离线续读关键） ===== */
const catalogKey = (bookId: string) => `cat#${bookId}`

export async function getCachedCatalog(bookId: string): Promise<ChapterItem[] | null> {
  return (await catalogStore.getItem<ChapterItem[]>(catalogKey(bookId))) ?? null
}

export async function setCachedCatalog(bookId: string, chapters: ChapterItem[]): Promise<void> {
  await catalogStore.setItem(catalogKey(bookId), chapters)
}

export async function getCacheSize(): Promise<number> {
  let bytes = 0
  await chapterStore.iterate<string, void>((value) => {
    if (typeof value === 'string') bytes += value.length * 2
  })
  return bytes
}

export async function clearAllCache(): Promise<void> {
  await chapterStore.clear()
}

/**
 * SQLite 适配器接口（原生层扩展点）
 * Web 构建使用 localForage；原生构建（Capacitor）实现此接口接入 SQLite。
 */
export interface SqliteAdapter {
  init(): Promise<void>
  run(sql: string, params?: unknown[]): Promise<void>
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>
}

/** 估算键值占用（用于设置页展示） */
export async function getKvSize(): Promise<number> {
  let bytes = 0
  await kvStore.iterate<string, void>((value) => {
    if (typeof value === 'string') bytes += value.length * 2
  })
  return bytes
}
