import type { LocalChapter } from '@/types'

/** 识别章节标题：第X章 / 第X回 / 第X卷（章回体、卷章体）/ Chapter N */
const CHAPTER_RE =
  /^\s*(?:第\s*[0-9零一二三四五六七八九十百千两]+\s*[章回卷])|(?:Chapter\s+\d+)/i

/**
 * 识别纯文本（非 markdown）中的小节标题，转为 `## 文本` 标记以便阅读页渲染为标题。
 * 仅对独立成行的短句生效，避免误判正文：
 * - 【小标题】
 * - 第X节 / 第X篇 / 第X部 / 第X回(超长回目兜底) / 第X卷(超长兜底)
 * - 数字 / 汉字编号：1. 一、 (1) 等（短句，且不以句末标点结尾）
 * markdown `#` 标题不在此处理，会原样透传给阅读页的标题识别。
 */
function maybeHeading(para: string): string | null {
  const t = para.trim()
  if (!t || t.length > 26) return null
  if (/^【[^】]{1,24}】$/.test(t)) return `## ${t}`
  if (/^第\s*[0-9零一二三四五六七八九十百千两]+\s*[回卷节篇部]/.test(t)) return `## ${t}`
  if (
    /^[0-9零一二三四五六七八九十百千两]+\s*[.、)]\s*\S+$/.test(t) &&
    !/[。！？；：，]$/.test(t)
  )
    return `## ${t}`
  return null
}

/**
 * 解析本地 txt 文本为章节列表。
 * 以空行分段；单行且形似「第X章/回/卷」的段落作为新章标题，其余归入正文。
 * 正文中的结构小标题（【】/第X节/编号）转为 `##` 标记，阅读页渲染为分级标题。
 */
export function parseLocalTxt(text: string): LocalChapter[] {
  const paras = text
    .replace(/\r\n?/g, '\n')
    .split(/\n{1,}/)
    .map((s) => s.trim())
    .filter(Boolean)

  const chapters: LocalChapter[] = []
  let buf: string[] = []
  let title = ''

  const flush = () => {
    if (buf.length === 0 && !title) return
    chapters.push({
      index: chapters.length,
      title: title || `正文 ${chapters.length + 1}`,
      content: buf.join('\n\n'),
    })
    buf = []
    title = ''
  }

  for (const para of paras) {
    if (CHAPTER_RE.test(para) && para.length < 40) {
      flush()
      title = para
    } else {
      const h = maybeHeading(para)
      buf.push(h ?? para)
    }
  }
  flush()

  if (chapters.length === 0) {
    chapters.push({ index: 0, title: '正文', content: text })
  }
  return chapters
}

/** 检测并解码文本：优先 UTF-8（含 BOM），失败则尝试 GBK / BIG5 */
function detectAndDecodeText(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)

  // UTF-8 BOM
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder('utf-8').decode(bytes.subarray(3))
  }

  // 优先尝试 UTF-8（严格模式，异常序列会抛错）
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    /* 不是合法 UTF-8，继续探测 */
  }

  const isReasonable = (text: string) => {
    if (!text) return false
    const replacements = (text.match(/\uFFFD/g) || []).length
    const cjk = (text.match(/[\u4e00-\u9fa5]/g) || []).length
    const ratio = replacements / text.length
    return ratio < 0.01 && cjk > 0
  }

  const gbk = new TextDecoder('gbk', { fatal: false }).decode(bytes)
  if (isReasonable(gbk)) return gbk

  const big5 = new TextDecoder('big5', { fatal: false }).decode(bytes)
  if (isReasonable(big5)) return big5

  // 兜底：GBK（ fatal:false 保证不抛错）
  return gbk
}

/** 读取本地文件并解析（自动探测 UTF-8 / GBK / BIG5；epub 走专用解析器） */
export async function parseLocalFile(file: File): Promise<LocalChapter[]> {
  if (/\.epub$/i.test(file.name)) {
    const { parseEpub } = await import('./epub')
    return parseEpub(file)
  }
  const buf = await file.arrayBuffer()
  const text = detectAndDecodeText(buf)
  return parseLocalTxt(text)
}

/**
 * 以指定编码读取本地文件并解析，用于「通用解析纠错」通道。
 * 解决 txt 以 GBK / GB2312 / BIG5 保存时直接 UTF-8 读取导致的乱码问题。
 * fatal:false 保证解码不抛错，异常字符以 U+FFFD 占位。
 */
export async function parseLocalFileEncoded(
  file: File,
  encoding: string,
): Promise<LocalChapter[]> {
  const buf = await file.arrayBuffer()
  const text = new TextDecoder(encoding, { fatal: false }).decode(buf)
  return parseLocalTxt(text)
}

/** 常见编码清单（用于纠错通道切换） */
export const TEXT_ENCODINGS = ['UTF-8', 'GBK', 'GB2312', 'BIG5'] as const
export type TextEncoding = (typeof TEXT_ENCODINGS)[number]
