import { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import {
  IconBookmark,
  IconCheck,
  IconPlayerPlay,
  IconDownload,
} from '@tabler/icons-react'
import { CatalogList } from '@/components/CatalogList'
import { AppBar } from '@/components/AppBar'
import { StateView } from '@/components/StateView'
import { useBookStore } from '@/store/useBookStore'
import { useSourceStore } from '@/store/useSourceStore'
import { getCatalog } from '@/services/bookService'
import { toast } from '@/components/Toast'
import { fromNow } from '@/lib/time'
import type { BookSearchItem, ChapterItem, BookShelfItem } from '@/types'

interface LocationState {
  item?: BookSearchItem
}

export function BookDetail() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LocationState | null

  const shelfBook = useBookStore((s) => s.books.find((b) => b.id === id))
  const addBook = useBookStore((s) => s.addBook)
  const updateMeta = useBookStore((s) => s.updateMeta)
  const getSource = useSourceStore((s) => s.getSource)

  const [catalog, setCatalog] = useState<ChapterItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [coverError, setCoverError] = useState(false)

  // 展示数据：优先书架书籍，否则用搜索传入的临时项
  const display: BookShelfItem | null = shelfBook ?? null
  const searchItem = state?.item
  const bookUrl = display?.bookUrl ?? searchItem?.bookUrl ?? ''
  const sourceId = display?.sourceId ?? searchItem?.sourceId ?? ''
  const cover = display?.cover ?? searchItem?.cover
  const title = display?.title ?? searchItem?.title ?? '书籍详情'
  const author = display?.author ?? searchItem?.author
  const intro = display?.intro ?? searchItem?.intro
  const latest = display?.latest ?? searchItem?.latest
  const source = getSource(sourceId)

  useEffect(() => {
    if (!bookUrl || !source) {
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(false)
    getCatalog(source, bookUrl)
      .then((list) => {
        if (cancelled) return
        setCatalog(list)
        if (shelfBook?.id) updateMeta(shelfBook.id, { totalChapters: list.length })
      })
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [bookUrl, source])

  const ensureInShelf = (): BookShelfItem => {
    if (shelfBook) return shelfBook
    const created = addBook(searchItem!, source?.name ?? '未知源')
    return created
  }

  const startReading = () => {
    if (!searchItem && !shelfBook) return
    const book = ensureInShelf()
    navigate(`/read/${book.id}`, {
      state: { book, chapters: catalog, startChapter: book.lastReadChapter },
    })
  }

  const cachedAll = display?.cachedAll
  const showCover = Boolean(cover) && !coverError

  return (
    <div className="page">
      <AppBar title={title} showBack />
      <div className="page-body no-scrollbar">
        {loading ? (
          <StateView type="loading" />
        ) : error ? (
          <StateView type="error" text="目录加载失败" />
        ) : (
          <>
            {/* 详情头部：封面 + 信息 */}
            <div className="detail-hero">
              <div className="detail-cover">
                <div className="cover">
                  {showCover ? (
                    <img src={cover} alt={title} onError={() => setCoverError(true)} />
                  ) : (
                    <div className="cover-fallback">
                      <IconBookmark size={28} stroke={1.5} />
                    </div>
                  )}
                  {!showCover && <span className="cover-title">{title}</span>}
                </div>
              </div>
              <div className="detail-info">
                <div className="detail-title">{title}</div>
                {author && <div className="detail-author">{author}</div>}
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  <span className="tag tag-neutral">{source?.name ?? '未知源'}</span>
                  {latest && <span className="tag tag-neutral">{latest}</span>}
                </div>
                {display?.updatedAt ? (
                  <div className="detail-latest">最近：{fromNow(display.updatedAt)}</div>
                ) : null}
              </div>
            </div>

            {intro && <p className="detail-intro">{intro}</p>}

            <div className="detail-actions">
              <button className="btn btn-primary tap" onClick={startReading}>
                <IconPlayerPlay size={18} stroke={1.5} />
                开始阅读
              </button>
              {shelfBook ? (
                <button className="btn btn-secondary tap" disabled>
                  <IconCheck size={18} stroke={1.5} />
                  已在书架
                </button>
              ) : (
                <button
                  className="btn btn-secondary tap"
                  onClick={() => {
                    addBook(searchItem!, source?.name ?? '未知源')
                    toast('已加入书架')
                  }}
                >
                  <IconBookmark size={18} stroke={1.5} />
                  加入书架
                </button>
              )}
              <button
                className="btn btn-secondary tap"
                disabled={cachedAll}
                onClick={() => toast('缓存功能见设置页')}
              >
                <IconDownload size={18} stroke={1.5} />
                {cachedAll ? '已缓存' : '缓存全书'}
              </button>
            </div>

            <div className="section-head">目录（{catalog.length}）</div>
            <div className="catalog">
              <CatalogList
                chapters={catalog}
                activeIndex={display?.lastReadChapter ?? -1}
                height={Math.min(catalog.length * 46, 460)}
                onSelect={(i) => {
                  const book = ensureInShelf()
                  navigate(`/read/${book.id}`, {
                    state: { book, chapters: catalog, startChapter: i },
                  })
                }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
