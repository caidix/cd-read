/** 阅读设置类型 */

/** 阅读主题类型已废弃：主题统一到 useSettingStore.AppTheme，此别名仅为兼容旧 import */
export type ReaderTheme = 'light' | 'frost' | 'sepia' | 'dark'

/** 翻页模式：滚动 / 仿真翻页 */
export type ReaderMode = 'scroll' | 'page'

/** 字体族 */
export type ReaderFont = 'system' | 'serif' | 'kai'

/** 翻页动效：无 / 滑动 / 覆盖 */
export type ReaderPageAnim = 'none' | 'slide' | 'cover'

export interface ReaderSettings {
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
  /** 翻页动效 */
  pageAnim: ReaderPageAnim
  /** 听书音色（SpeechSynthesisVoice.voiceURI，空 = 系统默认） */
  ttsVoice: string
  /** 听书语速 0.5 - 2 */
  ttsRate: number
  /** 自动阅读节奏：滚动 / 翻页一屏所需秒数（3 - 20） */
  autoReadSeconds: number
}
