import { fetchHtml } from '@/lib/fetcher'
import {
  getCachedChapter,
  setCachedChapter,
  getCachedCatalog,
  setCachedCatalog,
} from '@/lib/storage'
import { buildBookId, normalizeTitle } from '@/lib/utils'
import { resolveUrl } from '@/lib/parser'
import {
  evalRule,
  evalList,
  makeCtx,
  makeJsonCtx,
  legadoContentToRichText,
  getContentContainerHtml,
  parseLegadoPostSearch,
  buildPostSearchData,
} from '@/lib/legadoRule'
import type { SourceConfig, BookSearchItem, ChapterItem } from '@/types'

/**
 * Legado 书源执行层
 * 与内置 css 引擎并列：当 SourceConfig.engine==='legado' 时，bookService 路由到此模块。
 * 仅做「按规则抓取 + 解析」，不内置任何书源数据。
 * 支持 Legado 搜索 / 目录 / 正文的 GET(HTML) 与 POST(JSON) 全链路。
 */

function fetchOpts(source: SourceConfig) {
  return { userAgent: source.userAgent, headers: source.headers, charset: source.charset }
}

/** 构造搜索 URL：支持 {{key}} {{page}} 模板，以及 @js: 动态生成（最佳努力） */
function buildSearchUrl(searchUrl: string, keyword: string, page: number): string {
  const v = searchUrl.trim()
  if (v.startsWith('@js:')) {
    try {
      const fn = new Function('key', 'page', v.slice(4))
      const out = fn(keyword, page)
      return out ? String(out) : ''
    } catch (e) {
      console.warn('[legado] @js searchUrl 执行失败:', e)
      return ''
    }
  }
  return v
    .replace(/\{\{key\}\}/g, encodeURIComponent(keyword))
    .replace(/\{\{page\}\}/g, String(page))
    .replace(/\{\{author\}\}/g, encodeURIComponent(keyword))
    .replace(/\{\{name\}\}/g, encodeURIComponent(keyword))
}

/**
 * 通用抓取封装：统一处理「GET(HTML) / POST(JSON)」两种源。
 * - 若 rawUrl 携带 Legado `,{"method":"POST",...}` 配置，则按 POST 发送并附带 JSON/表单数据；
 * - 否则按普通 GET 抓取；
 * 返回原始文本，并尽力解析为 JSON 树（isJson 为真时 json 可用）。
 */
async function legadoFetch(
  rawUrl: string,
  source: SourceConfig,
  keyword?: string,
  page?: number,
): Promise<{ text: string; isJson: boolean; json: unknown }> {
  const post = source.legado ? parseLegadoPostSearch(rawUrl) : null
  if (post) {
    const realUrl = buildSearchUrl(post.url, keyword ?? '', page ?? 1)
    const { data, charset, contentType } = buildPostSearchData(post, keyword ?? '', page ?? 1)
    const text = await fetchHtml(realUrl, {
      ...fetchOpts(source),
      method: 'POST',
      data,
      charset,
      headers: { ...(source.headers || {}), 'Content-Type': contentType },
    })
    return parseJsonResult(text)
  }
  const text = await fetchHtml(rawUrl, fetchOpts(source))
  return parseJsonResult(text)
}

/** 把响应文本尽力解析为 JSON；失败则视为非 JSON 文本 */
function parseJsonResult(text: string): { text: string; isJson: boolean; json: unknown } {
  try {
    return { text, isJson: true, json: JSON.parse(text) }
  } catch {
    return { text, isJson: false, json: undefined }
  }
}

/** 把一条 Legado 搜索行的字段映射为 BookSearchItem */
function rowToSearchItem(
  row: Record<string, string>,
  src: SourceConfig,
  url: string,
): BookSearchItem {
  return {
    sourceId: src.id,
    sourceName: src.name,
    bookUrl: resolveUrl(row.bookUrl || '', url),
    title: row.name || '',
    author: row.author || undefined,
    cover: row.coverUrl ? resolveUrl(row.coverUrl, url) : undefined,
    intro: row.intro || undefined,
    latest: row.lastChapter || undefined,
    status: row.kind || undefined,
  }
}

/** Legado 搜索 */
export async function legadoSearchBooks(
  keyword: string,
  sources: SourceConfig[],
): Promise<BookSearchItem[]> {
  const active = sources.filter(
    (s) => s.engine === 'legado' && s.enabled && s.legado?.searchUrl && s.legado?.ruleSearch?.bookList,
  )
  const tasks = active.map(async (src): Promise<BookSearchItem[]> => {
    const lg = src.legado!
    try {
      let rows: Record<string, string>[] = []
      const post = src.legado ? parseLegadoPostSearch(lg.searchUrl!) : null
      if (post) {
        // POST/JSON 搜索：发 POST 请求并解析 JSON 响应为上下文
        const { json, isJson } = await legadoFetch(lg.searchUrl!, src, keyword, 1)
        if (isJson && json != null) {
          const ctx = makeJsonCtx(json, lg.searchUrl!, src.baseUrl)
          rows = evalList(lg.ruleSearch!.bookList, lg.ruleSearch!, ctx)
        }
      } else {
        // 普通 GET/HTML 搜索：维持既有行为
        const url = buildSearchUrl(lg.searchUrl!, keyword, 1)
        if (!url) return []
        const html = await fetchHtml(url, fetchOpts(src))
        const ctx = makeCtx(html, url, src.baseUrl)
        rows = evalList(lg.ruleSearch!.bookList, lg.ruleSearch!, ctx)
      }
      const realUrl = post ? post.url : buildSearchUrl(lg.searchUrl!, keyword, 1)
      return rows
        .map((r) => rowToSearchItem(r, src, realUrl))
        .filter((b) => b.bookUrl && b.title)
    } catch (e) {
      console.warn(`[legado search] 书源「${src.name}」解析失败，已跳过:`, e)
      return []
    }
  })
  return (await Promise.all(tasks)).flat()
}

/** Legado 获取目录（含 nextTocUrl 分页，最多 6 页） */
export async function legadoGetCatalog(
  source: SourceConfig,
  bookUrl: string,
): Promise<ChapterItem[]> {
  const lg = source.legado!
  const bookId = buildBookId(source.id, bookUrl)
  const cached = await getCachedCatalog(bookId)
  if (cached && cached.length) return cached

  const rule = lg.ruleToc
  if (!rule?.chapterList) return []

  let url = bookUrl
  const list: ChapterItem[] = []
  let guard = 0
  while (url && guard < 6) {
    // 通用抓取：JSON 源走 makeJsonCtx，HTML 源走 makeCtx（含 nextTocUrl / chapterList 的 @json: 支持）
    const { text, isJson, json } = await legadoFetch(url, source)
    const ctx = isJson && json != null ? makeJsonCtx(json, url, source.baseUrl) : makeCtx(text, url, source.baseUrl)
    const rows = evalList(rule.chapterList, rule, ctx)
    for (const r of rows) {
      const title = r.chapterName || `第${list.length + 1}章`
      const curl = resolveUrl(r.chapterUrl || url, url)
      list.push({ index: list.length, title, url: curl })
    }
    const next = rule.nextTocUrl ? evalRule(rule.nextTocUrl, ctx) : ''
    url = next ? resolveUrl(next, url) : ''
    guard++
    if (list.length && !next) break
  }
  if (list.length) await setCachedCatalog(bookId, list)
  return list
}

/** Legado 获取章节正文（含 nextContentUrl 分页，最多 6 页） */
export async function legadoGetChapterContent(
  source: SourceConfig,
  bookId: string,
  chapter: ChapterItem,
): Promise<string> {
  const lg = source.legado!
  const cached = await getCachedChapter(bookId, chapter.index)
  if (cached) return cached

  const rule = lg.ruleContent || ''
  let url = chapter.url
  let text = ''
  let guard = 0
  while (url && guard < 6) {
    // 通用抓取：JSON 源走 makeJsonCtx，HTML 源走 makeCtx
    const { text: pageText, isJson, json } = await legadoFetch(url, source)
    const ctx = isJson && json != null ? makeJsonCtx(json, url, source.baseUrl) : makeCtx(pageText, url, source.baseUrl)
    let part = ''
    if (rule.trim().startsWith('@js:')) {
      // @js：浏览器 / WebView 运行时求值（JSON 上下文下无 DOM，自然降级为 ''）
      part = evalRule(rule, ctx)
    } else if (rule.trim().startsWith('@json:')) {
      // @json：直出正文字符串，不走 HTML 富文本路径
      part = evalRule(rule, ctx)
    } else if (rule.trim()) {
      // CSS 选择器：取容器 HTML 再转 cd-read 富文本
      const container = getContentContainerHtml(rule, ctx)
      part = container ? legadoContentToRichText(container, url) : ''
    }
    text += (text ? '\n\n' : '') + part
    const next = lg.ruleNextContentUrl ? evalRule(lg.ruleNextContentUrl, ctx) : ''
    url = next ? resolveUrl(next, url) : ''
    guard++
    if (!next) break
  }
  await setCachedChapter(bookId, chapter.index, text)
  return text
}

/** Legado 批量缓存（复用上面的目录/正文，带进度回调） */
export async function legadoCacheBook(
  source: SourceConfig,
  bookUrl: string,
  bookId: string,
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  const catalog = await legadoGetCatalog(source, bookUrl)
  let done = 0
  for (const ch of catalog) {
    await legadoGetChapterContent(source, bookId, ch)
    done += 1
    onProgress?.(done, catalog.length)
  }
  return catalog.length
}

/** Legado 检查更新（重新拉目录，返回章节数） */
export async function legadoCheckBookUpdate(
  source: SourceConfig,
  bookUrl: string,
): Promise<number> {
  const list = await legadoGetCatalog(source, bookUrl)
  return list.length
}

/** Legado 跨源匹配（用搜索逻辑在单源内搜索书名，按相似度过滤） */
export async function legadoFindAltSources(
  title: string,
  sources: SourceConfig[],
  excludeSourceId: string,
): Promise<BookSearchItem[]> {
  const target = normalizeTitle(title)
  if (!target) return []
  const active = sources.filter(
    (s) =>
      s.engine === 'legado' &&
      s.enabled &&
      s.id !== excludeSourceId &&
      s.legado?.searchUrl &&
      s.legado?.ruleSearch?.bookList,
  )
  const tasks = active.map(async (src): Promise<BookSearchItem[]> => {
    const lg = src.legado!
    try {
      let rows: Record<string, string>[] = []
      const post = src.legado ? parseLegadoPostSearch(lg.searchUrl!) : null
      if (post) {
        const { json, isJson } = await legadoFetch(lg.searchUrl!, src, title, 1)
        if (isJson && json != null) {
          const ctx = makeJsonCtx(json, lg.searchUrl!, src.baseUrl)
          rows = evalList(lg.ruleSearch!.bookList, lg.ruleSearch!, ctx)
        }
      } else {
        const url = buildSearchUrl(lg.searchUrl!, title, 1)
        if (!url) return []
        const html = await fetchHtml(url, fetchOpts(src))
        const ctx = makeCtx(html, url, src.baseUrl)
        rows = evalList(lg.ruleSearch!.bookList, lg.ruleSearch!, ctx)
      }
      const realUrl = post ? post.url : buildSearchUrl(lg.searchUrl!, title, 1)
      return rows
        .map((r) => rowToSearchItem(r, src, realUrl))
        .filter((b) => {
          if (!b.bookUrl || !b.title) return false
          const n = normalizeTitle(b.title)
          if (!n) return false
          return n.includes(target) || target.includes(n)
        })
    } catch (e) {
      console.warn(`[legado alt] 书源「${src.name}」解析失败，已跳过:`, e)
      return []
    }
  })
  const merged = (await Promise.all(tasks)).flat()
  const seen = new Set<string>()
  return merged.filter((b) => {
    const k = `${b.sourceId}::${b.bookUrl}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}
