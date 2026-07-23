import { useState } from 'react'
import { IconBook } from '@tabler/icons-react'
import type { BookShelfItem } from '@/types'

interface BookCardProps {
  book: BookShelfItem
  onClick?: () => void
}

/** 书架书籍卡片：轻量圆角、磨砂质感、点击微缩放 */
export function BookCard({ book, onClick }: BookCardProps) {
  const [imgError, setImgError] = useState(false)
  const showCover = book.cover && !imgError

  return (
    <button className="book-card tap float-card" onClick={onClick}>
      <div className="book-cover">
        {showCover ? (
          <img
            src={book.cover}
            alt={book.title}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="book-cover-fallback">
            <IconBook size={28} stroke={1.5} />
          </div>
        )}
      </div>
      <div className="book-meta">
        <div className="book-title">{book.title}</div>
        {book.author && <div className="book-author">{book.author}</div>}
        {book.latest && <div className="book-latest">{book.latest}</div>}
      </div>
    </button>
  )
}
