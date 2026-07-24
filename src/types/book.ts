/** 书籍 / 章节 业务类型 */

/** 搜索结果项（来自某个书源） */
export interface BookSearchItem {
  sourceId: string
  sourceName: string
  /** 源内书籍唯一地址（作为书籍主键的一部分） */
  bookUrl: string
  title: string
  author?: string
  cover?: string
  intro?: string
  latest?: string
  status?: string
}

/** 章节项 */
export interface ChapterItem {
  /** 源内顺序索引（从 0 开始） */
  index: number
  title: string
  url: string
  /** 已缓存的正文（未缓存则为空） */
  content?: string
  /** 是否已缓存 */
  cached?: boolean
}

/** 书架中的书籍（持久化） */
export interface BookShelfItem {
  /** 全局唯一 id = hash(sourceId + bookUrl) */
  id: string
  sourceId: string
  sourceName: string
  bookUrl: string
  title: string
  author?: string
  cover?: string
  intro?: string
  latest?: string
  totalChapters?: number
  /** 最后阅读章节 index */
  lastReadChapter: number
  /** 最后阅读位置（0-1 的阅读百分比） */
  lastReadPosition: number
  /** 是否缓存了全部章节 */
  cachedAll?: boolean
  updatedAt: number
  createdAt: number
}

/** 书签 */
export interface Bookmark {
  id: string
  bookId: string
  chapterIndex: number
  chapterTitle: string
  excerpt?: string
  createdAt: number
}

/** 批注 / 高亮（start/end 为章节纯文本字符偏移） */
export interface Annotation {
  id: string
  bookId: string
  chapterIndex: number
  start: number
  end: number
  text: string
  note?: string
  type: 'primary' | 'mint'
  createdAt: number
}

/** 本地导入书籍的章节（离线存储于 localForage） */
export interface LocalChapter {
  index: number
  title: string
  content: string
}
