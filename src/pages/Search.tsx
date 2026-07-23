import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconSearch, IconX, IconChevronRight } from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { StateView } from '@/components/StateView'
import { useSourceStore } from '@/store/useSourceStore'
import { searchBooks } from '@/services/bookService'
import { buildBookId, debounce } from '@/lib/utils'
import type { BookSearchItem } from '@/types'

export function Search() {
  const navigate = useNavigate()
  const sources = useSourceStore((s) => s.sources)

  const [keyword, setKeyword] = useState('')
  const [results, setResults] = useState<BookSearchItem[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState(false)

  const runSearch = useRef(
    debounce(async (kw: string) => {
      if (!kw.trim()) {
        setResults([])
        setLoading(false)
        setSearched(false)
        return
      }
      setLoading(true)
      setError(false)
      try {
        const list = await searchBooks(kw.trim(), sources)
        setResults(list)
        setSearched(true)
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }, 450),
  ).current

  useEffect(() => {
    runSearch(keyword)
  }, [keyword, runSearch])

  const openBook = (item: BookSearchItem) => {
    const id = buildBookId(item.sourceId, item.bookUrl)
    navigate(`/book/${id}`, { state: { item } })
  }

  return (
    <div className="page">
      <AppBar
        title="搜索"
        showBack
        right={
          keyword ? (
            <button className="tap icon-btn" aria-label="清空" onClick={() => setKeyword('')}>
              <IconX size={20} stroke={1.5} />
            </button>
          ) : null
        }
      />
      <div className="search-bar">
        <IconSearch size={18} stroke={1.5} />
        <input
          autoFocus
          value={keyword}
          placeholder="输入书名或作者"
          onChange={(e) => setKeyword(e.target.value)}
        />
      </div>

      <div className="page-body no-scrollbar">
        {loading ? (
          <StateView type="loading" />
        ) : error ? (
          <StateView type="error" onRetry={() => runSearch(keyword)} />
        ) : !searched ? (
          <div className="empty-hint">输入关键词开始搜索</div>
        ) : results.length === 0 ? (
          <StateView type="empty" text="没有找到相关书籍" />
        ) : (
          <div style={{ padding: '4px 12px 16px' }}>
            {results.map((item, i) => (
              <button
                key={`${item.sourceId}-${item.bookUrl}-${i}`}
                className="search-row tap"
                onClick={() => openBook(item)}
              >
                <div className="search-row-main">
                  <div className="search-row-title">{item.title}</div>
                  <div className="search-row-sub">
                    {item.author && <span>{item.author}</span>}
                    <span className="search-row-source">{item.sourceName}</span>
                  </div>
                </div>
                <IconChevronRight size={18} stroke={1.5} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
