import { fetchHtml } from '@/lib/fetcher'
import { parseList, parseContent, parseNextPage } from '@/lib/parser'
import { getCachedChapter, setCachedChapter, getCachedCatalog, setCachedCatalog } from '@/lib/storage'
import { buildBookId, normalizeTitle } from '@/lib/utils'
import { warn } from '@/lib/logger'
import type { SourceConfig, BookSearchItem, ChapterItem } from '@/types'
import {
  legadoSearchBooks,
  legadoGetCatalog,
  legadoGetChapterContent,
  legadoFindAltSources,
} from './legadoBookService'

/** 占位符替换：{keyword} {page} {bookUrl} */
function fillTemplate(url: string, vars: Record<string, string | number>): string {
  return url.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))
}

function fetchOpts(source: SourceConfig) {
  return {
    userAgent: source.userAgent,
    headers: source.headers,
    charset: source.charset,
  }
}

/** 内置 CSS 引擎：多书源并发搜索 */
async function searchBooksCss(
  keyword: string,
  sources: SourceConfig[],
): Promise<BookSearchItem[]> {
  const active = sources.filter((s) => s.enabled && s.type === 'novel')
  const tasks = active.map(async (src): Promise<BookSearchItem[]> => {
    try {
      const page = src.search.pageStart ?? 1
      const url = fillTemplate(src.search.url, {
        keyword: encodeURIComponent(keyword),
        page,
      })
      const html = await fetchHtml(url, fetchOpts(src))
      const rows = parseList(html, src.search, url)
      return rows
        .map((r) => ({
          sourceId: src.id,
          sourceName: src.name,
          bookUrl: r.bookUrl,
          title: r.title,
          author: r.author,
          cover: r.cover,
          intro: r.intro,
          latest: r.latest,
        }))
        .filter((b) => b.bookUrl && b.title)
    } catch (e) {
      warn(`[search] 书源「${src.name}」失败:`, e)
      return []
    }
  })
  const results = await Promise.all(tasks)
  return results.flat()
}

/**
 * 多书源并发搜索（CSS 引擎 + Legado 引擎统一入口）
 * 每个启用的小说源独立请求，单源失败不影响整体，结果聚合返回。
 */
export async function searchBooks(
  keyword: string,
  sources: SourceConfig[],
): Promise<BookSearchItem[]> {
  const css = sources.filter((s) => s.engine !== 'legado')
  const legado = sources.filter((s) => s.engine === 'legado')
  const [cssRes, legadoRes] = await Promise.all([
    searchBooksCss(keyword, css),
    legadoSearchBooks(keyword, legado),
  ])
  return [...cssRes, ...legadoRes]
}

/** 获取目录（章节列表），优先命中本地缓存以支持离线阅读 */
export async function getCatalog(
  source: SourceConfig,
  bookUrl: string,
): Promise<ChapterItem[]> {
  if (source.engine === 'legado') return legadoGetCatalog(source, bookUrl)

  const bookId = buildBookId(source.id, bookUrl)
  const cached = await getCachedCatalog(bookId)
  if (cached && cached.length) return cached

  const html = await fetchHtml(bookUrl, fetchOpts(source))
  const rows = parseList(html, source.catalog, bookUrl)
  const list = rows.map((r, i) => ({
    index: i,
    title: r.title || `第${i + 1}章`,
    url: r.url || bookUrl,
  }))
  if (list.length) await setCachedCatalog(bookId, list)
  return list
}

/**
 * 获取章节正文（带本地缓存）
 * - 命中缓存直接返回，实现离线阅读
 * - 支持分页正文自动拼接
 */
export async function getChapterContent(
  source: SourceConfig,
  bookId: string,
  chapter: ChapterItem,
): Promise<string> {
  if (source.engine === 'legado') return legadoGetChapterContent(source, bookId, chapter)

  const cached = await getCachedChapter(bookId, chapter.index)
  if (cached) return cached

  const opts = fetchOpts(source)
  let html = await fetchHtml(chapter.url, opts)
  let text = parseContent(html, source.content, chapter.url)

  // 分页正文拼接（最多 5 页，防死循环）
  if (source.content.nextPage) {
    let next = parseNextPage(html, source.content.nextPage, chapter.url)
    let guard = 0
    while (next && guard < 5) {
      const nh = await fetchHtml(next, opts)
      text += '\n\n' + parseContent(nh, source.content, next)
      next = parseNextPage(nh, source.content.nextPage, next)
      guard++
    }
  }

  await setCachedChapter(bookId, chapter.index, text)
  return text
}

/** 规范化书名：去标点空白，便于跨源匹配（实现见 @/lib/utils） */
export { normalizeTitle }

/**
 * 批量缓存整本书：拉取目录后逐章获取正文（写入本地缓存）。
 * onProgress(done, total) 用于 UI 进度展示；返回总章节数。
 */
export async function cacheBook(
  source: SourceConfig,
  bookUrl: string,
  bookId: string,
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  const catalog = await getCatalog(source, bookUrl)
  let done = 0
  for (const ch of catalog) {
    await getChapterContent(source, bookId, ch)
    done += 1
    onProgress?.(done, catalog.length)
  }
  return catalog.length
}

/**
 * 检查书籍是否有新章节：重新拉取目录并返回最新章节数。
 * 调用方对比 BookShelfItem.totalChapters 判定是否有更新。
 */
export async function checkBookUpdate(
  source: SourceConfig,
  bookUrl: string,
): Promise<number> {
  const list = await getCatalog(source, bookUrl)
  return list.length
}

/**
 * 跨书源匹配同书：用书名在所有启用小说源搜索，按书名相似度过滤。
 * 排除当前源（excludeSourceId），返回可换源候选。
 */
export async function findAltSources(
  title: string,
  sources: SourceConfig[],
  excludeSourceId: string,
): Promise<BookSearchItem[]> {
  const target = normalizeTitle(title)
  if (!target) return []

  const active = sources.filter(
    (s) => s.enabled && s.type === 'novel' && s.id !== excludeSourceId,
  )
  const tasks = active.map(async (src): Promise<BookSearchItem[]> => {
    if (src.engine === 'legado') return legadoFindAltSources(title, [src], excludeSourceId)

    try {
      const url = fillTemplate(src.search.url, {
        keyword: encodeURIComponent(title),
        page: src.search.pageStart ?? 1,
      })
      const html = await fetchHtml(url, fetchOpts(src))
      const rows = parseList(html, src.search, url)
      return rows
        .map((r) => ({
          sourceId: src.id,
          sourceName: src.name,
          bookUrl: r.bookUrl,
          title: r.title,
          author: r.author,
          cover: r.cover,
          intro: r.intro,
          latest: r.latest,
        }))
        .filter((b) => {
          if (!b.bookUrl || !b.title) return false
          const n = normalizeTitle(b.title)
          if (!n) return false
          return n.includes(target) || target.includes(n)
        })
    } catch (e) {
      warn(`[alt] 书源「${src.name}」匹配失败:`, e)
      return []
    }
  })
  const merged = (await Promise.all(tasks)).flat()
  // 按 bookUrl 去重
  const seen = new Set<string>()
  return merged.filter((b) => {
    const k = `${b.sourceId}::${b.bookUrl}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}
