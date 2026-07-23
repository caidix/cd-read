import type { ReactNode } from 'react'
import { IconInbox, IconAlertCircle } from '@tabler/icons-react'

interface StateViewProps {
  type: 'loading' | 'empty' | 'error'
  text?: string
  onRetry?: () => void
}

/**
 * 统一状态视图：加载中 / 空数据 / 加载失败。
 * 空状态对齐原型 .empty-state（圆形主色图标 + 标题 + 描述）。
 */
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
    type === 'empty' ? (
      <IconInbox size={40} stroke={1.5} />
    ) : (
      <IconAlertCircle size={40} stroke={1.5} />
    )

  if (type === 'empty') {
    return (
      <div className="empty-state">
        <div className="es-icon">{icon}</div>
        <div className="es-title">{text ?? '暂无内容'}</div>
      </div>
    )
  }

  // error
  return (
    <div className="empty-state">
      <div className="es-icon">{icon}</div>
      <div className="es-title">加载失败</div>
      {text && <div className="es-sub">{text}</div>}
      {onRetry && (
        <button className="tap btn btn-primary" style={{ marginTop: 8 }} onClick={onRetry}>
          重试
        </button>
      )}
    </div>
  )
}
