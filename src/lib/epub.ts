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

/** Uint8Array → base64（跨浏览器/Node，避免大数组爆栈） */
function u8ToBase64(u8: Uint8Array): string {
  let bin = ''
  const chunk = 0x8000
  for (let i = 0; i < u8.length; i += chunk) {
    bin += String.fromCharCode(...u8.subarray(i, i + chunk))
  }
  if (typeof btoa === 'function') return btoa(bin)
  const B = (globalThis as unknown as {
    Buffer?: { from(s: string, e: string): { toString(e: string): string } }
  }).Buffer
  if (B) return B.from(bin, 'binary').toString('base64')
  throw new Error('base64 编码不可用')
}

/** 将相对路径（含 ../）合并到基准目录并归一化（小写，用于 epub 内图片定位） */
function normalizePath(dir: string, rel: string): string {
  const parts = (dir ? dir.split('/') : []).concat(rel.split('/'))
  const out: string[] = []
  for (const p of parts) {
    if (p === '' || p === '.') continue
    if (p === '..') out.pop()
    else out.push(p)
  }
  return out.join('/').toLowerCase()
}

const IMG_EXT = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i
const IMG_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  avif: 'image/avif',
}
/** epub 内图片单张体积上限，避免 base64 内联撑爆离线存储 */
const IMG_MAX_BYTES = 1_500_000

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

/**
 * 将 XHTML 正文转为保留标题层级的纯文本。
 * - 块级标签（p/div/li/blockquote…）转为段落分隔，<br> 转换行；
 * - 标题 h2–h6 转为行内标记（`#`.repeat(level) + 文本），阅读页据此渲染为标题；
 * - h1 若与章节标题相同则跳过（避免与阅读页顶部章节标题重复），否则降级为 `##`；
 * - 内联标签（b/i/a/span…）剥离后保留文本，实体解码。
 * 不依赖 DOMParser，Node / WebView 均可运行。
 */
function htmlToRichText(
  html: string,
  chapterTitle?: string,
  resolveImg?: (src: string) => string | undefined,
): string {
  let body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? html

  // 0) 图片：转换为纯文本图片标记 ![[IMG:dataURI]]（epub 内联），不依赖 <img> 标签
  body = body.replace(/<img\b([^>]*?)\/?>/gi, (_, attrs: string) => {
    const srcM = attrs.match(/\bsrc="([^"]+)"/i) || attrs.match(/\bsrc='([^']+)'/i)
    const src = srcM?.[1]
    if (!src) return ''
    const uri = resolveImg?.(src)
    if (!uri) return ''
    return `\n\n![[IMG:${uri}]]\n\n`
  })

  // 1) 标题：生成独立的 # 标记行
  body = body.replace(/<h([1-6])([^>]*)>([\s\S]*?)<\/h\1>/gi, (_, lvl, _a, inner) => {
    const level = parseInt(lvl, 10)
    const text = stripTags(inner).replace(/\s+/g, ' ').trim()
    if (!text) return ''
    if (level === 1) {
      const same =
        chapterTitle != null && text.replace(/\s+/g, '') === chapterTitle.replace(/\s+/g, '')
      if (same) return '' // 章节标题已在阅读页顶部展示，避免重复
    }
    const mark = '#'.repeat(level === 1 ? 2 : level)
    return `\n\n${mark} ${text}\n\n`
  })

  // 2) 块级容器 → 段落分隔；<br>/<hr> → 换行
  body = body.replace(/<\/(p|div|li|blockquote|tr|section|article|dd|dt)>/gi, '\n\n')
  body = body.replace(/<(br|hr)\b[^>]*\/?>/gi, '\n')

  // 3) 剥离其余内联标签（保留已生成的 # 标记与换行）
  body = body
    .replace(/<(script|style|noscript|head)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')

  // 4) 解码实体 + 归一化空白（保留段落间的空行作为分隔）
  return decodeEntities(body)
    .replace(/[ \t]+/g, ' ')
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+|\n+$/g, '')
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
  /** EPUB3 导航文档 href（manifest 中 properties="nav"） */
  navHref?: string
  /** EPUB2 NCX 目录 href（spine 的 toc 属性指向的 manifest 项） */
  ncxHref?: string
}

function parseOpf(xml: string): OpfInfo {
  const title = firstGroup(xml, /<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i)
  const creator = firstGroup(xml, /<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i)

  const manifest: Record<string, string> = {}
  let navHref: string | undefined
  let ncxHref: string | undefined
  const itemRe = /<item\b([^>]*?)\/?>/gi
  let im: RegExpExecArray | null
  while ((im = itemRe.exec(xml))) {
    const attrs = im[1]
    const idM = attrs.match(/\bid="([^"]+)"/i)
    const hrefM = attrs.match(/\bhref="([^"]+)"/i)
    const mediaM = attrs.match(/\bmedia-type="([^"]+)"/i)
    const propsM = attrs.match(/\bproperties="([^"]+)"/i)
    if (idM && hrefM) {
      // 仅收录内容文档（xhtml/html），跳过图片/css/nav
      const mt = (mediaM?.[1] ?? '').toLowerCase()
      const isDoc = /xhtml|html/.test(mt) || /\.x?html?$/.test(hrefM[1])
      if (isDoc) {
        manifest[idM[1]] = hrefM[1]
        // EPUB3：properties 含 nav 的文档即目录
        if (propsM && /\bnav\b/.test(propsM[1])) navHref = hrefM[1]
      }
    }
  }

  const spine: string[] = []
  const spineTag = xml.match(/<spine\b([^>]*?)>/i)
  const tocId = spineTag?.[1]?.match(/\btoc="([^"]+)"/i)?.[1]
  if (tocId && manifest[tocId]) ncxHref = manifest[tocId]
  const refRe = /<itemref\b([^>]*?)\/?>/gi
  let rm: RegExpExecArray | null
  while ((rm = refRe.exec(xml))) {
    const idrefM = rm[1].match(/\bidref="([^"]+)"/i)
    if (idrefM && manifest[idrefM[1]]) spine.push(manifest[idrefM[1]])
  }

  // 兜底：无 spine 时按 manifest 内容文档顺序
  if (spine.length === 0) spine.push(...Object.values(manifest))

  return { title, creator, spine, navHref, ncxHref }
}

/** 解析 EPUB3 导航文档中的目录（<nav epub:type="toc"> 内的 <a href> 文本） */
function parseNavToc(xhtml: string): { href: string; title: string }[] {
  const tocBlock =
    xhtml.match(/<nav\b[^>]*\bepub:type="toc"[^>]*>([\s\S]*?)<\/nav>/i) ??
    xhtml.match(/<nav\b[^>]*\btype="toc"[^>]*>([\s\S]*?)<\/nav>/i)
  const inner = tocBlock ? tocBlock[1] : ''
  const out: { href: string; title: string }[] = []
  const aRe = /<a\b[^>]*?\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi
  let am: RegExpExecArray | null
  while ((am = aRe.exec(inner))) {
    const href = am[1]
    const title = stripTags(am[2]).replace(/\s+/g, ' ').trim()
    if (href && title) out.push({ href, title })
  }
  return out
}

/** 解析 EPUB2 NCX 目录（<navMap><navPoint><text> + <content src>） */
function parseNcxToc(xml: string): { href: string; title: string }[] {
  const out: { href: string; title: string }[] = []
  const npRe = /<navPoint\b([\s\S]*?)<\/navPoint>/gi
  let nm: RegExpExecArray | null
  while ((nm = npRe.exec(xml))) {
    const block = nm[1]
    const text = block.match(/<text>([\s\S]*?)<\/text>/i)?.[1]
    const src = block.match(/<content\b[^>]*\bsrc="([^"]+)"/i)?.[1]
    if (src && text) {
      const title = stripTags(text).replace(/\s+/g, ' ').trim()
      if (title) out.push({ href: src, title })
    }
  }
  return out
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

  // 解析导航目录（EPUB3 nav 或 EPUB2 ncx），用于校正章节标题（优先于正文 h1）
  const tocEntries: { href: string; title: string }[] = []
  if (opf.navHref) {
    const nk = resolveEntry(keys, opf.navHref, base)
    if (nk) tocEntries.push(...parseNavToc(strFromU8(entries[nk])))
  }
  if (opf.ncxHref && tocEntries.length === 0) {
    const ck = resolveEntry(keys, opf.ncxHref, base)
    if (ck) tocEntries.push(...parseNcxToc(strFromU8(entries[ck])))
  }
  // 标题映射：归一化 href（去 anchor）→ 目录标题（一章多锚点时取首个）
  const titleMap = new Map<string, string>()
  for (const e of tocEntries) {
    const key = norm(cleanHref(e.href))
    if (key && !titleMap.has(key)) titleMap.set(key, e.title)
  }

  // 收集 epub 内图片为 dataURI（相对 zip 根路径 → dataURI），供 <img> 内联
  const allImages = new Map<string, string>()
  for (const k of keys) {
    if (!IMG_EXT.test(k)) continue
    const ext = k.split('.').pop()?.toLowerCase() ?? ''
    const mime = IMG_MIME[ext] ?? 'image/png'
    const u8 = entries[k]
    if (u8.length > IMG_MAX_BYTES) continue
    allImages.set(norm(k), `data:${mime};base64,${u8ToBase64(u8)}`)
  }

  const chapters: LocalChapter[] = []
  opf.spine.forEach((href, i) => {
    const key = resolveEntry(keys, href, base)
    if (!key) return
    const xhtml = strFromU8(entries[key])
    const xhtmlZipPath = norm(key)
    const xhtmlDir = dirOf(xhtmlZipPath)
    const resolveImg = (src: string): string | undefined => {
      if (/^(data:|https?:|blob:)/i.test(src)) return src
      return allImages.get(normalizePath(xhtmlDir, src))
    }
    // 优先用目录标题（nav/NCX）→ 回退正文 h1 → 兜底序号
    const navTitle =
      titleMap.get(xhtmlZipPath) || titleMap.get(norm(xhtmlZipPath.split('/').pop() ?? ''))
    const title =
      navTitle ||
      extractTitle(xhtml) ||
      (opf.title ? `${opf.title} · 第${i + 1}章` : `第${i + 1}章`)
    const text = htmlToRichText(xhtml, title, resolveImg)
    if (!text) return
    chapters.push({ index: i, title, content: text })
  })

  if (chapters.length === 0) throw new Error('epub 未解析出任何章节')
  return chapters
}
