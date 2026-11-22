/**
 * Legado（阅读 App）书源规则模型
 * 仅保存原始规则字符串，运行时由 src/lib/legadoRule.ts 求值。
 * 这样不丢失 Legado 规则的表达力（@js/@json/@xpath/@regex 等），
 * 同时在 cd-read 内部统一以 SourceConfig(engine:'legado') 承载。
 *
 * 合规说明：本模块只做「格式识别 + 结构转换」，不内置任何指向具体站点的书源；
 * 书源由用户自行粘贴 / 订阅导入，合规责任在导入者。
 */
export interface LegadoSource {
  bookSourceName: string
  bookSourceUrl: string
  /** 搜索地址模板，支持 {{key}} {{page}} 或 @js: 动态生成 */
  searchUrl?: string
  /** 搜索结果解析规则 */
  ruleSearch?: Record<string, string>
  /** 书籍详情解析规则（用于获取目录页地址 / 元信息） */
  ruleBookInfo?: Record<string, string>
  /** 目录（章节列表）解析规则 */
  ruleToc?: Record<string, string>
  /** 正文解析规则（CSS 选择器 / @js 等） */
  ruleContent?: string
  /** 正文分页「下一页」规则 */
  ruleNextContentUrl?: string
  /** 请求头（Legado 中 header 为 JSON 字符串） */
  header?: string
  bookSourceType?: number
  bookSourceComment?: string
  /** 含当前引擎暂不支持的规则类型（@json/@xpath），UI 用于提示 */
  hasUnsupported?: boolean
  /** 含 @js 规则，需浏览器 / WebView 运行时求值（node 环境无法执行） */
  hasJs?: boolean
}

/**
 * Legado POST 搜索配置（从 searchUrl 的 `,{"method":"POST",...}` 段解析得到）
 * 仅用于 Legado 的 POST/JSON 搜索语法，普通 GET 源不涉及。
 */
export interface PostSearchConfig {
  /** 真实地址（去掉 ",{...}" 之后的部分） */
  url: string
  /** 该语法恒为 POST */
  method: 'POST'
  /** 原始 body 模板（可能含 @key / @page 占位符） */
  body: string
  /** 字符集，缺省 'utf-8' */
  charset?: string
  /** 显式 content-type（如有），优先级高于按 body 形态推断 */
  contentType?: string
  /** 显式附加请求头（如有） */
  headers?: Record<string, string>
}
