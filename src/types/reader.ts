/** 阅读设置类型 */

/** 阅读主题：纯白 / 磨砂 / 护眼 / 暗黑（与全局主题取值一致） */
export type ReaderTheme = 'light' | 'frost' | 'sepia' | 'dark'

/** 翻页模式：滚动 / 仿真翻页 */
export type ReaderMode = 'scroll' | 'page'

/** 字体族 */
export type ReaderFont = 'system' | 'serif' | 'kai'

export interface ReaderSettings {
  theme: ReaderTheme
  mode: ReaderMode
  /** 正文字号 px */
  fontSize: number
  /** 行高倍数 */
  lineHeight: number
  fontFamily: ReaderFont
  /** 页边距 px */
  padding: number
  /** 屏幕亮度 0-1（仅影响阅读页） */
  brightness: number
}
