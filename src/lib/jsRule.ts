/**
 * Legado @js 规则安全执行封装（危险 API 唯一入口）
 *
 * 背景：书源规则（来自用户导入的 JSON 配置）允许 @js: 片段动态生成 URL / 提取字段。
 * 这是书源生态的既有能力，必须执行用户提供的 JS 片段。
 *
 * 安全边界（最小权限，非真隔离）：
 * - 仅在本函数内使用 `new Function`，全项目其余位置禁止直接调用（sop-check 会校验）。
 * - **全局标识符遮蔽**：`new Function` 的参数列表前置 window/document/fetch 等宿主全局名，
 *   传 undefined 占位，使规则代码内这些标识符不可访问宿主环境。
 * - 函数体以 `"use strict"` 开头：禁用隐式全局、this 不再指向 globalThis。
 * - 注入参数走白名单（ALLOWED_PARAMS），不提供 require / process / import 等模块能力。
 * - 调用方必须 try/catch 兜底，失败返回空串而非抛错中断解析。
 *
 * ⚠️ 这是"参数遮蔽 + 最小权限"，**不是真隔离**（规则代码仍可通过间接途径逃逸，
 * 如已注入对象的方法链）。用户仍需信任所导入的书源；如需真隔离应使用 Worker/iframe。
 * 代价：依赖 document 的 @js 规则会失效（已获用户确认）。
 */

/** 注入 @js 执行环境的白名单参数名（已移除 document：最小权限） */
const ALLOWED_PARAMS = [
  'baseUrl',
  'src',
  'java',
  'base64',
  'json',
  'result',
  'url',
  'key',
  'page',
] as const

/** 遮蔽的宿主全局标识符：作为形参前置，传 undefined 使其在规则代码内不可用 */
const SHADOWED_GLOBALS = [
  'window',
  'document',
  'fetch',
  'XMLHttpRequest',
  'localStorage',
  'sessionStorage',
  'globalThis',
  'self',
  'navigator',
  'location',
  'Function',
] as const

type AllowedParam = (typeof ALLOWED_PARAMS)[number]

/** 执行一段 Legado @js 规则代码 */
export function runJsRule(code: string, scope: Partial<Record<AllowedParam, unknown>>): string {
  const entries = Object.entries(scope).filter(([k]) =>
    (ALLOWED_PARAMS as readonly string[]).includes(k),
  )
  const params = entries.map(([k]) => k)
  const values = entries.map(([, v]) => v)
  try {
    // 前置遮蔽参数 + 严格模式：规则代码内 window/fetch/document 等为 undefined，this 为 undefined
    const fn = new Function(
      ...SHADOWED_GLOBALS,
      ...params,
      '"use strict";\n' + code,
    )
    const out = fn(...SHADOWED_GLOBALS.map(() => undefined), ...values)
    return out == null ? '' : String(out)
  } catch {
    return ''
  }
}
