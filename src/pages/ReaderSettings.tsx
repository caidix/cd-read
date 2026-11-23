import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconSun,
  IconCloud,
  IconBook,
  IconMoon,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { useReaderStore } from '@/store/useReaderStore'
import { useSettingStore, type AppTheme } from '@/store/useSettingStore'
import { clamp } from '@/lib/utils'
import type { ReaderSettings } from '@/types'

/** 主题色块（统一读写 useSettingStore，与书架设置一致） */
const READER_THEMES: { key: AppTheme; label: string; Icon: typeof IconSun }[] = [
  { key: 'light', label: '纯白', Icon: IconSun },
  { key: 'frost', label: '磨砂', Icon: IconCloud },
  { key: 'sepia', label: '护眼', Icon: IconBook },
  { key: 'dark', label: '暗黑', Icon: IconMoon },
]

const FONT_OPTIONS: { key: ReaderSettings['fontFamily']; label: string }[] = [
  { key: 'system', label: '默认' },
  { key: 'serif', label: '宋体' },
  { key: 'kai', label: '楷体' },
]

export function ReaderSettings() {
  const navigate = useNavigate()
  const s = useReaderStore()
  const theme = useSettingStore((st) => st.theme)
  const setTheme = useSettingStore((st) => st.setTheme)

  // 听书音色候选（仅浏览器可用时）
  const [voiceOptions, setVoiceOptions] = useState<SpeechSynthesisVoice[]>([])
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const load = () => {
      const all = window.speechSynthesis.getVoices()
      const zh = all.filter((v) => /zh|cmn|Chinese/i.test(v.lang) || /Chinese|中文/.test(v.name))
      setVoiceOptions(zh.length ? zh : all)
    }
    load()
    window.speechSynthesis.onvoiceschanged = load
    return () => {
      window.speechSynthesis.onvoiceschanged = null
    }
  }, [])

  return (
    <div className="page">
      <AppBar title="阅读设置" showBack onBack={() => navigate(-1)} />

      <div className="page-body no-scrollbar">
        {/* 排版 */}
        <div className="section-head">
          <span>排版</span>
        </div>
        <div className="card" style={{ padding: '4px 16px' }}>
          <div className="setting-row">
            <span className="sr-label">字号</span>
            <div className="sr-ctrl">
              <div className="stepper">
                <button className="tap" onClick={() => s.update({ fontSize: clamp(s.fontSize - 1, 12, 32) })}>
                  A-
                </button>
                <span className="val">{s.fontSize}px</span>
                <button className="tap" onClick={() => s.update({ fontSize: clamp(s.fontSize + 1, 12, 32) })}>
                  A+
                </button>
              </div>
            </div>
          </div>

          <div className="setting-row">
            <span className="sr-label">行距</span>
            <div className="sr-ctrl">
              <div className="stepper">
                <button
                  className="tap"
                  onClick={() => s.update({ lineHeight: clamp(+(s.lineHeight - 0.1).toFixed(1), 1.2, 2.6) })}
                >
                  −
                </button>
                <span className="val">{s.lineHeight.toFixed(1)}</span>
                <button
                  className="tap"
                  onClick={() => s.update({ lineHeight: clamp(+(s.lineHeight + 0.1).toFixed(1), 1.2, 2.6) })}
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="setting-row">
            <span className="sr-label">字体</span>
            <div className="sr-ctrl">
              <div className="seg">
                {FONT_OPTIONS.map((f) => (
                  <button
                    key={f.key}
                    className={`seg-item tap ${s.fontFamily === f.key ? 'seg-item-active' : ''}`}
                    onClick={() => s.update({ fontFamily: f.key })}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="setting-row" style={{ borderBottom: 'none' }}>
            <span className="sr-label">页边距</span>
            <div className="sr-ctrl">
              <div className="stepper">
                <button className="tap" onClick={() => s.update({ padding: clamp(s.padding - 4, 12, 48) })}>
                  −
                </button>
                <span className="val">{s.padding}px</span>
                <button className="tap" onClick={() => s.update({ padding: clamp(s.padding + 4, 12, 48) })}>
                  +
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 外观 */}
        <div className="section-head">
          <span>外观</span>
        </div>
        <div className="card" style={{ padding: '4px 16px' }}>
          <div className="setting-row">
            <span className="sr-label">主题</span>
            <div className="theme-grid" style={{ flex: 1, marginLeft: 8 }}>
              {READER_THEMES.map((t) => (
                <div
                  key={t.key}
                  className={`theme-opt tap ${theme === t.key ? 'active' : ''}`}
                  onClick={() => setTheme(t.key)}
                >
                  <span className={`sw sw-${t.key}`}>
                    <t.Icon size={16} stroke={1.5} />
                  </span>
                  <span className="tn">{t.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="setting-row" style={{ borderBottom: 'none' }}>
            <span className="sr-label">亮度</span>
            <div className="sr-ctrl">
              <input
                type="range"
                className="slider"
                min={0.3}
                max={1}
                step={0.05}
                value={s.brightness}
                onChange={(e) => s.update({ brightness: Number(e.target.value) })}
              />
            </div>
          </div>
        </div>

        {/* 翻页 */}
        <div className="section-head">
          <span>翻页</span>
        </div>
        <div className="card" style={{ padding: '4px 16px' }}>
          <div className="setting-row">
            <span className="sr-label">翻页模式</span>
            <div className="sr-ctrl">
              <div className="seg">
                <button
                  className={`seg-item tap ${s.mode === 'scroll' ? 'seg-item-active' : ''}`}
                  onClick={() => s.update({ mode: 'scroll' })}
                >
                  滚动
                </button>
                <button
                  className={`seg-item tap ${s.mode === 'page' ? 'seg-item-active' : ''}`}
                  onClick={() => s.update({ mode: 'page' })}
                >
                  翻页
                </button>
              </div>
            </div>
          </div>

          <div className="setting-row" style={{ borderBottom: 'none' }}>
            <span className="sr-label">翻页动效</span>
            <div className="sr-ctrl">
              <div className="seg">
                <button
                  className={`seg-item tap ${s.pageAnim === 'none' ? 'seg-item-active' : ''}`}
                  onClick={() => s.update({ pageAnim: 'none' })}
                >
                  无
                </button>
                <button
                  className={`seg-item tap ${s.pageAnim === 'slide' ? 'seg-item-active' : ''}`}
                  onClick={() => s.update({ pageAnim: 'slide' })}
                >
                  滑动
                </button>
                <button
                  className={`seg-item tap ${s.pageAnim === 'cover' ? 'seg-item-active' : ''}`}
                  onClick={() => s.update({ pageAnim: 'cover' })}
                >
                  覆盖
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 听书 */}
        <div className="section-head">
          <span>听书</span>
        </div>
        <div className="card" style={{ padding: '4px 16px' }}>
          <div className="setting-row">
            <span className="sr-label">自动阅读</span>
            <div className="sr-ctrl">
              <div className="stepper">
                <button
                  className="tap"
                  onClick={() => s.update({ autoReadSeconds: clamp(s.autoReadSeconds - 1, 3, 20) })}
                >
                  −
                </button>
                <span className="val">{s.autoReadSeconds}秒</span>
                <button
                  className="tap"
                  onClick={() => s.update({ autoReadSeconds: clamp(s.autoReadSeconds + 1, 3, 20) })}
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="setting-row" style={{ flexWrap: 'wrap' }}>
            <span className="sr-label">听书音色</span>
            <div className="sr-ctrl" style={{ flexBasis: '100%', marginTop: 8 }}>
              <select
                className="reader-select"
                value={s.ttsVoice}
                onChange={(e) => s.update({ ttsVoice: e.target.value })}
              >
                <option value="">系统默认</option>
                {voiceOptions.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="setting-row" style={{ borderBottom: 'none', flexWrap: 'wrap' }}>
            <span className="sr-label">听书语速</span>
            <div className="sr-ctrl" style={{ flexBasis: '100%', marginTop: 8 }}>
              <div className="stepper">
                <button
                  className="tap"
                  onClick={() => s.update({ ttsRate: clamp(+(s.ttsRate - 0.5).toFixed(1), 0.5, 2) })}
                >
                  −
                </button>
                <span className="val">{s.ttsRate.toFixed(1)}x</span>
                <button
                  className="tap"
                  onClick={() => s.update({ ttsRate: clamp(+(s.ttsRate + 0.5).toFixed(1), 0.5, 2) })}
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 18,
            fontSize: 12,
            color: 'var(--text-tertiary)',
            textAlign: 'center',
            lineHeight: 1.7,
          }}
        >
          以上设置全局生效，修改后打开的书籍立即应用
        </div>
      </div>
    </div>
  )
}
