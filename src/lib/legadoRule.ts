import { load, type Cheerio, type CheerioAPI } from 'cheerio'
import type { Element } from 'domhandler'
import { decodeEntities } from '@/lib/utils'
import { resolveUrl } from '@/lib/parser'
import type { LegadoSource, PostSearchConfig } from '@/types/legado'

/**
 * Legado 规则求值引擎（子集）
 * 支持：CSS 选择器（text / @attr / #text）、##regex 提取、##regex##replace 替换、
 *       ++ 拼接、@js（浏览器 / WebView 运行时，最佳努力）、
 *       @json:（JSONPath 子集，见 evalJsonPath —— 仅支持 $.key / [n] / ["k"] / ['k']）。
 * 暂不支持：@xpath（检测到会在转换阶段标记 hasUnsupported，求值返回空）。
 *
 * 双轨上下文：DOM 分支用 scope/$；JSON 分支用 json/jsonNode；两者相互独立、互不干扰。
 * 该函数组为纯函数，可单测、零运行时依赖。
 */

export interface RuleCtx {
  $: CheerioAPI
  html: string
  baseUrl: string
  url: string
  /** 列表项 scope：字段求值相对该元素；为空表示相对文档根 */
  scope?: Cheerio<Element> | null
  /** 真实 DOM（浏览器 / WebView），供 @js 使用 */
  doc?: Document | null
  /** JSON 响应树根（响应 JSON.parse 后的对象），JSON 上下文分支使用 */
  json?: unknown
  /** 列表迭代时的当前 JSON 节点，类比 DOM 分支的 scope */
  jsonNode?: unknown
}

/** 通用「万能桩」：可被调用、可取任意属性，均返回空串——用于 @js 里的 java/base64 等 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyStub: any = new Proxy(function () {}, {
  get: () => anyStub,
  apply: () => '',
})

/** 解析选择器后缀 @attr / #text */
function parseSelector(sel: string): { sel: string; attr?: string } {
  if (sel.endsWith('@text') || sel.endsWith('#text')) {
    return { sel: sel.slice(0, -5), attr: undefined }
  }
  const m = sel.match(/^(.*)@([\w-]+)$/)
  if (m) return { sel: m[1], attr: m[2] }
  return { sel, attr: undefined }
}

/** 执行 @js 规则（最佳努力，需浏览器 / WebView 运行时提供 document） */
function runJs(code: string, ctx: RuleCtx): string {
  if (typeof document === 'undefined' && typeof DOMParser === 'undefined') {
    console.warn('[legado] @js 规则需浏览器/WebView 运行时，当前环境无法执行')
    return ''
  }
  let doc: Document | null = ctx.doc ?? null
  if (!doc && typeof DOMParser !== 'undefined') {
    try {
      doc = new DOMParser().parseFromString(ctx.html, 'text/html')
    } catch {
      doc = null
    }
  }
  if (!doc) return ''
  const src = { bookSourceUrl: ctx.baseUrl }
  try {
    const fn = new Function('document', 'baseUrl', 'src', 'java', 'base64', 'json', 'result', 'url', code)
    const out = fn(doc, ctx.baseUrl, src, anyStub, anyStub, JSON, '', ctx.url)
    return out == null ? '' : String(out)
  } catch (e) {
    console.warn('[legado] @js 执行失败:', e)
    return ''
  }
}

/** 把 JSON 取值结果转换为字符串（对齐 cd-read 富文本的 \n\n 段落约定） */
export function jsonValueToText(val: unknown): string {
  if (val === null || val === undefined) return ''
  if (typeof val === 'string') return val
  if (typeof val === 'number') return String(val)
  // Array：按段落空行拼接（数组元素通常为字符串 / 数字）
  if (Array.isArray(val)) return val.join('\n\n')
  return ''
}

/**
 * 手写 JSONPath 子集求值（Legado 官方 `$.xxx` 风格）
 * 支持：根 `$`、`.key`、`[n]`、`["k"]`、`['k']`。
 * 不支持：filter `[@..]`、slice `[a:b]`、递归 `..`、通配 `*`。
 * 路径不命中 / 中途遇到非对象 / 含不支持语法 → 返回 undefined（不抛错）。
 */
export function evalJsonPath(path: string, root: unknown): unknown {
  let p = path.trim()
  // 剥离开头 $（Legado 路径以 $ 根开头，如 $.a.b[0].c）
  p = p.replace(/^\$+/, '')
  if (p === '') return root
  const tokenRe = /\.([^.\[\]"']+)|\[(\d+)\]|\["([^"]*)"\]|\['([^']*)'\]/g
  let cur: unknown = root
  let m: RegExpExecArray | null
  // 锚定解析：每轮必须从当前 pos 精确匹配一个片段；若 exec 返回的 m.index !== pos
  // （说明跳过了字符，例如 `..` 递归下降被拆成从第二个 `.` 起匹配），或 m 为 null，
  // 即存在不支持语法（filter / slice / 递归下降 / 通配 / 末尾多余符号）→ 降级返回 undefined。
  // 注意：不能用 tokenRe.lastIndex 在循环外判定「是否解析完整」，因为 while 退出时
  // 最后一次 exec 会把 lastIndex 重置为 0，会让合法完整路径被误判为未解析完。
  let pos = 0
  while (pos < p.length) {
    tokenRe.lastIndex = pos
    m = tokenRe.exec(p)
    if (m === null || m.index !== pos) return undefined
    if (cur == null || typeof cur !== 'object') return undefined
    if (m[1] !== undefined) {
      // .key
      cur = (cur as Record<string, unknown>)[m[1]]
    } else if (m[2] !== undefined) {
      // [n]
      cur = Array.isArray(cur) ? cur[Number(m[2])] : (cur as Record<string, unknown>)[m[2]]
    } else if (m[3] !== undefined) {
      // ["k"]
      cur = (cur as Record<string, unknown>)[m[3]]
    } else if (m[4] !== undefined) {
      // ['k']
      cur = (cur as Record<string, unknown>)[m[4]]
    } else {
      return undefined
    }
    pos = tokenRe.lastIndex
  }
  return cur
}

/** 求一条规则的值（单值；用于 name/author/bookUrl 等字段） */
export function evalRule(value: string | undefined, ctx: RuleCtx): string {
  const v = (value ?? '').trim()
  if (!v) return ''
  if (v.startsWith('@js:')) return runJs(v.slice(4), ctx)
  if (v.startsWith('@json:')) {
    // JSON 上下文：从 jsonNode（列表项）或 json（根）取值，未命中返回空
    const path = v.slice(6)
    const root = ctx.jsonNode ?? ctx.json
    const val = evalJsonPath(path, root)
    return jsonValueToText(val)
  }
  if (v.startsWith('@xpath:')) {
    console.warn('[legado] 暂不支持 @xpath 规则，返回空')
    return ''
  }
  // ++ 拼接（最佳努力：逐项求值后拼接；纯文本片段在不匹配元素时降级为空）
  if (v.includes('++')) {
    return v.split('++').map((s) => evalRule(s, ctx)).join('')
  }
  // 拆分选择器与正则：sel##regex 或 sel##regex##replace；空选择器表示对整段文本/HTML 应用
  const parts = v.split('##')
  const selPart = parts[0]
  const hasRegex = parts.length >= 2

  let base: string
  let attr: string | undefined
  if (selPart === '') {
    // 无选择器：对整段（HTML）应用正则
    base = ctx.html
  } else {
    const { sel, attr: a } = parseSelector(selPart)
    attr = a
    let $node
    try {
      $node = ctx.scope ? ctx.scope.find(sel) : ctx.$(sel)
    } catch (e) {
      console.warn(`[legado] 选择器解析失败，返回空: "${sel}" —`, e instanceof Error ? e.message : e)
      return ''
    }
    if ($node.length === 0) return ''
    base = attr ? ($node.first().attr(attr) ?? '') : $node.first().text()
  }

  if (hasRegex) {
    const regex = parts[1]
    const replacement = parts.length >= 3 ? parts[2] : undefined
    if (replacement !== undefined) {
      try {
        return base.replace(new RegExp(regex, 'g'), replacement)
      } catch {
        return base
      }
    }
    try {
      const m = new RegExp(regex).exec(base)
      return m ? m[1] ?? m[0] : ''
    } catch {
      return ''
    }
  }
  const trimmed = base.trim()
  // href/src 属性直接解析为绝对地址，书源里拿到的 bookUrl/coverUrl 即可用
  if (attr && (attr === 'href' || attr === 'src' || attr === 'srcset') && trimmed) {
    return resolveUrl(trimmed, ctx.url)
  }
  return trimmed
}

/** 求值列表项（bookList / chapterList），返回每项的字段对象数组 */
export function evalList<T extends string>(
  listSelector: string,
  fieldRules: Record<T, string> | undefined,
  ctx: RuleCtx,
): Array<Record<T, string>> {
  const v = listSelector?.trim() ?? ''
  // 列表级 @json: 容器：从 JSON 数组逐项构造子上下文并求值字段（与 DOM 分支字段处理一致）
  if (v.startsWith('@json:')) {
    const arr = evalJsonPath(v.slice(6), ctx.json)
    if (!Array.isArray(arr)) return []
    const out: Array<Record<T, string>> = []
    for (const item of arr) {
      const childCtx: RuleCtx = { ...ctx, jsonNode: item, scope: null }
      const obj = {} as Record<T, string>
      if (fieldRules) {
        for (const [key, rule] of Object.entries(fieldRules) as [T, string][]) {
          try {
            obj[key] = evalRule(rule, childCtx)
          } catch (e) {
            console.warn(`[legado] 字段规则求值失败，置空: ${key} —`, e instanceof Error ? e.message : e)
            obj[key] = ''
          }
        }
      }
      out.push(obj)
    }
    return out
  }
  // 列表层仍不支持 @js/@xpath 伪协议容器规则（该项解析无意义，直接跳过，不抛堆栈）
  if (v.startsWith('@js:') || v.startsWith('@xpath:')) {
    console.warn(`[legado] 暂不支持列表级 @js/@xpath 容器规则，已跳过: ${v.slice(0, 24)}`)
    return []
  }
  let $nodes
  try {
    $nodes = ctx.scope ? ctx.scope.find(v) : ctx.$(v)
  } catch (e) {
    console.warn(`[legado] 列表选择器解析失败，已跳过: "${v}" —`, e instanceof Error ? e.message : e)
    return []
  }
  const out: Array<Record<T, string>> = []
  $nodes.each((_, el) => {
    const childCtx: RuleCtx = { ...ctx, scope: ctx.$(el) as Cheerio<Element> }
    const obj = {} as Record<T, string>
    if (fieldRules) {
      for (const [key, rule] of Object.entries(fieldRules) as [T, string][]) {
        try {
          obj[key] = evalRule(rule, childCtx)
        } catch (e) {
          console.warn(`[legado] 字段规则求值失败，置空: ${key} —`, e instanceof Error ? e.message : e)
          obj[key] = ''
        }
      }
    }
    out.push(obj)
  })
  return out
}

/** 从 HTML 构建求值上下文 */
export function makeCtx(html: string, url: string, baseUrl: string, doc?: Document | null): RuleCtx {
  return { $: load(html), html, baseUrl, url, scope: null, doc: doc ?? null }
}

/**
 * 从 JSON 响应构建求值上下文（最小侵入：与 makeCtx 并存）。
 * JSON 分支用 json/jsonNode 双轨；$ 用空 cheerio 占位以满足既有类型（不传假 DOM）。
 */
export function makeJsonCtx(json: unknown, url: string, baseUrl: string): RuleCtx {
  return { $: load(''), html: '', baseUrl, url, scope: null, doc: null, json }
}

/**
 * 解析 Legado 的 POST/JSON 搜索语法：searchUrl 在真实地址后跟 ",{...}" 请求配置
 * （如 `https://x.com/search,{"method":"POST","body":"..."}`）。
 * 抠出真实地址，并解析 method/body/charset/content-type/headers；解析失败返回 null。
 */
export function parseLegadoPostSearch(searchUrl: string): PostSearchConfig | null {
  const raw = (searchUrl ?? '').trim()
  const m = raw.match(/,\s*\{/)
  if (!m || m.index === undefined) return null
  const idx = m.index
  const url = raw.slice(0, idx)
  const configStr = raw.slice(idx + 1)
  let parsed: Record<string, unknown>
  try {
    parsed = JSON.parse(configStr)
  } catch {
    return null
  }
  const body = typeof parsed.body === 'string' ? parsed.body : ''
  const charset = typeof parsed.charset === 'string' ? parsed.charset : undefined
  // content-type 兼容：顶层 'content-type' / 'contentType' / headers['content-type']
  let contentType: string | undefined
  if (typeof parsed['content-type'] === 'string') contentType = parsed['content-type']
  else if (typeof parsed.contentType === 'string') contentType = parsed.contentType
  if (!contentType && parsed.headers && typeof parsed.headers === 'object') {
    const h = parsed.headers as Record<string, unknown>
    const ct = h['content-type'] ?? h['Content-Type']
    if (typeof ct === 'string') contentType = ct
  }
  const headers =
    parsed.headers && typeof parsed.headers === 'object'
      ? Object.fromEntries(
          Object.entries(parsed.headers as Record<string, unknown>).map(([k, v]) => [k, String(v)]),
        )
      : undefined
  return { url, method: 'POST', body, charset, contentType, headers }
}

/**
 * 根据 POST 配置与占位符构造 fetcher 所需的请求体形态。
 * D3 判定：显式 content-type 优先；否则 body 以 { / [ 开头 → application/json（data 为对象），
 * 否则 → application/x-www-form-urlencoded（data 为替换占位符后的表单串）。
 */
export function buildPostSearchData(
  cfg: PostSearchConfig,
  keyword: string,
  page: number,
): { data: Record<string, unknown> | string; charset: string; contentType: string } {
  const resolved = cfg.body
    .replace(/@key/g, keyword)
    .replace(/@page/g, String(page))
    .replace(/@author|@name/g, keyword)
  const isJsonBody = resolved.trim().startsWith('{') || resolved.trim().startsWith('[')
  const contentType =
    cfg.contentType ?? (isJsonBody ? 'application/json' : 'application/x-www-form-urlencoded')
  let data: Record<string, unknown> | string
  if (isJsonBody) {
    try {
      data = JSON.parse(resolved)
    } catch {
      data = resolved
    }
  } else {
    data = resolved
  }
  const charset = cfg.charset ?? 'utf-8'
  return { data, charset, contentType }
}

/**
 * 检测 Legado 的 POST/JSON 搜索语法：searchUrl 在真实地址后跟 ",{...}" 请求配置
 * （如 `https://x.com/search,{"method":"POST","body":"..."}`）。
 * 该语法已被搜索 / 目录 / 正文链路支持；此函数仅用于判断是否需要解析 POST 配置。
 */
export function isLegadoPostSearch(searchUrl: string): boolean {
  return /,\s*\{/.test((searchUrl ?? '').trim())
}

/**
 * 把 Legado 正文容器 HTML 转为 cd-read 富文本（与 parser.parseContent 一致的标题/图片/段落处理）。
 * 仅当 ruleContent 为 CSS 选择器时使用；@js / @json 规则直接返回文本，不经过此转换。
 */
export function legadoContentToRichText(containerHtml: string, pageUrl: string): string {
  let raw = containerHtml
  raw = raw.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, lvl, inner) => {
    const level = parseInt(lvl, 10)
    if (level === 1) return ''
    const text = inner.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    if (!text) return ''
    return `\n\n${'#'.repeat(level)} ${text}\n\n`
  })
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
  raw = raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
  raw = decodeEntities(raw)
  raw = raw
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n\n')
  return raw.trim()
}

/** 取正文容器的 HTML（ruleContent 为 CSS 选择器时） */
export function getContentContainerHtml(ruleContent: string, ctx: RuleCtx): string {
  const v = ruleContent.trim()
  const selPart = v.split('##')[0]
  const { sel } = parseSelector(selPart)
  const $node = ctx.scope ? ctx.scope.find(sel) : ctx.$(sel)
  if ($node.length === 0) return ''
  return $node.first().html() ?? ''
}
