import { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import {
  IconChevronLeft,
  IconChevronRight,
  IconSettings,
  IconList,
  IconSun,
  IconCloud,
  IconBook,
  IconMoon,
} from '@tabler/icons-react'
import '@/styles/reader.css'
import { useReaderStore, READER_FONT_CSS } from '@/store/useReaderStore'
import { useBookStore } from '@/store/useBookStore'
import { useSourceStore } from '@/store/useSourceStore'
import { getChapterContent, getCatalog } from '@/services/bookService'
import { CatalogList } from '@/components/CatalogList'
import { StateView } from '@/components/StateView'
import { toast } from '@/components/Toast'
import { clamp, throttle } from '@/lib/utils'
import type { BookShelfItem, ChapterItem, ReaderTheme } from '@/types'

interface LocState {
  book?: BookShelfItem
  chapters?: ChapterItem[]
  startChapter?: number
}

/** 阅读主题色块（绑定 useReaderStore.theme） */
const READER_THEMES: { key: ReaderTheme; label: string; Icon: typeof IconSun }[] = [
  { key: 'light', label: '纯白', Icon: IconSun },
  { key: 'frost', label: '磨砂', Icon: IconCloud },
  { key: 'sepia', label: '护眼', Icon: IconBook },
  { key: 'dark', label: '暗黑', Icon: IconMoon },
]

export function Reader() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const locState = (location.state ?? {}) as LocState

  const shelfBook = useBookStore((s) => s.books.find((b) => b.id === id))
  const updateProgress = useBookStore((s) => s.updateProgress)
  const updateMeta = useBookStore((s) => s.updateMeta)
  const getSource = useSourceStore((s) => s.getSource)

  const {
    theme,
    mode,
    fontSize,
    lineHeight,
    fontFamily,
    padding,
    brightness,
    update,
  } = useReaderStore()

  const book = shelfBook ?? locState.book ?? null
  const source = book ? getSource(book.sourceId) : undefined

  const [chapters, setChapters] = useState<ChapterItem[]>(locState.chapters ?? [])
  const initialIndex = locState.startChapter ?? shelfBook?.lastReadChapter ?? 0
  const [currentIndex, setCurrentIndex] = useState(initialIndex)
  const initialPercent =
    locState.startChapter === undefined ? shelfBook?.lastReadPosition ?? 0 : 0

  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const [uiVisible, setUiVisible] = useState(true)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [lineWidth, setLineWidth] = useState(initialPercent)
  const [pages, setPages] = useState(1)
  const [pageIndex, setPageIndex] = useState(0)

  const scrollRef = useRef<HTMLDivElement>(null)
  const pageInnerRef = useRef<HTMLDivElement>(null)
  const restoredRef = useRef(false)
  const prevIndexRef = useRef(currentIndex)
  const currentIndexRef = useRef(currentIndex)
  const bookIdRef = useRef(book?.id)
  currentIndexRef.current = currentIndex
  bookIdRef.current = book?.id

  const saveThrottled = useRef(
    throttle((p: number) => {
      if (bookIdRef.current != null)
        updateProgress(bookIdRef.current, currentIndexRef.current, p)
    }, 600),
  ).current

  /* 若未携带目录，则自行拉取（优先读本地缓存，支持离线） */
  useEffect(() => {
    if (chapters.length > 0 || !book || !source) return
    getCatalog(source, book.bookUrl)
      .then((list) => {
        setChapters(list)
        if (book.id) updateMeta(book.id, { totalChapters: list.length })
      })
      .catch(() => toast('目录加载失败'))
  }, [book, source, chapters.length])

  const loadChapter = useCallback(
    (index: number) => {
      if (!book || !source || chapters.length === 0) return
      const idx = clamp(index, 0, chapters.length - 1)
      setCurrentIndex(idx)
      updateProgress(book.id, idx, 0)
      setLoading(true)
      setError(false)
      getChapterContent(source, book.id, chapters[idx])
        .then((text) => {
          setContent(text)
          setLoading(false)
        })
        .catch(() => {
          setError(true)
          setLoading(false)
        })
    },
    [book, source, chapters, updateProgress],
  )

  /* 章节变化 → 加载内容 */
  useEffect(() => {
    if (chapters.length === 0 || !book || !source) return
    loadChapter(currentIndex)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, chapters.length])

  /* 内容渲染后：还原阅读位置 + 计算翻页页数 */
  useLayoutEffect(() => {
    if (loading || !content) return
    if (mode === 'scroll' && scrollRef.current) {
      const el = scrollRef.current
      if (!restoredRef.current) {
        // 首次进入：还原上次阅读百分比
        const max = el.scrollHeight - el.clientHeight
        el.scrollTop = initialPercent * max
        setLineWidth(initialPercent)
        if (book) updateProgress(book.id, currentIndex, initialPercent)
        restoredRef.current = true
      } else if (prevIndexRef.current !== currentIndex) {
        // 切章：滚动容器复用同一 DOM，需重置到顶部，否则会停在上一章底部
        el.scrollTop = 0
        setLineWidth(0)
      }
      prevIndexRef.current = currentIndex
    } else if (mode === 'page' && pageInnerRef.current) {
      const w = pageInnerRef.current.scrollWidth
      const total = Math.max(1, Math.round(w / window.innerWidth))
      setPages(total)
      if (!restoredRef.current) {
        const p = initialPercent > 0 ? Math.round(initialPercent * (total - 1)) : 0
        setPageIndex(p)
        setLineWidth(initialPercent)
        restoredRef.current = true
      } else {
        setPageIndex(0)
        setLineWidth(0)
      }
      prevIndexRef.current = currentIndex
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, mode, loading])

  /* 窗口尺寸变化重算翻页 */
  useEffect(() => {
    if (mode !== 'page') return
    const onResize = () => {
      if (pageInnerRef.current) {
        const total = Math.max(1, Math.round(pageInnerRef.current.scrollWidth / window.innerWidth))
        setPages(total)
      }
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [mode])

  /* 离开页面保存进度 */
  useEffect(() => {
    return () => {
      if (bookIdRef.current != null)
        updateProgress(bookIdRef.current, currentIndexRef.current, lineWidth)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const max = el.scrollHeight - el.clientHeight
    const p = max > 0 ? el.scrollTop / max : 0
    setLineWidth(p)
    saveThrottled(p)
  }

  const goPage = (delta: number) => {
    setPageIndex((prev) => {
      const next = clamp(prev + delta, 0, pages - 1)
      if (next === prev) {
        // 边界：翻到上一章 / 下一章
        if (delta < 0 && currentIndex > 0) loadChapter(currentIndex - 1)
        else if (delta > 0 && currentIndex < chapters.length - 1) loadChapter(currentIndex + 1)
        return prev
      }
      const p = pages > 1 ? next / (pages - 1) : 0
      setLineWidth(p)
      saveThrottled(p)
      return next
    })
  }

  if (!book || !source) {
    return (
      <div className="reader" data-reader-theme={theme}>
        <StateView type="error" text="未找到书籍信息" />
      </div>
    )
  }

  const paragraphs = content.split(/\n{2,}/).filter((p) => p.trim().length > 0)
  const chapter = chapters[currentIndex]
  const isLast = currentIndex >= chapters.length - 1

  const contentStyle = {
    fontSize: `${fontSize}px`,
    lineHeight: String(lineHeight),
    fontFamily: READER_FONT_CSS[fontFamily],
  }

  return (
    <div className="reader" data-reader-theme={theme}>
      {/* 亮度遮罩 */}
      {brightness < 1 && <div className="reader-dim" style={{ opacity: 1 - brightness }} />}

      {/* 顶部控件 */}
      <div className={`reader-top ${uiVisible ? '' : 'reader-hidden'}`}>
        <button className="icon-btn" aria-label="返回" onClick={() => navigate(-1)}>
          <IconChevronLeft size={24} stroke={1.5} />
        </button>
        <div className="reader-top-title">{book.title}</div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="icon-btn" aria-label="目录" onClick={() => setCatalogOpen(true)}>
            <IconList size={22} stroke={1.5} />
          </button>
          <button className="icon-btn" aria-label="设置" onClick={() => setSettingsOpen(true)}>
            <IconSettings size={22} stroke={1.5} />
          </button>
        </div>
      </div>

      {/* 正文 */}
      {loading ? (
        <div className="reader-content">
          <StateView type="loading" text="正在加载章节…" />
        </div>
      ) : error ? (
        <div className="reader-content">
          <StateView type="error" text="章节加载失败" onRetry={() => loadChapter(currentIndex)} />
        </div>
      ) : mode === 'scroll' ? (
        <div
          ref={scrollRef}
          className="reader-scroll reader-content no-scrollbar"
          style={{ ...contentStyle, paddingLeft: padding, paddingRight: padding }}
          onScroll={onScroll}
        >
          <div className="reader-chapter-name">{chapter?.title}</div>
          {paragraphs.map((p, i) => (
            <p key={i} className="reader-paragraph">
              {p}
            </p>
          ))}
        </div>
      ) : (
        <div className="reader-page" style={{ paddingLeft: padding, paddingRight: padding }}>
          <div
            ref={pageInnerRef}
            className="reader-page-inner"
            style={{
              ...contentStyle,
              transform: `translateX(-${pageIndex * 100}vw)`,
            }}
          >
            <div className="reader-chapter-name">{chapter?.title}</div>
            {paragraphs.map((p, i) => (
              <p key={i} className="reader-paragraph">
                {p}
              </p>
            ))}
          </div>
          <div className="reader-tap-layer">
            <div className="reader-tap-zone" onClick={() => goPage(-1)} />
            <div className="reader-tap-zone-center" onClick={() => setUiVisible((v) => !v)} />
            <div className="reader-tap-zone" onClick={() => goPage(1)} />
          </div>
        </div>
      )}

      {/* 底部控件 */}
      <div className={`reader-bottom ${uiVisible ? '' : 'reader-hidden'}`}>
        <div className="reader-progress">
          <span className="pct">{chapters.length ? `第 ${currentIndex + 1} 章` : '--'}</span>
          <span className="bar">
            <i style={{ width: `${lineWidth * 100}%` }} />
          </span>
          <span className="pct">{Math.round(lineWidth * 100)}%</span>
        </div>
        <div className="reader-nav">
          <button
            className="reader-page-btn tap"
            disabled={currentIndex === 0}
            onClick={() => loadChapter(currentIndex - 1)}
          >
            <IconChevronLeft size={16} stroke={1.5} />
            上一章
          </button>
          <button
            className="reader-page-btn tap"
            disabled={isLast}
            onClick={() => loadChapter(currentIndex + 1)}
          >
            下一章
            <IconChevronRight size={16} stroke={1.5} />
          </button>
        </div>
      </div>

      {/* 阅读设置面板 */}
      {settingsOpen && (
        <>
          <div className="mask" onClick={() => setSettingsOpen(false)} />
          <div className="sheet">
            <div className="sheet-grip" />
            <div className="sheet-title">阅读设置</div>

            <div className="setting-row">
              <span className="sr-label">字号</span>
              <div className="sr-ctrl">
                <div className="stepper">
                  <button
                    className="tap"
                    onClick={() => update({ fontSize: clamp(fontSize - 1, 12, 32) })}
                  >
                    A-
                  </button>
                  <span className="val">{fontSize}px</span>
                  <button
                    className="tap"
                    onClick={() => update({ fontSize: clamp(fontSize + 1, 12, 32) })}
                  >
                    A+
                  </button>
                </div>
              </div>
            </div>

            <div className="setting-row">
              <span className="sr-label">行距</span>
              <div className="sr-ctrl">
                <div className="stepper">
                  <button
                    className="tap"
                    onClick={() => update({ lineHeight: clamp(+(lineHeight - 0.1).toFixed(1), 1.2, 2.6) })}
                  >
                    −
                  </button>
                  <span className="val">{lineHeight.toFixed(1)}</span>
                  <button
                    className="tap"
                    onClick={() => update({ lineHeight: clamp(+(lineHeight + 0.1).toFixed(1), 1.2, 2.6) })}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="setting-row">
              <span className="sr-label">亮度</span>
              <div className="sr-ctrl">
                <input
                  type="range"
                  className="slider"
                  min={0.3}
                  max={1}
                  step={0.05}
                  value={brightness}
                  onChange={(e) => update({ brightness: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="setting-row">
              <span className="sr-label">翻页模式</span>
              <div className="sr-ctrl">
                <div className="seg">
                  <button
                    className={`seg-item tap ${mode === 'scroll' ? 'seg-item-active' : ''}`}
                    onClick={() => update({ mode: 'scroll' })}
                  >
                    滚动
                  </button>
                  <button
                    className={`seg-item tap ${mode === 'page' ? 'seg-item-active' : ''}`}
                    onClick={() => update({ mode: 'page' })}
                  >
                    翻页
                  </button>
                </div>
              </div>
            </div>

            <div className="setting-row" style={{ flexWrap: 'wrap', borderBottom: 'none' }}>
              <span className="sr-label">阅读主题</span>
              <div className="theme-grid" style={{ flexBasis: '100%', marginTop: 10 }}>
                {READER_THEMES.map((t) => (
                  <div
                    key={t.key}
                    className={`theme-opt tap ${theme === t.key ? 'active' : ''}`}
                    onClick={() => update({ theme: t.key })}
                  >
                    <span className={`sw sw-${t.key}`}>
                      <t.Icon size={16} stroke={1.5} />
                    </span>
                    <span className="tn">{t.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              className="btn btn-primary tap btn-block"
              style={{ marginTop: 16 }}
              onClick={() => setSettingsOpen(false)}
            >
              完成
            </button>
          </div>
        </>
      )}

      {/* 目录面板 */}
      {catalogOpen && (
        <>
          <div className="mask" onClick={() => setCatalogOpen(false)} />
          <div className="sheet">
            <div className="sheet-grip" />
            <div className="sheet-title">目录（{chapters.length}）</div>
            <CatalogList
              chapters={chapters}
              activeIndex={currentIndex}
              height={Math.min(chapters.length * 46, 460)}
              onSelect={(i) => {
                loadChapter(i)
                setCatalogOpen(false)
              }}
            />
          </div>
        </>
      )}
    </div>
  )
}
