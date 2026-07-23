import { useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { IconChevronLeft } from '@tabler/icons-react'

interface AppBarProps {
  title?: string
  left?: ReactNode
  right?: ReactNode
  showBack?: boolean
  onBack?: () => void
  /** 透明背景（阅读页等沉浸式场景） */
  transparent?: boolean
}

/** 顶部应用栏：统一返回、标题、右侧操作 */
export function AppBar({ title, left, right, showBack, onBack, transparent }: AppBarProps) {
  const navigate = useNavigate()
  const handleBack = onBack ?? (() => navigate(-1))

  return (
    <header
      className={`appbar safe-top ${transparent ? 'appbar-transparent' : ''}`}
    >
      <div className="appbar-side appbar-left">
        {showBack && (
          <button className="tap icon-btn" aria-label="返回" onClick={handleBack}>
            <IconChevronLeft size={24} stroke={1.5} />
          </button>
        )}
        {left}
      </div>
      <div className="appbar-title">{title}</div>
      <div className="appbar-side appbar-right">{right}</div>
    </header>
  )
}
