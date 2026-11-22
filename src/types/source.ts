/**
 * 书源 / 视频源 配置类型
 * 核心原则：所有小说源、未来视频源，全部通过「配置文件规则化解析」，新增站点无需改代码。
 */
import type { LegadoSource } from './legado'

export type SourceType = 'novel' | 'video'

/** 字段提取规则：从某个 DOM 节点中提取一个字段 */
export interface FieldRule {
  /** CSS 选择器，相对 listItem。省略则取当前节点 */
  selector?: string
  /** 取属性值（如 href / src / data-id），与 text 二选一 */
  attr?: string
  /** 是否取文本（默认 true） */
  text?: boolean
  /** 对提取结果做正则捕获（第一个分组或整体） */
  regex?: string
  /** 字符串替换 [查找, 替换] */
  replace?: Array<[string, string]>
  /** 是否把结果拼接到根域名（用于相对路径封面/链接） */
  resolveUrl?: boolean
}

/** 列表类规则（搜索结果 / 目录） */
export interface ListRule {
  /** 请求地址，支持占位符 {keyword} {page}；目录规则可省略（复用书籍详情页 HTML） */
  url?: string
  method?: 'GET' | 'POST'
  /** 列表每一项的选择器 */
  listItem: string
  /** 字段映射：key 为业务字段名，value 为提取规则 */
  fields: Record<string, FieldRule>
}

/** 搜索规则 */
export interface SearchRule extends ListRule {
  /** 请求地址（必填），支持占位符 {keyword} {page} */
  url: string
  /** 关键词编码方式 */
  keywordEncode?: 'utf8' | 'gbk'
  /** 分页参数名（可选，按 page 递增） */
  pageStart?: number
}

/** 目录规则（从书籍详情页解析章节列表） */
export interface CatalogRule extends ListRule {
  /** 是否需要在搜索后先请求书籍详情页再取目录（默认 true） */
  fromDetail?: boolean
}

/** 正文 / 视频解析规则 */
export interface ContentRule {
  /** 正文容器选择器 */
  content: string
  /** 需要剔除的广告 / 干扰 DOM 选择器 */
  remove?: string[]
  /**
   * 文本替换规则：[正则, 替换串]，逐条应用（支持 $1 等捕获）。
   * 用于净化「最新网址」「手机阅读」等固定文案、作者感言前缀等。
   */
  replace?: Array<[string, string]>
  /**
   * 整行删除规则：正则命中即删除该行（trim 后判定）。
   * 用于去除「请收藏本站」「求月票」「PS：」等干扰行。
   */
  removeText?: string[]
  /** 文本清洗 */
  clean?: {
    /** 去除首尾空白 */
    trim?: boolean
    /** 合并连续空行 */
    mergeBlank?: boolean
    /** 段落分隔符（默认两个换行） */
    paragraph?: string
  }
  /** 分页正文：下一页链接选择器（可选） */
  nextPage?: string
}

/** 完整书源配置 */
export interface SourceConfig {
  id: string
  name: string
  type: SourceType
  enabled: boolean
  /** 站点根域名，用于解析相对链接 */
  baseUrl: string
  search: SearchRule
  catalog: CatalogRule
  content: ContentRule
  /** 自定义 UA，防简单反爬 */
  userAgent?: string
  /** 自定义请求头 */
  headers?: Record<string, string>
  /** 页面编码（默认 utf-8） */
  charset?: string
  /** 排序权重，越小越靠前 */
  order?: number
  /** 解析引擎：css=内置声明式规则（默认）；legado=阅读 App 规则格式 */
  engine?: 'css' | 'legado'
  /** 当 engine==='legado' 时保存的归一化 Legado 规则 */
  legado?: LegadoSource
  /** 是否为内置示例/模板源（用户导入真实源后由 store 自动清理） */
  builtin?: boolean
}

/** 视频源（预留架构，当前不开发，仅定义结构） */
export interface VideoSourceConfig extends SourceConfig {
  type: 'video'
  /** 未来：清晰度、m3u8 解析等扩展字段 */
  video?: {
    /** 是否使用 hls.js 解析 m3u8 */
    hls?: boolean
    /** 清晰度提取规则 */
    quality?: ListRule
  }
}
