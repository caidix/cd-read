import {
  IconChevronLeft,
  IconSettings,
  IconSearch,
  IconDotsVertical,
} from '@tabler/icons-react'

interface ReaderTopBarProps {
  title: string
  visible: boolean
  onBack: () => void
  onSearch: () => void
  onSettings: () => void
  onMore: () => void
}

/** 阅读页顶栏：flex 三栏，书名自适应截断 */
export function ReaderTopBar({
  title,
  visible,
  onBack,
  onSearch,
  onSettings,
  onMore,
}: ReaderTopBarProps) {
  return (
    <div className={`reader-top ${visible ? '' : 'reader-hidden'}`}>
      <button className="icon-btn" aria-label="返回" onClick={onBack}>
        <IconChevronLeft size={24} stroke={1.5} />
      </button>
      <div className="reader-top-title" title={title}>{title}</div>
      <div className="reader-top-actions">
        <button className="icon-btn" aria-label="搜索" onClick={onSearch}>
          <IconSearch size={22} stroke={1.5} />
        </button>
        <button className="icon-btn" aria-label="阅读设置" onClick={onSettings}>
          <IconSettings size={22} stroke={1.5} />
        </button>
        <button className="icon-btn" aria-label="更多" onClick={onMore}>
          <IconDotsVertical size={22} stroke={1.5} />
        </button>
      </div>
    </div>
  )
}
