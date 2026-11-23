import { IconSearch, IconX, IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import { StateView } from '@/components/StateView'

export interface BookSearchResult {
  chapterIndex: number
  title: string
  paraIndex: number
  localStart: number
  localEnd: number
  snippet: { before: string; match: string; after: string }
}

interface SearchOverlayProps {
  searchKey: string
  results: BookSearchResult[]
  total: number
  cursor: number
  isLocal: boolean
  onSearch: (key: string) => void
  onClose: () => void
  onGoto: (i: number) => void
}

/** 全书搜索浮层 */
export function SearchOverlay({
  searchKey,
  results,
  total,
  cursor,
  isLocal,
  onSearch,
  onClose,
  onGoto,
}: SearchOverlayProps) {
  return (
    <div className="book-search">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px', borderBottom: '1px solid var(--divider)' }}>
        <div className="search-box" style={{ flex: 1 }}>
          <IconSearch size={18} stroke={1.5} />
          <input
            autoFocus
            value={searchKey}
            placeholder="搜索本书内容"
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
        <button className="icon-btn tap" aria-label="关闭" onClick={onClose}>
          <IconX size={22} stroke={1.5} />
        </button>
      </div>
      {!isLocal && (
        <div className="li-sub" style={{ padding: '4px 16px 8px' }}>
          仅检索已缓存章节（在线书源建议先阅读相关章节）
        </div>
      )}
      {results.length > 0 && (
        <div className="bs-nav">
          <button
            className="bs-nav-btn tap"
            aria-label="上一处"
            onClick={() => onGoto(cursor <= 0 ? results.length - 1 : cursor - 1)}
          >
            <IconChevronLeft size={18} stroke={1.5} />
          </button>
          <span className="bs-nav-info">第 {(cursor < 0 ? 0 : cursor) + 1} / {results.length} 处</span>
          <button
            className="bs-nav-btn tap"
            aria-label="下一处"
            onClick={() => onGoto(cursor < 0 ? 0 : (cursor + 1) % results.length)}
          >
            <IconChevronRight size={18} stroke={1.5} />
          </button>
        </div>
      )}
      <div className="bs-list">
        {searchKey && (
          <div className="bs-count">
            {results.length === 0
              ? '没有匹配内容'
              : total > results.length
                ? `共 ${total} 处，显示前 ${results.length} 处`
                : `共 ${total} 处匹配`}
          </div>
        )}
        {results.length === 0 ? (
          <StateView type="empty" compact text={searchKey ? '没有匹配内容' : '输入关键词检索全书'} />
        ) : (
          results.map((r, i) => (
            <button
              key={`${r.chapterIndex}-${r.paraIndex}-${r.localStart}`}
              className="list-item card bs-item tap"
              onClick={() => onGoto(i)}
            >
              <span className="li-main">
                <span className="li-title">{r.title}</span>
                <span className="li-sub">
                  {r.snippet.before}
                  <mark className="hl-find">{r.snippet.match}</mark>
                  {r.snippet.after}
                </span>
              </span>
              <IconChevronRight size={18} stroke={1.5} className="li-icon" />
            </button>
          ))
        )}
      </div>
    </div>
  )
}
