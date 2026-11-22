import { useState } from 'react'
import { IconBook } from '@tabler/icons-react'
import type { BookShelfItem } from '@/types'

interface BookCardProps {
  book: BookShelfItem
  onClick?: () => void
}

/** 书架书籍卡片：封面渐变叠层 + 底部书名 + 阅读进度条（对齐原型 .cover） */
export function BookCard({ book, onClick }: BookCardProps) {
  const [imgError, setImgError] = useState(false)
  const showCover = Boolean(book.cover) && !imgError
  const progress =
    typeof book.lastReadPosition === 'number' ? Math.min(1, Math.max(0, book.lastReadPosition)) : 0

  return (
    <button className="book-card tap float-card" onClick={onClick}>
      {/* 封面：有图用图，无图用主色渐变块 + 白字书名 */}
      <div className="cover">
        {showCover ? (
          <img
            src={book.cover}
            alt={book.title}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="cover-fallback">
            <IconBook size={28} stroke={1.5} />
          </div>
        )}
        {!showCover && <span className="cover-title">{book.title}</span>}
        {book.hasUpdate && <span className="update-dot" aria-label="有更新" />}
      </div>

      <div className="book-meta">
        <div className="book-title">{book.title}</div>
        {book.author && <div className="book-author">{book.author}</div>}
        {book.latest && <div className="book-latest">{book.latest}</div>}
      </div>

      {/* 阅读进度条（有阅读位置才显示） */}
      {progress > 0 && (
        <div className="progress">
          <div className="progress-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
    </button>
  )
}
