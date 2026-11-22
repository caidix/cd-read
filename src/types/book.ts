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
  /** 所属卷标识（解析时按标题正则提取，如「第一卷」；无卷结构则为空） */
  volume?: string
}

/** 书架中的书籍（持久化） */
export interface BookShelfItem {
  /** 全局唯一 id = hash(sourceId + bookUrl)，换源时保持稳定 */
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
  /** 其他可用书源绑定（换源用，避免重复建书） */
  altSources?: AltSource[]
  /** 是否有新章节更新（追更提醒） */
  hasUpdate?: boolean
  /** 上次检查更新的时间戳 */
  lastCheckAt?: number
  /** 最后阅读章节 index */
  lastReadChapter: number
  /** 最后阅读位置（0-1 的阅读百分比） */
  lastReadPosition: number
  /** 是否缓存了全部章节 */
  cachedAll?: boolean
  updatedAt: number
  createdAt: number
}

/** 书源绑定（换源 / 多源匹配的最小单元） */
export interface AltSource {
  sourceId: string
  sourceName: string
  bookUrl: string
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
