import { useNavigate } from 'react-router-dom'
import { IconSearch, IconBooks } from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { BookCard } from '@/components/BookCard'
import { StateView } from '@/components/StateView'
import { useBookStore } from '@/store/useBookStore'

export function Bookshelf() {
  const navigate = useNavigate()
  const books = useBookStore((s) => s.books)

  return (
    <div className="page">
      <AppBar
        title="书架"
        right={
          <button
            className="tap icon-btn"
            aria-label="搜索"
            onClick={() => navigate('/search')}
          >
            <IconSearch size={22} stroke={1.5} />
          </button>
        }
      />
      <div className="page-body no-scrollbar">
        {books.length === 0 ? (
          <StateView
            type="empty"
            text="书架还是空的，去搜索添加书籍吧"
          />
        ) : (
          <div className="book-grid">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onClick={() => navigate(`/book/${book.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
