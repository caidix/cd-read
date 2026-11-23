import { debounce as lodashDebounce, throttle as lodashThrottle } from 'lodash'

/** className 拼接（过滤假值） */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

/** 同步字符串哈希（稳定 id 生成，djb2） */
export function hashString(str: string): string {
  let h = 5381
  for (let i = 0; i < str.length; i++) {
    h = (h * 33) ^ str.charCodeAt(i)
  }
  return (h >>> 0).toString(36)
}

/** 书籍全局唯一 id */
export function buildBookId(sourceId: string, bookUrl: string): string {
  return hashString(`${sourceId}|${bookUrl}`)
}

export const debounce = lodashDebounce
export const throttle = lodashThrottle

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** 字节数可读化 */
export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(i ? 1 : 0)} ${units[i]}`
}

/** 安全码点转换：越界/非法码点（书源恶意数据）原样保留，避免 RangeError 中断解析 */
function fromCodePointOrOriginal(hex: string, raw: string, radix: number): string {
  const cp = parseInt(hex, radix)
  if (!Number.isFinite(cp) || cp < 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
    return raw
  }
  return String.fromCodePoint(cp)
}

/** 安全解码 HTML 实体（统一实现：epub / 网络书源共用） */
export function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (raw, h) => fromCodePointOrOriginal(h, raw, 16))
    .replace(/&#(\d+);/gi, (raw, d) => fromCodePointOrOriginal(d, raw, 10))
}

/** 规范化书名：去标点空白，便于跨源匹配 */
export function normalizeTitle(s: string): string {
  return (s || '')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase()
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
