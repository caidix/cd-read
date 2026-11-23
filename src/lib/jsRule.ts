/**
 * Legado @js 规则安全执行封装（危险 API 唯一入口）
 *
 * 背景：书源规则（来自用户导入的 JSON 配置）允许 @js: 片段动态生成 URL / 提取字段。
 * 这是书源生态的既有能力，必须执行用户提供的 JS 片段。
 *
 * 安全边界：
 * - 仅在本函数内使用 `new Function`，全项目其余位置禁止直接调用（sop-check 会校验）。
 * - code 来自用户主动导入的书源配置，用户对该来源负责；不执行远程未验证脚本。
 * - 沙箱参数显式白名单注入（document / baseUrl / key / page / java / base64 / json / result / url），
 *   不提供 require / process / import 等 Node 或模块能力。
 * - 调用方必须 try/catch 兜底，失败返回空串而非抛错中断解析。
 *
 * 本文件已在 sop.config.json 的 colorAllowPatterns 之外的「危险 API 例外」登记豁免。
 */

/** 注入 @js 执行环境的白名单参数名 */
const ALLOWED_PARAMS = [
  'document',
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

type AllowedParam = (typeof ALLOWED_PARAMS)[number]

/**
 * 执行一段 Legado @js 规则代码
 * @param code 用户书源中的 JS 片段
 * @param scope 注入到执行环境的变量（键必须属于白名单）
 * @returns 执行结果的字符串形式；异常或空值返回空串
 */
export function runJsRule(code: string, scope: Partial<Record<AllowedParam, unknown>>): string {
  const entries = Object.entries(scope).filter(([k]) =>
    (ALLOWED_PARAMS as readonly string[]).includes(k),
  )
  const params = entries.map(([k]) => k)
  const values = entries.map(([, v]) => v)
  try {
    const fn = new Function(...params, code)
    const out = fn(...values)
    return out == null ? '' : String(out)
  } catch {
    return ''
  }
}
