import {
  IconList,
  IconChevronLeft,
  IconChevronRight,
  IconPlayerPlay,
  IconPlayerPause,
  IconVolume,
} from '@tabler/icons-react'

interface ReaderBottomBarProps {
  ttsOpen: boolean
  controlsVisible: boolean
  lineWidth: number
  chapterLabel: string
  isFirst: boolean
  isLast: boolean
  autoRead: boolean
  onOpenToc: () => void
  onPrev: () => void
  onNext: () => void
  onToggleAutoRead: () => void
  onStartTts: () => void
}

/** 阅读页底部控件（听书时让位给 TTS 条） */
export function ReaderBottomBar({
  ttsOpen,
  controlsVisible,
  lineWidth,
  chapterLabel,
  isFirst,
  isLast,
  autoRead,
  onOpenToc,
  onPrev,
  onNext,
  onToggleAutoRead,
  onStartTts,
}: ReaderBottomBarProps) {
  if (ttsOpen) return null
  return (
    <>
      {!controlsVisible && (
        <div className="reader-progress-mini">
          <span className="bar"><i style={{ width: `${lineWidth * 100}%` }} /></span>
          <span className="pct">{Math.round(lineWidth * 100)}%</span>
        </div>
      )}
      <div className={`reader-bottom ${controlsVisible ? '' : 'reader-hidden'}`}>
        <div className="reader-progress">
          <span className="pct">{chapterLabel}</span>
          <span className="bar"><i style={{ width: `${lineWidth * 100}%` }} /></span>
          <span className="pct">{Math.round(lineWidth * 100)}%</span>
        </div>
        <div className="reader-dock">
          <button className="dock-btn tap" aria-label="目录" onClick={onOpenToc}>
            <IconList size={20} stroke={1.5} /><span>目录</span>
          </button>
          <button className="dock-btn tap" aria-label="上一章" disabled={isFirst} onClick={onPrev}>
            <IconChevronLeft size={20} stroke={1.5} /><span>上一章</span>
          </button>
          <button
            className="dock-btn tap"
            onClick={onToggleAutoRead}
            aria-label="自动阅读"
            style={autoRead ? { color: 'var(--color-primary)', background: 'var(--color-primary-soft)' } : undefined}
          >
            {autoRead ? <IconPlayerPause size={20} stroke={1.5} /> : <IconPlayerPlay size={20} stroke={1.5} />}
            <span>{autoRead ? '暂停' : '自动'}</span>
          </button>
          <button className="dock-btn tap" onClick={onStartTts} aria-label="听书">
            <IconVolume size={20} stroke={1.5} /><span>听书</span>
          </button>
          <button className="dock-btn tap" aria-label="下一章" disabled={isLast} onClick={onNext}>
            <IconChevronRight size={20} stroke={1.5} /><span>下一章</span>
          </button>
        </div>
      </div>
    </>
  )
}
