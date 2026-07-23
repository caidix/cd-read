import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconSearch, IconX, IconBook, IconChevronRight } from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { StateView } from '@/components/StateView'
import { useSourceStore } from '@/store/useSourceStore'
import { searchBooks } from '@/services/bookService'
import { buildBookId, debounce } from '@/lib/utils'
import type { BookSearchItem } from '@/types'

/** 搜索历史（硬编码示例，后续可接本地存储） */
const SEARCH_HISTORY = ['三体', '庆余年', '诡秘之主']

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
      <div className="page-body no-scrollbar">
        {/* 搜索框 */}
        <div className="search-box">
          <IconSearch size={18} stroke={1.5} />
          <input
            autoFocus
            value={keyword}
            placeholder="搜索书名、作者或书源"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>

        {/* 搜索历史 */}
        {!searched && (
          <>
            <div style={{ fontSize: 'var(--fs-caption)', color: 'var(--text-tertiary)', margin: '6px 4px 0' }}>
              搜索历史
            </div>
            <div className="tag-row">
              {SEARCH_HISTORY.map((h) => (
                <span key={h} className="chip tap" onClick={() => setKeyword(h)}>
                  {h}
                </span>
              ))}
            </div>
          </>
        )}

        <div className="section-head">
          <span>推荐结果</span>
        </div>

        {loading ? (
          <StateView type="loading" />
        ) : error ? (
          <StateView type="error" onRetry={() => runSearch(keyword)} />
        ) : !searched ? (
          <div className="empty-hint">输入关键词开始搜索</div>
        ) : results.length === 0 ? (
          <StateView type="empty" text="没有找到相关书籍" />
        ) : (
          <div>
            {results.map((item, i) => (
              <button
                key={`${item.sourceId}-${item.bookUrl}-${i}`}
                className="list-item tap"
                onClick={() => openBook(item)}
              >
                <span className="li-icon">
                  <IconBook size={20} stroke={1.5} />
                </span>
                <span className="li-main">
                  <span className="li-title">{item.title}</span>
                  <span className="li-sub">{item.author}</span>
                </span>
                <span className="tag tag-neutral">{item.sourceName}</span>
                <IconChevronRight size={18} stroke={1.5} className="li-icon" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
