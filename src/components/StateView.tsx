import type { ReactNode } from 'react'
import { IconInbox, IconAlertCircle } from '@tabler/icons-react'

interface StateViewProps {
  type: 'loading' | 'empty' | 'error'
  text?: string
  /** 标题下方的一行引导文案 */
  sub?: string
  /** 抽屉 / 弹层内的紧凑尺寸空态 */
  compact?: boolean
  onRetry?: () => void
}

/**
 * 统一状态视图：加载中 / 空数据 / 加载失败。
 * 空状态对齐原型 .empty-state（圆形主色图标 + 标题 + 可选引导文案）。
 */
export function StateView({ type, text, sub, compact, onRetry }: StateViewProps) {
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
  const rootClass = compact ? 'empty-state compact' : 'empty-state'

  if (type === 'empty') {
    return (
      <div className={rootClass}>
        <div className="es-icon">{icon}</div>
        <div className="es-title">{text ?? '暂无内容'}</div>
        {sub && <div className="es-sub">{sub}</div>}
      </div>
    )
  }

  // error
  // error：副文案只渲染一行（此前 text / sub 各渲染一段，同时传会出两行）
  const detail = sub ?? text
  return (
    <div className={rootClass}>
      <div className="es-icon">{icon}</div>
      <div className="es-title">加载失败</div>
      {detail && <div className="es-sub">{detail}</div>}
      {onRetry && (
        <button className="tap btn btn-primary" style={{ marginTop: 8 }} onClick={onRetry}>
          重试
        </button>
      )}
    </div>
  )
}
