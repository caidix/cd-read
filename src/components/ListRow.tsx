import type { ReactNode } from 'react'
import { cx } from '@/lib/utils'

interface ListRowProps {
  title: ReactNode
  desc?: ReactNode
  trailing?: ReactNode
  onClick?: () => void
  className?: string
}

/** 通用设置列表行（圆角卡片、轻分割） */
export function ListRow({ title, desc, trailing, onClick, className }: ListRowProps) {
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp className={cx('list-row', onClick && 'tap', className)} onClick={onClick}>
      <div className="list-row-main">
        <div className="list-row-title">{title}</div>
        {desc && <div className="list-row-desc">{desc}</div>}
      </div>
      {trailing && <div className="list-row-trailing">{trailing}</div>}
    </Comp>
  )
}
