import yaml from 'js-yaml'
import JSON5 from 'json5'
import type { SourceConfig } from '@/types'

/**
 * 书源配置编解码
 * 支持 JSON5 / YAML 导入与 YAML 导出，便于用户分享与备份书源。
 */

const REQUIRED = ['id', 'name', 'type', 'baseUrl', 'search', 'catalog', 'content']

export function parseSourceConfig(text: string): SourceConfig {
  const trimmed = text.trim()
  let raw: unknown
  try {
    raw =
      trimmed.startsWith('{') || trimmed.startsWith('[')
        ? JSON5.parse(trimmed)
        : yaml.load(trimmed)
  } catch {
    throw new Error('解析失败：不是合法的 JSON / YAML 配置')
  }
  return validateSource(raw)
}

function validateSource(raw: unknown): SourceConfig {
  if (!raw || typeof raw !== 'object') throw new Error('配置格式错误：应为对象')
  const obj = raw as Record<string, unknown>
  for (const k of REQUIRED) {
    if (!(k in obj)) throw new Error(`缺少必填字段：${k}`)
  }
  if (obj.type !== 'novel' && obj.type !== 'video') {
    throw new Error('type 必须是 novel 或 video')
  }
  const search = obj.search as Record<string, unknown>
  const catalog = obj.catalog as Record<string, unknown>
  const content = obj.content as Record<string, unknown>
  if (!search.url) throw new Error('search.url 必填')
  // 嵌套关键字段缺失会导致解析引擎运行期崩溃，提前校验
  if (!search.listItem) throw new Error('search.listItem 必填')
  if (!catalog.listItem) throw new Error('catalog.listItem 必填')
  if (!content.content) throw new Error('content.content 必填')

  // 补全默认值，避免下游使用时出现 undefined
  const source = raw as SourceConfig
  source.enabled = source.enabled ?? true
  source.charset = source.charset ?? 'utf-8'
  return source
}

export function serializeSource(source: SourceConfig): string {
  return yaml.dump(source, { indent: 2, lineWidth: 120 })
}
