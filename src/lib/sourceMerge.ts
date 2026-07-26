import type { SourceConfig } from '@/types'

/**
 * 合并书源：按 id 去重。
 * - 已存在的项：保留用户当前设置的 enabled（启用状态不被订阅刷新覆盖），但规则以 incoming 为准
 * - 新增项：直接加入
 * 用于「订阅刷新」与「示例/批量导入」两条路径，保证行为一致。
 */
export function mergeSources(
  existing: SourceConfig[],
  incoming: SourceConfig[],
): SourceConfig[] {
  const map = new Map(existing.map((x) => [x.id, x]))
  for (const item of incoming) {
    const prev = map.get(item.id)
    map.set(item.id, prev ? { ...item, enabled: prev.enabled } : item)
  }
  return Array.from(map.values())
}
