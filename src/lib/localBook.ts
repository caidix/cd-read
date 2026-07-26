import type { LocalChapter } from '@/types'

/** 识别章节标题：第X章 / Chapter N */
const CHAPTER_RE =
  /^\s*(?:第\s*[0-9零一二三四五六七八九十百千两]+\s*章)|(?:Chapter\s+\d+)/i

/**
 * 解析本地 txt 文本为章节列表。
 * 以空行分段；单行且形似「第X章」的段落作为新章标题，其余归入正文。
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
      buf.push(para)
    }
  }
  flush()

  if (chapters.length === 0) {
    chapters.push({ index: 0, title: '正文', content: text })
  }
  return chapters
}

/** 读取本地文件并解析（默认 UTF-8；epub 走专用解析器） */
export async function parseLocalFile(file: File): Promise<LocalChapter[]> {
  if (/\.epub$/i.test(file.name)) {
    const { parseEpub } = await import('./epub')
    return parseEpub(file)
  }
  const text = await file.text()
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
