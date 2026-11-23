import { decodeEntities } from '@/lib/utils'

/** 内联 resolveUrl：避免与 parser 形成循环依赖（parser 会 import 本模块） */
function resolveUrl(url: string, base: string): string {
  if (!url) return url
  try {
    return new URL(url, base).href
  } catch {
    return url
  }
}

/**
 * HTML 正文 → cd-read 富文本的统一转换
 *
 * 供内置 CSS 引擎（parser.parseContent）与 Legado 引擎（legadoContentToRichText）共用，
 * 避免一处修 bug（如图片懒加载属性、标题层级）另一处漏改导致阅读体验漂移。
 *
 * 转换规则：
 * - h1 丢弃（阅读页顶部已有章节标题）；h2–h6 转 `#` 标记行
 * - img 转 `![[IMG:url]]` 标记，支持 src/data-src/data-original/data-lazy-src
 * - br / p / div / li / tr 闭合标签转换行，其余标签剥离
 * - HTML 实体解码
 * - 段落按空行合并（mergeBlank）或仅压缩多余空行
 */
export interface HtmlToTextOptions {
  /** 段落分隔符（默认 '\n\n'） */
  paragraph?: string
  /** 是否合并空行（split/trim/filter/join），默认 true */
  mergeBlank?: boolean
}

export function htmlToReaderText(
  html: string,
  pageUrl: string,
  options: HtmlToTextOptions = {},
): string {
  const { paragraph = '\n\n', mergeBlank = true } = options
  let raw = html

  // 标题：h1 丢弃（避免与章节标题重复），h2–h6 转层级标记
  raw = raw.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, lvl, inner) => {
    const level = parseInt(lvl, 10)
    if (level === 1) return ''
    const text = inner.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    if (!text) return ''
    return `\n\n${'#'.repeat(level)} ${text}\n\n`
  })

  // 图片：转纯文本标记，按需解析为绝对地址
  raw = raw.replace(/<img\b([^>]*?)\/?>/gi, (_, attrs: string) => {
    const pick = (n: string) => {
      const m =
        attrs.match(new RegExp(`\\b${n}="([^"]+)"`, 'i')) ||
        attrs.match(new RegExp(`\\b${n}='([^']+)'`, 'i'))
      return m?.[1]
    }
    const src = pick('src') || pick('data-src') || pick('data-original') || pick('data-lazy-src')
    if (!src) return ''
    return `\n\n![[IMG:${resolveUrl(src, pageUrl)}]]\n\n`
  })

  // 块级闭合标签 / br 转换行，剥离其余标签
  raw = raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
  raw = decodeEntities(raw)

  if (mergeBlank) {
    raw = raw
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean)
      .join(paragraph)
  } else {
    raw = raw.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n')
  }
  return raw.trim()
}
