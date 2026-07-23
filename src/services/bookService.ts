import { fetchHtml } from '@/lib/fetcher'
import { parseList, parseContent, parseNextPage } from '@/lib/parser'
import { getCachedChapter, setCachedChapter, getCachedCatalog, setCachedCatalog } from '@/lib/storage'
import { buildBookId } from '@/lib/utils'
import type { SourceConfig, BookSearchItem, ChapterItem } from '@/types'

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

/**
 * 多书源并发搜索
 * 每个启用的小说源独立请求，单源失败不影响整体，结果聚合返回。
 */
export async function searchBooks(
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
      console.warn(`[search] 书源「${src.name}」失败:`, e)
      return []
    }
  })
  const results = await Promise.all(tasks)
  return results.flat()
}

/** 获取目录（章节列表），优先命中本地缓存以支持离线阅读 */
export async function getCatalog(
  source: SourceConfig,
  bookUrl: string,
): Promise<ChapterItem[]> {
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
