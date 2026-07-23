import type { ReactNode } from 'react'
import { IconInbox, IconAlertCircle } from '@tabler/icons-react'

interface StateViewProps {
  type: 'loading' | 'empty' | 'error'
  text?: string
  onRetry?: () => void
}

/** 统一状态视图：加载中 / 空数据 / 加载失败（简约插画 + 轻量文字，无笨重弹窗） */
export function StateView({ type, text, onRetry }: StateViewProps) {
  if (type === 'loading') {
    return (
      <div className="state-view">
        <div className="state-spinner" aria-label="加载中" />
        <div className="state-text">{text ?? '加载中…'}</div>
      </div>
    )
  }

  const icon: ReactNode =
    type === 'empty' ? <IconInbox size={48} stroke={1.5} /> : <IconAlertCircle size={48} stroke={1.5} />
  const defaultText = type === 'empty' ? '暂无内容' : '加载失败'

  return (
    <div className="state-view">
      <div className="state-icon">{icon}</div>
      <div className="state-text">{text ?? defaultText}</div>
      {type === 'error' && onRetry && (
        <button className="tap state-retry" onClick={onRetry}>
          重试
        </button>
      )}
    </div>
  )
}
