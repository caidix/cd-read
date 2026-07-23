import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconChevronRight } from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { ListRow } from '@/components/ListRow'
import { toast } from '@/components/Toast'
import { useSettingStore, type AppTheme } from '@/store/useSettingStore'
import { getCacheSize, getKvSize, clearAllCache } from '@/lib/storage'
import { formatBytes, cx } from '@/lib/utils'

const THEMES: { key: AppTheme; label: string }[] = [
  { key: 'light', label: '纯白' },
  { key: 'eye', label: '护眼' },
  { key: 'dark', label: '夜间' },
]

export function Settings() {
  const navigate = useNavigate()
  const theme = useSettingStore((s) => s.theme)
  const setTheme = useSettingStore((s) => s.setTheme)

  const [cacheSize, setCacheSize] = useState(0)
  const [kvSize, setKvSize] = useState(0)

  const refresh = () => {
    getCacheSize().then(setCacheSize)
    getKvSize().then(setKvSize)
  }
  useEffect(refresh, [])

  const clearCache = async () => {
    await clearAllCache()
    refresh()
    toast('章节缓存已清空')
  }

  return (
    <div className="page">
      <AppBar title="设置" showBack />
      <div className="page-body no-scrollbar">
        <div className="section-title">外观</div>
        <div className="list-group">
          <ListRow
            title="全局主题"
            trailing={
              <div className="seg" style={{ gap: 6 }}>
                {THEMES.map((t) => (
                  <button
                    key={t.key}
                    className={cx('seg-item', 'tap', theme === t.key && 'seg-item-active')}
                    style={{ minWidth: 52, padding: '6px 10px' }}
                    onClick={() => setTheme(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            }
          />
        </div>

        <div className="section-title">缓存管理</div>
        <div className="list-group">
          <ListRow
            title="章节缓存"
            desc={`已占用 ${formatBytes(cacheSize)}，阅读进度与书架永久保留`}
          />
          <ListRow
            title="元数据缓存"
            desc={`已占用 ${formatBytes(kvSize)}`}
          />
          <ListRow
            title="清空章节缓存"
            onClick={clearCache}
            trailing={<IconChevronRight size={18} stroke={1.5} />}
          />
        </div>

        <div className="section-title">关于</div>
        <div className="list-group">
          <ListRow title="版本" desc="1.0.0" />
          <ListRow
            title="纯净宣言"
            desc="无广告 · 无推送 · 无开屏 · 无后台联网打点"
          />
          <ListRow
            title="书源管理"
            onClick={() => navigate('/sources')}
            trailing={<IconChevronRight size={18} stroke={1.5} />}
          />
        </div>
      </div>
    </div>
  )
}
