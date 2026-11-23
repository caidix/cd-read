export const TTS_RATES = [1, 1.5, 2, 0.5]

export type DrawerTab = 'toc' | 'bookmark' | 'note'

/** 按句切分（中文 / 英文 / 换行） */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[。！？!?\n])/)
    .map((s) => s.trim())
    .filter(Boolean)
}

/** 正则特殊字符转义 */
export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 秒 → m:ss */
export function formatSleep(s: number): string {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${sec.toString().padStart(2, '0')}`
}

/** 识别带 # 标记的标题块（epub/md 解析产物），返回层级与文本 */
export function parseBlockHeading(p: string): { level: number; text: string } | null {
  const m = p.match(/^(#{1,6})\s+(.+?)\s*$/)
  if (m && p.length <= 120) return { level: m[1].length, text: m[2] }
  return null
}

/** 场景分隔符：*** / --- / ___ / ~~~ / ※※※ / ••• 等（单行重复字符 ≥3） */
export function isSeparator(p: string): boolean {
  const t = p.trim().replace(/\s+/g, '')
  if (t.length < 3) return false
  const ch = t[0]
  if ('*_-~•·※='.includes(ch)) {
    return t.split('').every((c) => c === ch)
  }
  return false
}

/** 搜索结果前后文摘要 */
export function makeSnippet(content: string, pos: number, len: number) {
  const start = Math.max(0, pos - 12)
  const before = (start > 0 ? '…' : '') + content.slice(start, pos)
  const match = content.slice(pos, pos + len)
  const after = content.slice(pos + len, pos + len + 20) + (pos + len + 20 < content.length ? '…' : '')
  return { before, match, after }
}
