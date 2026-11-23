/**
 * 统一日志出口
 *
 * 项目铁律「无 console 残留」指禁止随手 console.log 调试；
 * 书源解析失败等**有意降级提示**统一走本模块，便于集中管控与审计。
 * 调用方禁止直接使用 console.*；仅本文件允许调用（已在 sop.config.json 登记例外）。
 */

/** 降级/异常提示：书源解析失败、规则不支持等可恢复场景 */
export function warn(...args: unknown[]): void {
  console.warn(...args)
}

/** 信息提示：仅开发调试需要，生产构建可按需关闭 */
export function info(...args: unknown[]): void {
  console.info(...args)
}
