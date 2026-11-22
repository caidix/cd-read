import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconChevronLeft,
  IconSearch,
  IconX,
  IconBook,
  IconChevronRight,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { StateView } from '@/components/StateView'
import { SkeletonList } from '@/components/Skeleton'
import { toast } from '@/components/Toast'
import { useSourceStore } from '@/store/useSourceStore'
import { useBookStore } from '@/store/useBookStore'
import { searchBooks } from '@/services/bookService'
import { buildBookId, debounce } from '@/lib/utils'
import type { BookSearchItem } from '@/types'

const SEARCH_HISTORY = ['三体', '庆余年', '诡秘之主']

export function ImportSource() {
  const navigate = useNavigate()
  const sources = useSourceStore((s) => s.sources)

  const [keyword, setKeyword] = useState('')
  const [results, setResults] = useState<BookSearchItem[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState(false)
  const [added, setAdded] = useState<Set<string>>(new Set())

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

  const addBook = (item: BookSearchItem) => {
    const book = useBookStore.getState().addBook(item, item.sourceName)
    setAdded((prev) => new Set(prev).add(book.id))
    toast(`已加入书架：${book.title}`)
  }

  const openBook = (item: BookSearchItem) => {
    const id = buildBookId(item.sourceId, item.bookUrl)
    navigate(`/book/${id}`, { state: { item } })
  }

  return (
    <div className="page">
      <AppBar
        title="在线书源"
        left={
          <button className="tap icon-btn" aria-label="返回" onClick={() => navigate(-1)}>
            <IconChevronLeft size={22} stroke={1.5} />
          </button>
        }
        right={
          keyword ? (
            <button className="tap icon-btn" aria-label="清空" onClick={() => setKeyword('')}>
              <IconX size={20} stroke={1.5} />
            </button>
          ) : null
        }
      />

      <div className="page-body no-scrollbar">
        <div className="search-box">
          <IconSearch size={18} stroke={1.5} />
          <input
            autoFocus
            value={keyword}
            placeholder="全网书源搜索书名 / 作者"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>

        {!searched && (
          <>
            <div
              style={{
                fontSize: 'var(--fs-caption)',
                color: 'var(--text-tertiary)',
                margin: '6px 4px 0',
              }}
            >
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
          <span>搜索结果</span>
        </div>

        {loading ? (
          <SkeletonList rows={4} card />
        ) : error ? (
          <StateView type="error" onRetry={() => runSearch(keyword)} />
        ) : !searched ? (
          <div className="empty-hint">输入关键词开始搜索</div>
        ) : results.length === 0 ? (
          <StateView type="empty" text="没有找到相关书籍" />
        ) : (
          <div>
            {results.map((item, i) => {
              const id = buildBookId(item.sourceId, item.bookUrl)
              const isAdded = added.has(id)
              return (
                <div key={`${item.sourceId}-${item.bookUrl}-${i}`} className="list-item card">
                  <span className="li-icon">
                    <IconBook size={20} stroke={1.5} />
                  </span>
                  <span className="li-main" style={{ flex: 1, minWidth: 0 }}>
                    <span className="li-title">{item.title}</span>
                    <span className="li-sub">{item.author || item.sourceName}</span>
                  </span>
                  <span className="tag tag-neutral">{item.sourceName}</span>
                  <button
                    className="btn btn-sm tap"
                    style={{ marginLeft: 8 }}
                    onClick={() => (isAdded ? openBook(item) : addBook(item))}
                  >
                    {isAdded ? '阅读' : '导入'}
                  </button>
                  <IconChevronRight
                    size={18}
                    stroke={1.5}
                    className="li-icon tap"
                    style={{ marginLeft: 4 }}
                    onClick={() => openBook(item)}
                  />
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
