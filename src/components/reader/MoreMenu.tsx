import {
  IconBookmark,
  IconList,
  IconDownload,
  IconExchange,
} from '@tabler/icons-react'

interface MoreMenuProps {
  open: boolean
  hasBookmark: boolean
  isLocal: boolean
  caching: boolean
  cacheDone: number
  chapterCount: number
  sleepPreset: number | null
  onClose: () => void
  onToggleBookmark: () => void
  onOpenDrawer: (tab: 'toc') => void
  onCacheAll: () => void
  onOpenSourceSheet: () => void
  onApplySleep: (minutes: number | null) => void
}

/** 更多菜单（不常用操作收进来，避免顶栏书名被挤压） */
export function MoreMenu({
  open,
  hasBookmark,
  isLocal,
  caching,
  cacheDone,
  chapterCount,
  sleepPreset,
  onClose,
  onToggleBookmark,
  onOpenDrawer,
  onCacheAll,
  onOpenSourceSheet,
  onApplySleep,
}: MoreMenuProps) {
  if (!open) return null
  return (
    <>
      <div className="sheet-mask open" onClick={onClose} />
      <div className="sheet open">
        <div className="sheet-grip" />
        <div className="sheet-title">更多</div>
        <div className="menu-list">
          <button className="list-item card tap" onClick={() => { onToggleBookmark(); onClose() }}>
            <span className="li-icon">
              <IconBookmark size={20} stroke={1.5} style={hasBookmark ? { color: 'var(--color-primary)' } : undefined} />
            </span>
            <span className="li-main">
              <span className="li-title">{hasBookmark ? '移除书签' : '添加书签'}</span>
              <span className="li-sub">标记或取消当前章节位置</span>
            </span>
          </button>
          <button className="list-item card tap" onClick={() => { onOpenDrawer('toc'); onClose() }}>
            <span className="li-icon"><IconList size={20} stroke={1.5} /></span>
            <span className="li-main">
              <span className="li-title">目录</span>
              <span className="li-sub">查看全书章节</span>
            </span>
          </button>
          {!isLocal && (
            <>
              <button className="list-item card tap" disabled={caching} onClick={() => { onCacheAll(); onClose() }}>
                <span className="li-icon">
                  <IconDownload size={20} stroke={1.5} style={caching ? { opacity: 0.5 } : undefined} />
                </span>
                <span className="li-main">
                  <span className="li-title">缓存全书</span>
                  <span className="li-sub">{caching ? `正在缓存…${cacheDone}/${chapterCount}` : '下载后续章节到本地'}</span>
                </span>
              </button>
              <button className="list-item card tap" onClick={() => { onOpenSourceSheet(); onClose() }}>
                <span className="li-icon"><IconExchange size={20} stroke={1.5} /></span>
                <span className="li-main">
                  <span className="li-title">换源</span>
                  <span className="li-sub">切换到其他书源</span>
                </span>
              </button>
            </>
          )}
          <div
            className="setting-row"
            style={{ flexWrap: 'wrap', borderBottom: 'none', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--divider)' }}
          >
            <span className="sr-label">睡眠定时</span>
            <div className="sr-ctrl" style={{ flexBasis: '100%', marginTop: 8 }}>
              <div className="seg">
                <button
                  className={`seg-item tap ${sleepPreset === null ? 'seg-item-active' : ''}`}
                  onClick={() => onApplySleep(null)}
                >
                  关闭
                </button>
                {[15, 30, 45, 60].map((m) => (
                  <button
                    key={m}
                    className={`seg-item tap ${sleepPreset === m ? 'seg-item-active' : ''}`}
                    onClick={() => onApplySleep(m)}
                  >
                    {m}分
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
