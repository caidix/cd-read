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

/** 顶部应用栏：统一返回、标题、右侧操作（对齐原型 .topnav） */
export function AppBar({ title, left, right, showBack, onBack, transparent }: AppBarProps) {
  const navigate = useNavigate()
  const handleBack = onBack ?? (() => navigate(-1))

  return (
    <header className={`topnav ${transparent ? 'topnav-transparent' : ''}`}>
      <div className="topnav-left">
        {showBack && (
          <button className="tap icon-btn" aria-label="返回" onClick={handleBack}>
            <IconChevronLeft size={24} stroke={1.5} />
          </button>
        )}
        {left}
      </div>
      <div className="topnav-title">{title}</div>
      <div className="topnav-actions">{right}</div>
    </header>
  )
}
