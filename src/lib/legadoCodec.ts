import JSON5 from 'json5'
import type { SourceConfig } from '@/types'
import type { LegadoSource } from '@/types/legado'
import { hashString } from '@/lib/utils'

/**
 * Legado（阅读 App）书源编解码
 * 把 Legado 书源 JSON 转为 cd-read 的 SourceConfig(engine:'legado')，
 * 规则原文保留在 legado 字段，运行时由 legadoRule 求值。
 *
 * 注意：本模块只做「格式识别 + 结构转换」，不内置任何指向具体站点的书源；
 * 书源由用户自行粘贴 / 订阅导入，合规责任在导入者。
 */

/** 判断一段文本是否为 Legado 书源（而非 cd-read 的 YAML/JSON 源） */
export function isLegadoFormat(text: string): boolean {
  const t = text.trim()
  if (!t.startsWith('{') && !t.startsWith('[')) return false
  let raw: unknown
  try {
    raw = JSON5.parse(t)
  } catch {
    return false
  }
  const arr = normalizeRawList(raw)
  if (arr.length === 0) return false
  // Legado 源特征：含 bookSourceUrl + (ruleSearch | ruleContent | ruleToc)
  return arr.some(
    (o) =>
      !!o &&
      typeof o === 'object' &&
      'bookSourceUrl' in o &&
      ('ruleSearch' in o || 'ruleContent' in o || 'ruleToc' in o),
  )
}

/** 兼容数组 / {bookSourceList} / {sourceList} / {data} / {list} 等多种包装 */
function normalizeRawList(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>
    for (const k of ['bookSourceList', 'sourceList', 'data', 'list']) {
      if (Array.isArray(o[k])) return o[k] as unknown[]
    }
  }
  return raw ? [raw] : []
}

/** 解析 header（Legado 中为 JSON 字符串）为请求头对象 */
function parseHeader(header?: string): Record<string, string> | undefined {
  if (!header) return undefined
  try {
    const obj = JSON.parse(header)
    if (obj && typeof obj === 'object') {
      const out: Record<string, string> = {}
      for (const [k, v] of Object.entries(obj)) out[k] = String(v)
      return out
    }
  } catch {
    /* header 非法时降级为空，不阻断导入 */
  }
  return undefined
}

/** 把单个 Legado 源对象转为 cd-read SourceConfig */
function convertOne(raw: Record<string, unknown>): SourceConfig {
  const name = (raw.bookSourceName as string) || '未命名书源'
  const baseUrl = (raw.bookSourceUrl as string) || ''
  const id = `legado-${hashString(`${name}|${baseUrl}`)}`

  const legado: LegadoSource = {
    bookSourceName: name,
    bookSourceUrl: baseUrl,
    searchUrl: raw.searchUrl as string | undefined,
    ruleSearch: raw.ruleSearch as Record<string, string> | undefined,
    ruleBookInfo: raw.ruleBookInfo as Record<string, string> | undefined,
    ruleToc: raw.ruleToc as Record<string, string> | undefined,
    ruleContent: raw.ruleContent as string | undefined,
    ruleNextContentUrl: raw.ruleNextContentUrl as string | undefined,
    header: raw.header as string | undefined,
    bookSourceType: raw.bookSourceType as number | undefined,
    bookSourceComment: raw.bookSourceComment as string | undefined,
  }

  // 收集全链路规则，检测不支持 / @js 规则，供 UI 提示
  const allRules = [
    legado.searchUrl,
    ...Object.values(legado.ruleSearch ?? {}),
    ...Object.values(legado.ruleToc ?? {}),
    legado.ruleContent,
    legado.ruleNextContentUrl,
    ...Object.values(legado.ruleBookInfo ?? {}),
  ]
    .filter(Boolean)
    .map((s) => String(s).trim())
  legado.hasJs = allRules.some((r) => r.startsWith('@js:'))
  // 全链路支持：ruleSearch / ruleToc / ruleContent / ruleNextTocUrl / ruleNextContentUrl
  // 中的 @json: 已支持；仅 @xpath: 以及 ruleBookInfo 中的 @json: 仍标记「暂不支持」。
  // 注：Legado POST 搜索（searchUrl 含 ",{...}"）已支持，不再影响 hasUnsupported 判定。
  const bookInfoRules = Object.values(legado.ruleBookInfo ?? {})
    .filter(Boolean)
    .map((s) => String(s).trim())
  legado.hasUnsupported =
    allRules.some((r) => r.startsWith('@xpath:')) ||
    bookInfoRules.some((r) => r.startsWith('@json:'))

  // engine 路由走 legado；以下 search/catalog/content 仅为满足 SourceConfig 类型，
  // 实际执行时不会被使用。
  return {
    id,
    name,
    type: 'novel',
    enabled: false, // 默认禁用，需用户显式启用，避免误抓
    baseUrl,
    search: { url: baseUrl || 'about:blank', listItem: 'x', fields: {} },
    catalog: { listItem: 'x', fields: {} },
    content: { content: 'x' },
    engine: 'legado',
    legado,
    headers: parseHeader(legado.header),
    charset: 'utf-8',
    order: 500,
  }
}

/** 解析 Legado 书源文本（单对象 / 数组 / 包装对象），返回 cd-read SourceConfig 列表 */
export function parseLegadoSources(text: string): SourceConfig[] {
  const t = text.trim()
  let raw: unknown
  try {
    raw = JSON5.parse(t)
  } catch {
    throw new Error('解析失败：不是合法的 Legado 书源 JSON')
  }
  const list = normalizeRawList(raw).filter(
    (o): o is Record<string, unknown> =>
      !!o &&
      typeof o === 'object' &&
      typeof (o as Record<string, unknown>).bookSourceUrl === 'string' &&
      ('ruleSearch' in o || 'ruleContent' in o || 'ruleToc' in o),
  )
  if (list.length === 0) {
    throw new Error(
      '未识别到合法的 Legado 书源（需含 bookSourceUrl 与 ruleSearch/ruleContent/ruleToc）',
    )
  }
  return list.map(convertOne)
}

/**
 * 兼容 re-export：isLegadoPostSearch 的实体定义在 legadoRule（搜索链路求值层），
 * 但「书源格式识别」职责归属本模块，故在此统一对外暴露，避免调用方分散依赖。
 */
export { isLegadoPostSearch } from '@/lib/legadoRule'
