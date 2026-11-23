import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconSearch,
  IconX,
  IconBook,
  IconChevronRight,
  IconAdjustmentsHorizontal,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { StateView } from '@/components/StateView'
import { SkeletonList } from '@/components/Skeleton'
import { useSourceStore } from '@/store/useSourceStore'
import { searchBooks } from '@/services/bookService'
import { buildBookId, debounce } from '@/lib/utils'
import type { BookSearchItem } from '@/types'

/** 搜索历史（硬编码示例，后续可接本地存储） */
const SEARCH_HISTORY = ['三体', '庆余年', '诡秘之主']

export function Search() {
  const navigate = useNavigate()
  const sources = useSourceStore((s) => s.sources)
  const activeSources = sources.filter((s) => s.type === 'novel' && s.enabled)
  const activeCount = activeSources.length

  const [keyword, setKeyword] = useState('')
  const [results, setResults] = useState<BookSearchItem[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState(false)
  /** 请求序号：仅最新一次搜索的结果允许写入，避免慢响应后到覆盖新结果 */
  const searchSeqRef = useRef(0)

  const runSearch = useRef(
    debounce(async (kw: string) => {
      if (!kw.trim()) {
        setResults([])
        setLoading(false)
        setSearched(false)
        return
      }
      const seq = ++searchSeqRef.current
      setLoading(true)
      setError(false)
      try {
        const list = await searchBooks(kw.trim(), sources)
        if (seq !== searchSeqRef.current) return
        setResults(list)
        setSearched(true)
      } catch {
        if (seq !== searchSeqRef.current) return
        setError(true)
      } finally {
        if (seq === searchSeqRef.current) setLoading(false)
      }
    }, 450),
  ).current

  useEffect(() => {
    runSearch(keyword)
    return () => {
      // 卸载或关键词变化走 debounce 取消，在途请求靠 seq 校验失效
      runSearch.cancel()
      searchSeqRef.current++
    }
  }, [keyword, runSearch])

  const openBook = (item: BookSearchItem) => {
    const id = buildBookId(item.sourceId, item.bookUrl)
    navigate(`/book/${id}`, { state: { item } })
  }

  return (
    <div className="page">
      <AppBar title="搜索" showBack />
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
          {keyword && (
            <button
              className="search-clear tap"
              aria-label="清空"
              onClick={() => setKeyword('')}
              type="button"
            >
              <IconX size={18} stroke={1.5} />
            </button>
          )}
        </div>

        {/* 书源状态提示 */}
        <div className="source-hint">
          <span className={activeCount === 0 ? 'warn' : undefined}>
            {activeCount > 0 ? `已启用 ${activeCount} 个小说源` : '未启用任何小说源，搜索将不会返回结果'}
          </span>
          <button
            className="action tap"
            type="button"
            onClick={() => navigate('/sources')}
          >
            <IconAdjustmentsHorizontal size={14} stroke={1.5} />
            去源管理
          </button>
        </div>

        {/* 搜索历史 */}
        {!searched && activeCount > 0 && (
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
          <SkeletonList rows={5} />
        ) : error ? (
          <StateView type="error" onRetry={() => runSearch(keyword)} />
        ) : !searched ? (
          activeCount === 0 ? (
            <StateView
              type="empty"
              text="暂无可用书源"
              sub="先去「源管理」添加并启用小说源，即可搜索全网小说"
            />
          ) : (
            <div className="empty-hint">输入关键词开始搜索</div>
          )
        ) : results.length === 0 ? (
          <StateView
            type="empty"
            text={activeCount === 0 ? '未启用小说源' : '没有找到相关书籍'}
          />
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
