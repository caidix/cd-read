import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import {
  IconBookmark,
  IconCheck,
  IconPlayerPlay,
  IconDownload,
  IconExchange,
  IconTrash,
} from '@tabler/icons-react'
import { CatalogList } from '@/components/CatalogList'
import { AppBar } from '@/components/AppBar'
import { StateView } from '@/components/StateView'
import { SkeletonDetail } from '@/components/Skeleton'
import { SourceSwitchSheet } from '@/components/SourceSwitchSheet'
import { useBookStore } from '@/store/useBookStore'
import { useSourceStore } from '@/store/useSourceStore'
import { useLocalBookStore } from '@/store/useLocalBookStore'
import { getCatalog, cacheBook } from '@/services/bookService'
import { toast } from '@/components/Toast'
import { fromNow } from '@/lib/time'
import { cx } from '@/lib/utils'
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
  const switchSource = useBookStore((s) => s.switchSource)
  const setCachedAll = useBookStore((s) => s.setCachedAll)
  const removeBook = useBookStore((s) => s.removeBook)
  const getSource = useSourceStore((s) => s.getSource)

  const [catalog, setCatalog] = useState<ChapterItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [coverError, setCoverError] = useState(false)
  const [sourceSheetOpen, setSourceSheetOpen] = useState(false)
  const [caching, setCaching] = useState(false)
  const [cacheDone, setCacheDone] = useState(0)
  /** 移出书架二次确认 */
  const [confirmRemove, setConfirmRemove] = useState(false)
  /** 目录重试计数器：变更即触发在线拉取 effect（由 effect 统一发请求与清理） */
  const [retryKey, setRetryKey] = useState(0)

  // 展示数据：优先书架书籍，否则用搜索传入的临时项
  const display: BookShelfItem | null = shelfBook ?? null
  const searchItem = state?.item
  const bookUrl = display?.bookUrl ?? searchItem?.bookUrl ?? ''
  const sourceId = display?.sourceId ?? searchItem?.sourceId ?? ''

  const isLocal = display?.sourceId === 'local' || bookUrl.startsWith('local://')
  const cover = display?.cover ?? searchItem?.cover
  const title = display?.title ?? searchItem?.title ?? '书籍详情'
  const author = display?.author ?? searchItem?.author
  const intro = display?.intro ?? searchItem?.intro
  const latest = display?.latest ?? searchItem?.latest
  const source = getSource(sourceId)

  /** 拉取在线书源目录（返回取消函数，供 effect 清理） */
  const loadCatalog = useCallback(() => {
    if (!bookUrl || !source) {
      setLoading(false)
      return undefined
    }
    let cancelled = false
    setLoading(true)
    setError(false)
    getCatalog(source, bookUrl)
      .then((list) => {
        if (cancelled) return
        setCatalog(list)
        // 即时取最新书架 id：加入书架与否不应影响本回调的依赖，避免重复拉取
        const shelfId = useBookStore.getState().books.find((b) => b.id === id)?.id
        if (shelfId) updateMeta(shelfId, { totalChapters: list.length })
      })
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [bookUrl, source, id, updateMeta])

  // 本地导入书籍：直接读本地章节，不发请求
  useEffect(() => {
    if (!isLocal || !shelfBook?.id) return
    const localChapters = useLocalBookStore.getState().getChapters(shelfBook.id)
    const list: ChapterItem[] = localChapters.map((ch) => ({
      index: ch.index,
      title: ch.title,
      url: '',
      cached: true,
    }))
    setCatalog(list)
    updateMeta(shelfBook.id, { totalChapters: list.length })
    setLoading(false)
  }, [isLocal, shelfBook?.id, updateMeta])

  // 在线书源：拉目录（含取消清理；retryKey 变更时重拉）
  useEffect(() => {
    if (isLocal) return
    if (!bookUrl || !source) {
      setLoading(false)
      return
    }
    return loadCatalog()
  }, [isLocal, bookUrl, source, retryKey, loadCatalog])

  // 调试：从搜索结果点进详情时，在控制台打印「书源给予的信息」
  useEffect(() => {
    if (!searchItem) return
    const srcInfo = source
      ? { id: source.id, name: source.name, engine: source.engine ?? 'css', baseUrl: source.baseUrl }
      : null
    // eslint-disable-next-line no-console
    console.info('[书源返回信息] 点进详情时源给予的信息：', { source: srcInfo, searchItem })
    // 仅在挂载时打印一次（避免 StrictMode 双调用之外的重复）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
  const isOnline = display?.sourceId !== 'local' && !!source
  const showCover = Boolean(cover) && !coverError

  /** 整本缓存：逐章拉取写入本地，进度实时反映 */
  const handleCacheAll = async () => {
    if (!source || !bookUrl || caching) return
    setCaching(true)
    setCacheDone(0)
    try {
      const total = await cacheBook(source, bookUrl, id, (done) => setCacheDone(done))
      setCachedAll(id, true)
      toast(`已缓存全书（${total} 章）`)
    } catch {
      toast('缓存失败，请检查网络')
    } finally {
      setCaching(false)
    }
  }

  /** 换源：执行切换 + 清旧缓存（store 内），关闭抽屉；目录 effect 会随 bookUrl 变化重新拉取 */
  const handleSwitch = (alt: { sourceId: string; sourceName: string; bookUrl: string }) => {
    switchSource(id, alt)
    setSourceSheetOpen(false)
    setCatalog([])
    setLoading(true)
    toast('已切换书源，正在刷新目录…')
  }

  return (
    <div className="page">
      <AppBar title={title} showBack />
      <div className="page-body no-scrollbar">
        {loading ? (
          <SkeletonDetail />
        ) : error ? (
          <StateView
            type="error"
            text="目录加载失败"
            onRetry={() => {
              setError(false)
              setLoading(true)
              // 只递增重试 key，由在线拉取 effect 统一发请求并持有取消函数
              setRetryKey((k) => k + 1)
            }}
          />
        ) : (
          <>
            {/* ====== 详情头部：封面 + 信息（L4 重构）====== */}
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
                {author && <div className="detail-author">作者：{author}</div>}
                <div className="detail-tags">
                  <span className="tag tag-neutral">{source?.name ?? '未知源'}</span>
                  {latest && <span className="tag tag-neutral">{latest}</span>}
                  {display?.updatedAt && (
                    <span className="detail-time">最近：{fromNow(display.updatedAt)}</span>
                  )}
                </div>
                {/* 进度 Pill（醒目展示） */}
                {display && (
                  <div className={cx('detail-progress-pill', display.lastReadPosition > 0 && 'detail-progress-pill-active')}>
                    {display.lastReadPosition > 0 ? (
                      <>
                        <IconPlayerPlay size={14} stroke={1.5} className="detail-progress-icon" />
                        <span>已读 <strong>{Math.round(display.lastReadPosition * 100)}%</strong></span>
                        {display.totalChapters && (
                          <span className="detail-progress-ch">第 {display.lastReadChapter + 1} / {display.totalChapters} 章</span>
                        )}
                      </>
                    ) : (
                      <>
                        <span>未开始阅读</span>
                        {display.totalChapters && (
                          <span className="detail-progress-ch">共 {display.totalChapters} 章</span>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ====== 主操作区（全宽 CTA）====== */}
            <div className="detail-cta">
              <button className="btn btn-primary btn-block tap" onClick={startReading}>
                <IconPlayerPlay size={18} stroke={1.5} />
                {display && display.lastReadPosition > 0 ? '继续阅读' : '开始阅读'}
              </button>
            </div>

            {/* ====== 辅助操作行（紧凑 chip 行）====== */}
            <div className="detail-chips">
              {shelfBook ? (
                <span className="detail-chip detail-chip-check">
                  <IconCheck size={14} stroke={1.5} /> 已在书架
                </span>
              ) : (
                <button
                  className="detail-chip detail-chip-action tap"
                  onClick={() => {
                    addBook(searchItem!, source?.name ?? '未知源')
                    toast('已加入书架')
                  }}
                >
                  <IconBookmark size={14} stroke={1.5} /> 加入书架
                </button>
              )}
              <button
                className={cx('detail-chip', 'detail-chip-action', cachedAll && 'detail-chip-done')}
                disabled={cachedAll || caching || !isOnline}
                onClick={handleCacheAll}
              >
                <IconDownload size={14} stroke={1.5} />
                {cachedAll ? '已缓存' : caching ? `缓存${cacheDone}` : '缓存'}
              </button>
              {isOnline && (
                <button className="detail-chip detail-chip-action tap" onClick={() => setSourceSheetOpen(true)}>
                  <IconExchange size={14} stroke={1.5} /> 换源
                </button>
              )}
              {shelfBook && (
                <button className="detail-chip detail-chip-danger tap" onClick={() => setConfirmRemove(true)}>
                  <IconTrash size={14} stroke={1.5} /> 移出
                </button>
              )}
            </div>

            {/* 简介（有内容时显示） */}
            {intro && <p className="detail-intro">{intro}</p>}

            <SourceSwitchSheet
              open={sourceSheetOpen}
              title={title}
              current={{
                sourceId: sourceId,
                sourceName: source?.name ?? '未知源',
                bookUrl,
              }}
              alts={display?.altSources ?? []}
              onClose={() => setSourceSheetOpen(false)}
              onSwitch={handleSwitch}
            />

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

      {/* 移出书架二次确认弹窗 */}
      {confirmRemove && (
        <div className="confirm-mask" onClick={() => setConfirmRemove(false)}>
          <div className="confirm-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-title">移出书架</div>
            <div className="confirm-text">
              确定将《{title}》移出书架吗？阅读进度、书签与离线缓存将一并删除，且不可恢复。
            </div>
            <div className="confirm-actions">
              <button
                className="btn btn-secondary tap"
                onClick={() => setConfirmRemove(false)}
              >
                取消
              </button>
              <button
                className="btn btn-danger tap"
                onClick={() => {
                  removeBook(id)
                  setConfirmRemove(false)
                  toast('已移出书架')
                  navigate('/')
                }}
              >
                移出
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
