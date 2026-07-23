import type { SourceConfig } from '@/types'
import { exampleUtf8Source, exampleGbkSource } from './example'

/**
 * 内置书源列表（种子数据）
 * 仅作为模板，默认 disabled。用户可在「源管理」中：
 *   - 编辑 / 启用这些模板并填入真实站点
 *   - 通过 YAML / JSON 导入自定义书源
 * 严格遵循「多源配置化」：新增站点零代码改动。
 */
export const builtinSources: SourceConfig[] = [exampleUtf8Source, exampleGbkSource]

/** 视频源（预留架构，当前无实现，仅占位类型） */
export const reservedVideoSources: SourceConfig[] = []
