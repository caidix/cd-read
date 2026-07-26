import { unzipSync, strFromU8 } from 'fflate'
import type { LocalChapter } from '@/types/book'

/**
 * 解析 EPUB 文件为章节列表。
 * EPUB 本质是 ZIP 压缩包：META-INF/container.xml 指向 OPF，
 * OPF 的 <manifest> 描述资源、<spine> 给出阅读顺序，
 * spine 引用的 XHTML 即为正文。这里用正则提取，不依赖 DOMParser，
 * 以便在 Node 环境也能直接单测（WebView 同样可用）。
 */

function cleanHref(href: string): string {
  return decodeURIComponent(href.split('#')[0])
}

function norm(p: string): string {
  return p.replace(/^\.?\//, '').replace(/\\/g, '/').toLowerCase()
}

/** 在 zip 条目 key 列表中按 epub 相对路径定位（容错大小写 / 编码） */
function resolveEntry(keys: string[], href: string, baseDir = ''): string | undefined {
  const target = cleanHref(href)
  const candidates = [
    norm(baseDir ? `${baseDir}/${target}` : target),
    norm(target),
  ]
  for (const c of candidates) {
    const hit = keys.find((k) => norm(k) === c)
    if (hit) return hit
  }
  // 宽松：仅匹配末段文件名
  const tail = target.split('/').pop()
  if (tail) {
    const lt = tail.toLowerCase()
    const hit = keys.find((k) => {
      const n = norm(k)
      return n.endsWith('/' + lt) || n === lt
    })
    if (hit) return hit
  }
  return undefined
}

function dirOf(path: string): string {
  const i = path.lastIndexOf('/')
  return i >= 0 ? path.slice(0, i) : ''
}

function firstGroup(xml: string, re: RegExp): string {
  const m = xml.match(re)
  return (m?.[1] ?? '').replace(/\s+/g, ' ').trim()
}

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/gi, (_, d) => String.fromCodePoint(parseInt(d, 10)))
}

function stripTags(s: string): string {
  return decodeEntities(
    s
      .replace(/<(script|style|noscript|head)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim()
}

function htmlToText(html: string): string {
  const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? html
  return stripTags(body)
    .replace(/\r?\n\s*\r?\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function extractTitle(xhtml: string): string {
  const h = xhtml.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i)
  if (h) {
    const t = stripTags(h[1])
    if (t) return t
  }
  const t = xhtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  if (t) {
    const tt = stripTags(t[1])
    if (tt) return tt
  }
  return ''
}

function parseContainer(xml: string): string | undefined {
  return xml.match(/full-path="([^"]+)"/i)?.[1]
}

interface OpfInfo {
  title: string
  creator: string
  spine: string[] // 阅读顺序的 href 列表（相对 OPF）
}

function parseOpf(xml: string): OpfInfo {
  const title = firstGroup(xml, /<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i)
  const creator = firstGroup(xml, /<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i)

  const manifest: Record<string, string> = {}
  const itemRe = /<item\b([^>]*?)\/?>/gi
  let im: RegExpExecArray | null
  while ((im = itemRe.exec(xml))) {
    const attrs = im[1]
    const idM = attrs.match(/\bid="([^"]+)"/i)
    const hrefM = attrs.match(/\bhref="([^"]+)"/i)
    const mediaM = attrs.match(/\bmedia-type="([^"]+)"/i)
    if (idM && hrefM) {
      // 仅收录内容文档（xhtml/html），跳过图片/css/nav
      const mt = (mediaM?.[1] ?? '').toLowerCase()
      const isDoc = /xhtml|html/.test(mt) || /\.x?html?$/.test(hrefM[1])
      if (isDoc) manifest[idM[1]] = hrefM[1]
    }
  }

  const spine: string[] = []
  const refRe = /<itemref\b([^>]*?)\/?>/gi
  let rm: RegExpExecArray | null
  while ((rm = refRe.exec(xml))) {
    const idrefM = rm[1].match(/\bidref="([^"]+)"/i)
    if (idrefM && manifest[idrefM[1]]) spine.push(manifest[idrefM[1]])
  }

  // 兜底：无 spine 时按 manifest 内容文档顺序
  if (spine.length === 0) spine.push(...Object.values(manifest))

  return { title, creator, spine }
}

export async function parseEpub(file: File): Promise<LocalChapter[]> {
  const u8 = new Uint8Array(await file.arrayBuffer())
  const entries = unzipSync(u8)
  const keys = Object.keys(entries)

  const containerKey = keys.find((k) => /meta-inf\/container\.xml$/i.test(k))
  if (!containerKey) throw new Error('无效的 epub：缺少 META-INF/container.xml')
  const opfRel = parseContainer(strFromU8(entries[containerKey]))
  if (!opfRel) throw new Error('无效的 epub：找不到 OPF 路径')

  const opfKey = resolveEntry(keys, opfRel)
  if (!opfKey) throw new Error('无效的 epub：找不到 OPF 文件')

  const opf = parseOpf(strFromU8(entries[opfKey]))
  const base = dirOf(opfKey)

  const chapters: LocalChapter[] = []
  opf.spine.forEach((href, i) => {
    const key = resolveEntry(keys, href, base)
    if (!key) return
    const xhtml = strFromU8(entries[key])
    const text = htmlToText(xhtml)
    if (!text) return
    const title =
      extractTitle(xhtml) || (opf.title ? `${opf.title} · 第${i + 1}章` : `第${i + 1}章`)
    chapters.push({ index: i, title, content: text })
  })

  if (chapters.length === 0) throw new Error('epub 未解析出任何章节')
  return chapters
}
