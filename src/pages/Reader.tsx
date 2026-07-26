import { useState, useEffect, useRef, useLayoutEffect, useCallback, useMemo } from 'react'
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
  IconBookmark,
  IconCopy,
  IconHighlight,
  IconNote,
  IconVolume,
  IconPlayerPlay,
  IconPlayerPause,
  IconSearch,
  IconX,
  IconTrash,
} from '@tabler/icons-react'
import '@/styles/reader.css'
import { useReaderStore, READER_FONT_CSS } from '@/store/useReaderStore'
import { useBookStore } from '@/store/useBookStore'
import { useSourceStore } from '@/store/useSourceStore'
import { useAnnotationStore } from '@/store/useAnnotationStore'
import { useBookmarkStore } from '@/store/useBookmarkStore'
import { useReadingDataStore } from '@/store/useReadingDataStore'
import { useLocalBookStore } from '@/store/useLocalBookStore'
import { getChapterContent, getCatalog } from '@/services/bookService'
import { getCachedChapter } from '@/lib/storage'
import { CatalogList } from '@/components/CatalogList'
import { StateView } from '@/components/StateView'
import { toast } from '@/components/Toast'
import { clamp, throttle } from '@/lib/utils'
import type { BookShelfItem, ChapterItem, ReaderTheme, Annotation } from '@/types'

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

const TTS_RATES = [1, 1.5, 2, 0.5]

/** 按句切分（中文 / 英文 / 换行） */
function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[。！？!?\n])/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 在段落中按批注文本包裹高亮 */
function renderHighlights(text: string, anns: Annotation[]): React.ReactNode {
  if (!anns.length) return text
  const uniq = Array.from(new Set(anns.map((a) => a.text)))
  const re = new RegExp(`(${uniq.map(escapeRegExp).join('|')})`, 'g')
  const parts = text.split(re)
  return parts.map((part, i) => {
    const ann = anns.find((a) => a.text === part)
    if (ann) {
      return (
        <mark key={i} className={ann.type === 'mint' ? 'hl-mint' : 'hl-primary'}>
          {part}
        </mark>
      )
    }
    return part
  })
}

function makeSnippet(content: string, pos: number, len: number) {
  const start = Math.max(0, pos - 12)
  const before = (start > 0 ? '…' : '') + content.slice(start, pos)
  const match = content.slice(pos, pos + len)
  const after = content.slice(pos + len, pos + len + 20) + (pos + len + 20 < content.length ? '…' : '')
  return { before, match, after }
}

type DrawerTab = 'toc' | 'bookmark' | 'note'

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
  const isLocal = book?.sourceId === 'local'
  const source = isLocal ? undefined : book ? getSource(book.sourceId) : undefined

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
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('toc')
  const [searchOpen, setSearchOpen] = useState(false)
  const [lineWidth, setLineWidth] = useState(initialPercent)
  const [pages, setPages] = useState(1)
  const [pageIndex, setPageIndex] = useState(0)

  // TTS 听书
  const [ttsOpen, setTtsOpen] = useState(false)
  const [ttsPlaying, setTtsPlaying] = useState(false)
  const [ttsRate, setTtsRate] = useState(1)
  const [ttsSentences, setTtsSentences] = useState<string[]>([])
  const [ttsIdx, setTtsIdx] = useState(0)
  const ttsSentencesRef = useRef<string[]>([])
  const ttsRateRef = useRef(1)
  useEffect(() => {
    ttsSentencesRef.current = ttsSentences
  }, [ttsSentences])
  useEffect(() => {
    ttsRateRef.current = ttsRate
  }, [ttsRate])

  // 选择工具条 / 批注气泡
  const [sel, setSel] = useState<{ text: string; x: number; y: number } | null>(null)
  const [note, setNote] = useState<{ text: string; x: number; y: number } | null>(null)
  const [noteValue, setNoteValue] = useState('')
  const readerRef = useRef<HTMLDivElement>(null)

  // 全书搜索
  const [searchKey, setSearchKey] = useState('')
  const [searchResults, setSearchResults] = useState<
    { chapterIndex: number; title: string; snippet: { before: string; match: string; after: string } }[]
  >([])

  const scrollRef = useRef<HTMLDivElement>(null)
  const pageInnerRef = useRef<HTMLDivElement>(null)
  const restoredRef = useRef(false)
  const prevIndexRef = useRef(currentIndex)
  const currentIndexRef = useRef(currentIndex)
  const bookIdRef = useRef(book?.id)
  currentIndexRef.current = currentIndex
  bookIdRef.current = book?.id

  const readStartRef = useRef(Date.now())
  const addReadingMinutes = useCallback(() => {
    const ms = Date.now() - readStartRef.current
    if (ms > 5000) useReadingDataStore.getState().addMinutes(ms / 60000)
    readStartRef.current = Date.now()
  }, [])

  const saveThrottled = useRef(
    throttle((p: number) => {
      if (bookIdRef.current != null)
        updateProgress(bookIdRef.current, currentIndexRef.current, p)
    }, 600),
  ).current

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

  /* 本地书籍：从本地章节存储初始化目录（仅一次，避免 updateMeta 改 book 引用触发循环） */
  useEffect(() => {
    if (!book || !isLocal || chapters.length > 0) return
    const localChaps = useLocalBookStore.getState().getChapters(book.id) || []
    if (localChaps.length) {
      setChapters(localChaps.map((c, i) => ({ index: i, title: c.title, url: '' })))
      updateMeta(book.id, { totalChapters: localChaps.length })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.id, isLocal])

  /* 在线书籍：未携带目录则自行拉取 */
  useEffect(() => {
    if (chapters.length > 0 || !book || !source) return
    getCatalog(source, book.bookUrl)
      .then((list) => {
        setChapters(list)
        if (book.id) updateMeta(book.id, { totalChapters: list.length })
      })
      .catch(() => toast('目录加载失败'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.id, source, chapters.length])

  const loadChapter = useCallback(
    (index: number) => {
      if (!book || chapters.length === 0) return
      const idx = clamp(index, 0, chapters.length - 1)
      addReadingMinutes()
      setCurrentIndex(idx)
      updateProgress(book.id, idx, 0)
      setLoading(true)
      setError(false)

      if (isLocal) {
        const localChaps = useLocalBookStore.getState().getChapters(book.id) || []
        const text = localChaps[idx]?.content ?? ''
        setContent(text)
        setLoading(false)
        return
      }
      if (!source) {
        setError(true)
        setLoading(false)
        return
      }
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [book, source, chapters, isLocal, updateProgress, addReadingMinutes],
  )

  /* 章节变化 → 加载内容 */
  useEffect(() => {
    if (chapters.length === 0 || !book) return
    loadChapter(currentIndex)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, chapters.length])

  /* 内容渲染后：还原阅读位置 + 计算翻页页数 */
  useLayoutEffect(() => {
    if (loading || !content) return
    if (mode === 'scroll' && scrollRef.current) {
      const el = scrollRef.current
      if (!restoredRef.current) {
        const max = el.scrollHeight - el.clientHeight
        el.scrollTop = initialPercent * max
        setLineWidth(initialPercent)
        if (book) updateProgress(book.id, currentIndex, initialPercent)
        restoredRef.current = true
      } else if (prevIndexRef.current !== currentIndex) {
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

  /* 离开页面保存进度 + 阅读时长 + 停止朗读 */
  useEffect(() => {
    return () => {
      addReadingMinutes()
      if (bookIdRef.current != null)
        updateProgress(bookIdRef.current, currentIndexRef.current, lineWidth)
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ===== TTS =====
  const speakSentence = useCallback((i: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const synth = window.speechSynthesis
    synth.cancel()
    const sent = ttsSentencesRef.current[i]
    if (!sent) {
      setTtsPlaying(false)
      return
    }
    const u = new SpeechSynthesisUtterance(sent)
    u.lang = 'zh-CN'
    u.rate = ttsRateRef.current
    u.onend = () => {
      if (i + 1 < ttsSentencesRef.current.length) {
        setTtsIdx(i + 1)
        speakSentence(i + 1)
      } else {
        setTtsPlaying(false)
      }
    }
    synth.speak(u)
  }, [])

  const startTts = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast('当前环境不支持听书')
      return
    }
    const text = paragraphs.join('\n')
    const sents = splitSentences(text)
    if (sents.length === 0) return
    ttsSentencesRef.current = sents
    setTtsSentences(sents)
    setTtsIdx(0)
    setTtsOpen(true)
    setTtsPlaying(true)
    speakSentence(0)
  }

  const toggleTts = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const synth = window.speechSynthesis
    if (ttsPlaying) {
      synth.pause()
      setTtsPlaying(false)
    } else {
      if (synth.paused) {
        synth.resume()
        setTtsPlaying(true)
      } else {
        speakSentence(ttsIdx)
        setTtsPlaying(true)
      }
    }
  }

  const changeRate = () => {
    const next = TTS_RATES[(TTS_RATES.indexOf(ttsRate) + 1) % TTS_RATES.length]
    setTtsRate(next)
    if (ttsPlaying) speakSentence(ttsIdx)
  }

  const closeTts = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setTtsOpen(false)
    setTtsPlaying(false)
  }

  /* 章节内容变化时，若正在听书则续读到新章节 */
  useEffect(() => {
    if (ttsOpen && !loading && content) {
      const sents = splitSentences(paragraphs.join('\n'))
      ttsSentencesRef.current = sents
      setTtsSentences(sents)
      setTtsIdx(0)
      setTtsPlaying(true)
      speakSentence(0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, ttsOpen, loading])

  /* 离开阅读页时停止听书，避免语音驻留后台 */
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  // ===== 选择 / 批注 =====
  const clearSel = () => {
    setSel(null)
    try {
      window.getSelection()?.removeAllRanges()
    } catch {
      /* noop */
    }
  }

  const handleSelectionEnd = () => {
    const selection = window.getSelection()
    if (!selection || selection.isCollapsed || !selection.rangeCount) {
      if (sel) setSel(null)
      return
    }
    const text = selection.toString().trim()
    if (!text) {
      if (sel) setSel(null)
      return
    }
    const rect = selection.getRangeAt(0).getBoundingClientRect()
    const root = readerRef.current?.getBoundingClientRect()
    const x = rect.left - (root?.left ?? 0) + rect.width / 2
    const y = rect.top - (root?.top ?? 0) - 8
    setSel({ text, x, y })
  }

  const doHighlight = (type: 'primary' | 'mint') => {
    if (!book || !sel) return
    useAnnotationStore.getState().add({
      bookId: book.id,
      chapterIndex: currentIndex,
      start: 0,
      end: sel.text.length,
      text: sel.text,
      type,
    })
    toast('已划线')
    clearSel()
  }

  const openNote = () => {
    if (!sel) return
    setNote({ ...sel })
    setNoteValue('')
    setSel(null)
    try {
      window.getSelection()?.removeAllRanges()
    } catch {
      /* noop */
    }
  }

  const saveNote = () => {
    if (!book || !note) return
    useAnnotationStore.getState().add({
      bookId: book.id,
      chapterIndex: currentIndex,
      start: 0,
      end: note.text.length,
      text: note.text,
      type: 'primary',
      note: noteValue || undefined,
    })
    toast('已保存批注')
    setNote(null)
  }

  const speakSelection = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast('当前环境不支持听书')
      return
    }
    const sents = splitSentences(text)
    ttsSentencesRef.current = sents
    setTtsSentences(sents)
    setTtsIdx(0)
    setTtsOpen(true)
    setTtsPlaying(true)
    speakSentence(0)
    clearSel()
  }

  // ===== 书签 =====
  const allBookmarks = useBookmarkStore((s) => s.bookmarks)
  const bookmarks = useMemo(
    () => (book ? allBookmarks.filter((b) => b.bookId === book.id) : []),
    [allBookmarks, book],
  )
  const hasBookmark = book ? bookmarks.some((b) => b.chapterIndex === currentIndex) : false
  const allAnnotations = useAnnotationStore((s) => s.annotations)
  const chapterAnns = useMemo(
    () => (book ? allAnnotations.filter((a) => a.bookId === book.id && a.chapterIndex === currentIndex) : []),
    [allAnnotations, book, currentIndex],
  )
  const bookAnnotations = useMemo(
    () => (book ? allAnnotations.filter((a) => a.bookId === book.id) : []),
    [allAnnotations, book],
  )

  const toggleBookmark = () => {
    if (!book) return
    const store = useBookmarkStore.getState()
    if (store.has(book.id, currentIndex)) {
      const existing = store.byBook(book.id).find((b) => b.chapterIndex === currentIndex)
      if (existing) store.remove(existing.id)
      toast('已移除书签')
    } else {
      store.add({
        bookId: book.id,
        chapterIndex: currentIndex,
        chapterTitle: chapter?.title ?? '',
        excerpt: paragraphs[0]?.slice(0, 40),
      })
      toast('已添加书签')
    }
  }

  const jumpToBookmark = (chapterIndex: number) => {
    setDrawerOpen(false)
    loadChapter(chapterIndex)
  }

  // ===== 全书搜索 =====
  const runBookSearch = async (key: string) => {
    setSearchKey(key)
    if (!key.trim() || !book) {
      setSearchResults([])
      return
    }
    const results: typeof searchResults = []
    const k = key.trim()
    if (isLocal) {
      const chaps = useLocalBookStore.getState().getChapters(book.id) || []
      chaps.forEach((c, idx) => {
        const pos = c.content.indexOf(k)
        if (pos >= 0) results.push({ chapterIndex: idx, title: c.title, snippet: makeSnippet(c.content, pos, k.length) })
      })
    } else {
      for (const ch of chapters) {
        const txt = await getCachedChapter(book.id, ch.index)
        if (txt) {
          const pos = txt.indexOf(k)
          if (pos >= 0) results.push({ chapterIndex: ch.index, title: ch.title, snippet: makeSnippet(txt, pos, k.length) })
        }
      }
    }
    setSearchResults(results)
  }

  const openSearch = () => {
    setSearchOpen(true)
    setSel(null)
  }
  const closeSearch = () => {
    setSearchOpen(false)
    setSearchResults([])
    setSearchKey('')
  }
  const jumpToSearchResult = (chapterIndex: number) => {
    closeSearch()
    loadChapter(chapterIndex)
  }

  if (!book || (!source && !isLocal)) {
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
    <div className="reader" data-reader-theme={theme} ref={readerRef}>
      {/* 亮度遮罩 */}
      {brightness < 1 && <div className="reader-dim" style={{ opacity: 1 - brightness }} />}

      {/* 顶部控件 */}
      <div className={`reader-top ${uiVisible ? '' : 'reader-hidden'}`}>
        <button className="icon-btn" aria-label="返回" onClick={() => navigate(-1)}>
          <IconChevronLeft size={24} stroke={1.5} />
        </button>
        <div className="reader-top-title">{book.title}</div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="icon-btn" aria-label="搜索" onClick={openSearch}>
            <IconSearch size={22} stroke={1.5} />
          </button>
          <button
            className="icon-btn"
            aria-label="书签"
            onClick={toggleBookmark}
            style={hasBookmark ? { color: 'var(--color-primary)' } : undefined}
          >
            <IconBookmark size={22} stroke={1.5} />
          </button>
          <button className="icon-btn" aria-label="目录" onClick={() => { setDrawerTab('toc'); setDrawerOpen(true) }}>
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
          onScroll={() => {
            onScroll()
            if (sel) setSel(null)
          }}
          onMouseUp={handleSelectionEnd}
          onTouchEnd={handleSelectionEnd}
        >
          <div className="reader-chapter-name">{chapter?.title}</div>
          {paragraphs.map((p, i) => (
            <p key={i} className="reader-paragraph">
              {renderHighlights(p, chapterAnns)}
            </p>
          ))}
        </div>
      ) : (
        <div
          className="reader-page"
          style={{ paddingLeft: padding, paddingRight: padding }}
          onMouseUp={handleSelectionEnd}
          onTouchEnd={handleSelectionEnd}
        >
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
                {renderHighlights(p, chapterAnns)}
              </p>
            ))}
          </div>
          <div className="reader-tap-layer">
            <div className="reader-tap-zone" onClick={() => goPage(-1)} />
            <div
              className="reader-tap-zone-center"
              onClick={() => {
                setUiVisible((v) => !v)
                setSel(null)
              }}
            />
            <div className="reader-tap-zone" onClick={() => goPage(1)} />
          </div>
        </div>
      )}

      {/* 底部控件（听书时让位给 TTS 条） */}
      {!ttsOpen && (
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
            <button className="reader-page-btn tap" onClick={startTts} aria-label="听书">
              <IconVolume size={16} stroke={1.5} />
              听书
            </button>
          </div>
        </div>
      )}

      {/* TTS 听书控制条 */}
      {ttsOpen && (
        <div className="tts-bar">
          <div className="tts-progress">
            <span className="tts-time">{ttsIdx + 1}</span>
            <div className="progress">
              <div
                className="progress-fill"
                style={{ width: `${ttsSentences.length > 1 ? (ttsIdx / (ttsSentences.length - 1)) * 100 : 100}%` }}
              />
            </div>
            <span className="tts-time">{ttsSentences.length}</span>
          </div>
          <div className="tts-controls">
            <button className="tts-btn" onClick={changeRate} aria-label="语速">
              {ttsRate.toFixed(1)}x
            </button>
            <button className="tts-play" onClick={toggleTts} aria-label={ttsPlaying ? '暂停' : '播放'}>
              {ttsPlaying ? <IconPlayerPause size={22} stroke={1.5} /> : <IconPlayerPlay size={22} stroke={1.5} />}
            </button>
            <button className="tts-btn" onClick={closeTts} aria-label="关闭">
              <IconX size={20} stroke={1.5} />
            </button>
          </div>
        </div>
      )}

      {/* 选择工具条 */}
      {sel && (
        <div
          className="sel-toolbar"
          style={{ left: sel.x, top: sel.y, transform: 'translate(-50%, -100%)' }}
          onMouseDown={(e) => e.preventDefault()}
        >
          <button className="sel-btn" aria-label="复制" onClick={() => { navigator.clipboard?.writeText(sel.text); toast('已复制'); clearSel() }}>
            <IconCopy size={18} stroke={1.5} />
          </button>
          <button className="sel-btn" aria-label="划线" onClick={() => doHighlight('primary')}>
            <IconHighlight size={18} stroke={1.5} />
          </button>
          <button className="sel-btn" aria-label="笔记" onClick={openNote}>
            <IconNote size={18} stroke={1.5} />
          </button>
          <button className="sel-btn" aria-label="听此段" onClick={() => speakSelection(sel.text)}>
            <IconVolume size={18} stroke={1.5} />
          </button>
        </div>
      )}

      {/* 批注输入气泡 */}
      {note && (
        <div
          className="note-bubble"
          style={{ left: note.x, top: note.y, transform: 'translate(-50%, -100%)' }}
        >
          <div className="note-bubble-head">为这段添加批注</div>
          <div className="note-bubble-text">{note.text}</div>
          <textarea
            className="field-input"
            style={{ marginTop: 10, minHeight: 64 }}
            placeholder="写下你的想法…"
            value={noteValue}
            onChange={(e) => setNoteValue(e.target.value)}
          />
          <div className="note-bubble-actions">
            <button className="btn btn-sm" onClick={saveNote}>
              保存
            </button>
            <button className="btn btn-ghost tap" style={{ padding: '7px 14px' }} onClick={() => setNote(null)}>
              取消
            </button>
          </div>
        </div>
      )}

      {/* 全书搜索浮层 */}
      {searchOpen && (
        <div className="book-search">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px', borderBottom: '1px solid var(--divider)' }}>
            <div className="search-box" style={{ flex: 1 }}>
              <IconSearch size={18} stroke={1.5} />
              <input
                autoFocus
                value={searchKey}
                placeholder="搜索本书内容"
                onChange={(e) => runBookSearch(e.target.value)}
              />
            </div>
            <button className="icon-btn tap" aria-label="关闭" onClick={closeSearch}>
              <IconX size={22} stroke={1.5} />
            </button>
          </div>
          {!isLocal && (
            <div className="li-sub" style={{ padding: '4px 16px 8px' }}>
              仅检索已缓存章节（在线书源建议先阅读相关章节）
            </div>
          )}
          <div className="bs-list">
            {searchResults.length === 0 ? (
              <div className="empty-hint">{searchKey ? '没有匹配内容' : '输入关键词检索全书'}</div>
            ) : (
              searchResults.map((r, i) => (
                <button key={i} className="list-item card bs-item tap" onClick={() => jumpToSearchResult(r.chapterIndex)}>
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
      )}

      {/* 目录 / 书签 / 笔记 抽屉 */}
      <div className={`drawer-mask ${drawerOpen ? 'open' : ''}`} onClick={() => setDrawerOpen(false)} />
      <div className={`drawer ${drawerOpen ? 'open' : ''}`}>
        <div className="drawer-head">
          <div className="seg" style={{ flex: 1 }}>
            <button className={`seg-item tap ${drawerTab === 'toc' ? 'seg-item-active' : ''}`} onClick={() => setDrawerTab('toc')}>
              目录
            </button>
            <button className={`seg-item tap ${drawerTab === 'bookmark' ? 'seg-item-active' : ''}`} onClick={() => setDrawerTab('bookmark')}>
              书签
            </button>
            <button className={`seg-item tap ${drawerTab === 'note' ? 'seg-item-active' : ''}`} onClick={() => setDrawerTab('note')}>
              笔记
            </button>
          </div>
          <button className="icon-btn tap" aria-label="关闭" onClick={() => setDrawerOpen(false)}>
            <IconX size={20} stroke={1.5} />
          </button>
        </div>

        {drawerTab === 'toc' && (
          <div className="toc-progress">
            <span className="pct">已读 {currentIndex + 1}</span>
            <div className="progress" style={{ flex: 1 }}>
              <div className="progress-fill" style={{ width: `${chapters.length ? ((currentIndex + 1) / chapters.length) * 100 : 0}%` }} />
            </div>
            <span className="pct">共 {chapters.length}</span>
          </div>
        )}

        {drawerTab === 'toc' && (
          <CatalogList
            chapters={chapters}
            activeIndex={currentIndex}
            height={Math.min(chapters.length * 46, 460)}
            onSelect={(i) => {
              loadChapter(i)
              setDrawerOpen(false)
            }}
          />
        )}

        {drawerTab === 'bookmark' && (
          <div className="bm-list">
            <button
              className="list-item card tap"
              style={{ marginTop: 8 }}
              onClick={() => { toggleBookmark(); }}
            >
              <span className="li-icon">
                <IconBookmark size={20} stroke={1.5} />
              </span>
              <span className="li-main">
                <span className="li-title">在「{chapter?.title}」添加书签</span>
                <span className="li-sub">{hasBookmark ? '当前章已有书签，点击移除' : '标记当前阅读位置'}</span>
              </span>
            </button>
            {bookmarks.length === 0 ? (
              <div className="empty-hint">还没有书签</div>
            ) : (
              bookmarks.map((b) => (
                <div key={b.id} className="list-item card bm-item">
                  <span className="li-icon">
                    <IconBookmark size={20} stroke={1.5} />
                  </span>
                  <span
                    className="li-main tap"
                    onClick={() => jumpToBookmark(b.chapterIndex)}
                  >
                    <span className="li-title">{b.chapterTitle || `第 ${b.chapterIndex + 1} 章`}</span>
                    <span className="li-sub">{b.excerpt || `第 ${b.chapterIndex + 1} 章`}</span>
                  </span>
                  <button
                    className="li-icon bm-del tap"
                    aria-label="删除"
                    onClick={() => useBookmarkStore.getState().remove(b.id)}
                  >
                    <IconTrash size={18} stroke={1.5} />
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {drawerTab === 'note' && (
          <div className="bm-list">
            {bookAnnotations.length === 0 ? (
              <div className="empty-hint">还没有批注与划线</div>
            ) : (
              bookAnnotations
                .slice()
                .reverse()
                .map((a) => (
                  <div key={a.id} className="list-item card bm-item">
                    <span className="li-icon">
                      <IconNote size={20} stroke={1.5} style={{ color: a.type === 'mint' ? 'var(--color-mint)' : 'var(--color-primary)' }} />
                    </span>
                    <span
                      className="li-main tap"
                      onClick={() => { setDrawerOpen(false); loadChapter(a.chapterIndex) }}
                    >
                      <span className="li-title">{a.text}</span>
                      <span className="li-sub">{a.note ? `批注：${a.note}` : `第 ${a.chapterIndex + 1} 章划线`}</span>
                    </span>
                    <button
                      className="li-icon bm-del tap"
                      aria-label="删除"
                      onClick={() => useAnnotationStore.getState().remove(a.id)}
                    >
                      <IconTrash size={18} stroke={1.5} />
                    </button>
                  </div>
                ))
            )}
          </div>
        )}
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
                  <button className="tap" onClick={() => update({ fontSize: clamp(fontSize - 1, 12, 32) })}>
                    A-
                  </button>
                  <span className="val">{fontSize}px</span>
                  <button className="tap" onClick={() => update({ fontSize: clamp(fontSize + 1, 12, 32) })}>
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

      {/* 选择/批注时点击空白关闭 */}
      {sel && <div className="book-search-mask" onClick={clearSel} />}
    </div>
  )
}
