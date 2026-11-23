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
  IconClock,
  IconDownload,
  IconExchange,
  IconDotsVertical,
} from '@tabler/icons-react'
import '@/styles/reader.css'
import { useReaderStore, READER_FONT_CSS } from '@/store/useReaderStore'
import { useBookStore } from '@/store/useBookStore'
import { useSourceStore } from '@/store/useSourceStore'
import { useAnnotationStore } from '@/store/useAnnotationStore'
import { useBookmarkStore } from '@/store/useBookmarkStore'
import { useReadingDataStore } from '@/store/useReadingDataStore'
import { useLocalBookStore } from '@/store/useLocalBookStore'
import { getChapterContent, getCatalog, cacheBook } from '@/services/bookService'
import { SourceSwitchSheet } from '@/components/SourceSwitchSheet'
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

/** 秒 → m:ss */
function formatSleep(s: number): string {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${sec.toString().padStart(2, '0')}`
}

/** 识别带 # 标记的标题块（epub/md 解析产物），返回层级与文本 */
function parseBlockHeading(p: string): { level: number; text: string } | null {
  const m = p.match(/^(#{1,6})\s+(.+?)\s*$/)
  if (m && p.length <= 120) return { level: m[1].length, text: m[2] }
  return null
}

/** 场景分隔符：*** / --- / ___ / ~~~ / ※※※ / ••• 等（单行重复字符 ≥3） */
function isSeparator(p: string): boolean {
  const t = p.trim().replace(/\s+/g, '')
  if (t.length < 3) return false
  const ch = t[0]
  if ('*_-~•·※='.includes(ch)) {
    return t.split('').every((c) => c === ch)
  }
  return false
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
  const switchSource = useBookStore((s) => s.switchSource)
  const setCachedAll = useBookStore((s) => s.setCachedAll)
  const clearUpdate = useBookStore((s) => s.clearUpdate)
  const getSource = useSourceStore((s) => s.getSource)

  const {
    theme,
    mode,
    fontSize,
    lineHeight,
    fontFamily,
    padding,
    brightness,
    pageAnim,
    ttsRate,
    autoReadSeconds,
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
  const [moreOpen, setMoreOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('toc')
  const [searchOpen, setSearchOpen] = useState(false)
  const [lineWidth, setLineWidth] = useState(initialPercent)
  const [pages, setPages] = useState(1)
  const [pageIndex, setPageIndex] = useState(0)

  // 换源 / 缓存全书
  const [sourceSheetOpen, setSourceSheetOpen] = useState(false)
  const [caching, setCaching] = useState(false)
  const [cacheDone, setCacheDone] = useState(0)

  // TTS 听书
  const [ttsOpen, setTtsOpen] = useState(false)
  const [ttsPlaying, setTtsPlaying] = useState(false)
  const [ttsSentences, setTtsSentences] = useState<string[]>([])
  const [ttsIdx, setTtsIdx] = useState(0)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const ttsSentencesRef = useRef<string[]>([])
  const ttsRateRef = useRef(1)
  useEffect(() => {
    ttsRateRef.current = ttsRate
  }, [ttsRate])

  // 选择工具条 / 批注气泡
  const [sel, setSel] = useState<{ text: string; x: number; y: number } | null>(null)
  const [note, setNote] = useState<{ text: string; x: number; y: number } | null>(null)
  const [noteValue, setNoteValue] = useState('')
  const readerRef = useRef<HTMLDivElement>(null)

  // 轻点屏幕 toggle 控件：记录 pointer down 坐标
  const pointerStartRef = useRef<{ x: number; y: number; t: number } | null>(null)
  // 滚动隐藏控件：记录上次 scrollTop
  const lastScrollTopRef = useRef<number | null>(null)

  // 全书搜索
  const [searchKey, setSearchKey] = useState('')
  const [searchResults, setSearchResults] = useState<
    {
      chapterIndex: number
      title: string
      paraIndex: number
      localStart: number
      localEnd: number
      snippet: { before: string; match: string; after: string }
    }[]
  >([])
  const [searchTotal, setSearchTotal] = useState(0)
  /** 搜索结果游标：当前定位到第几处（-1 表示尚未定位） */
  const [searchCursor, setSearchCursor] = useState(-1)
  const [findHi, setFindHi] = useState<{
    chapterIndex: number
    paraIndex: number
    localStart: number
    localEnd: number
  } | null>(null)
  const findHiTimer = useRef<number | null>(null)
  const findHiRef = useRef(findHi)
  findHiRef.current = findHi
  /** 全书搜索 token：关闭搜索/换关键词时使在途串行搜索失效 */
  const searchTokenRef = useRef(0)

  const scrollRef = useRef<HTMLDivElement>(null)
  const pageInnerRef = useRef<HTMLDivElement>(null)
  /** 正文请求序号：自动翻章/换源时丢弃旧请求响应 */
  const chapterReqRef = useRef(0)
  const restoredRef = useRef(false)
  const prevIndexRef = useRef(currentIndex)
  const currentIndexRef = useRef(currentIndex)
  const bookIdRef = useRef(book?.id)
  const lineWidthRef = useRef(lineWidth)
  currentIndexRef.current = currentIndex
  bookIdRef.current = book?.id
  lineWidthRef.current = lineWidth

  // 镜像 ref（供自动阅读 / 睡眠定时在异步回调中读取最新值）
  const pagesRef = useRef(pages)
  pagesRef.current = pages
  const pageIndexRef = useRef(pageIndex)
  pageIndexRef.current = pageIndex
  const chaptersRef = useRef(chapters)
  chaptersRef.current = chapters
  const loadingRef = useRef(loading)
  loadingRef.current = loading
  const voicesRef = useRef(voices)
  voicesRef.current = voices
  const autoReadSecondsRef = useRef(autoReadSeconds)
  autoReadSecondsRef.current = autoReadSeconds

  // 自动阅读
  const [autoRead, setAutoRead] = useState(false)
  const autoReadRaf = useRef<number | null>(null)
  const autoReadTimer = useRef<number | null>(null)

  // 睡眠定时
  const [sleepLeft, setSleepLeft] = useState<number | null>(null)
  const [sleepPreset, setSleepPreset] = useState<number | null>(null)
  const sleepTimerRef = useRef<number | null>(null)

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
    const p = max > 0 ? el.scrollTop / max : 1
    setLineWidth(p)
    saveThrottled(p)

    // 用户主动滚动超过阈值时自动收起顶部/底部控件
    const last = lastScrollTopRef.current
    lastScrollTopRef.current = el.scrollTop
    if (!uiVisible || last == null) return
    if (Math.abs(el.scrollTop - last) > 12) {
      setUiVisible(false)
    }
  }

  const goPage = (delta: number) => {
    setPageIndex((prev) => {
      const next = clamp(prev + delta, 0, pages - 1)
      if (next === prev) {
        if (delta < 0 && currentIndex > 0) loadChapter(currentIndex - 1)
        else if (delta > 0 && currentIndex < chapters.length - 1) loadChapter(currentIndex + 1)
        return prev
      }
      const p = pages > 1 ? next / (pages - 1) : 1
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
    // 只依赖 id：updateMeta 会改 book 引用，若依赖整个 book 会无限触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.id, isLocal])

  /* 在线书籍：未携带目录则自行拉取（cancelled 防卸载/换源后旧目录覆盖） */
  useEffect(() => {
    if (chapters.length > 0 || !book || !source) return
    let cancelled = false
    getCatalog(source, book.bookUrl)
      .then((list) => {
        if (cancelled) return
        setChapters(list)
        if (book.id) updateMeta(book.id, { totalChapters: list.length })
      })
      .catch(() => {
        if (!cancelled) toast('目录加载失败')
      })
    return () => {
      cancelled = true
    }
    // source 由 bookUrl 派生；chapters.length 变化只触发一次拉取，补 bookUrl 以覆盖换源
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.id, book?.bookUrl, source, chapters.length])

  const loadChapter = useCallback(
    (index: number) => {
      if (!book || chapters.length === 0) return
      const idx = clamp(index, 0, chapters.length - 1)
      addReadingMinutes()
      setCurrentIndex(idx)
      // 仅更新章节索引，不重置位置为 0（位置由滚动/翻页事件更新，
      // 此处写 0 会与 saveThrottled 竞态导致进度被覆盖回初始值）
      updateProgress(book.id, idx)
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
      const req = ++chapterReqRef.current
      getChapterContent(source, book.id, chapters[idx])
        .then((text) => {
          if (req !== chapterReqRef.current) return
          setContent(text)
          setLoading(false)
        })
        .catch(() => {
          if (req !== chapterReqRef.current) return
          setError(true)
          setLoading(false)
        })
    },
    // loadChapter 依赖 book/chapters 对象；补全会导致"更新进度→改引用→再加载"循环，
    // 故只依赖稳定值，内容读取走 useCallback 闭包内的最新快照
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [book, source, chapters, isLocal, updateProgress, addReadingMinutes],
  )

  /* 进入阅读即清除该书的更新提醒 */
  useEffect(() => {
    if (book?.id) clearUpdate(book.id)
  }, [book?.id, clearUpdate])

  /** 整本缓存：逐章拉取写入本地 */
  const handleCacheAll = async () => {
    if (!source || !book || caching) return
    setCaching(true)
    setCacheDone(0)
    try {
      const total = await cacheBook(source, book.bookUrl, book.id, (done) => setCacheDone(done))
      setCachedAll(book.id, true)
      toast(`已缓存全书（${total} 章）`)
    } catch {
      toast('缓存失败，请检查网络')
    } finally {
      setCaching(false)
    }
  }

  /** 换源：执行切换 + 清旧缓存；目录 effect 会随 bookUrl 变化重新拉取 */
  const handleSwitch = (alt: { sourceId: string; sourceName: string; bookUrl: string }) => {
    if (!book) return
    switchSource(book.id, alt)
    setSourceSheetOpen(false)
    setChapters([])
    setLoading(true)
    toast('已切换书源，正在刷新目录…')
  }

  /* 章节变化 → 加载内容；离开命中章节时清除高亮 */
  useEffect(() => {
    if (chapters.length === 0 || !book) return
    if (findHiRef.current && findHiRef.current.chapterIndex !== currentIndex) {
      setFindHi(null)
      if (findHiTimer.current) {
        clearTimeout(findHiTimer.current)
        findHiTimer.current = null
      }
    }
    loadChapter(currentIndex)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, chapters.length])

  /* 内容渲染后：还原阅读位置 + 计算翻页页数（不含 findHi，避免搜索切换重置页码） */
  useLayoutEffect(() => {
    if (loading || !content) return
    if (mode === 'scroll' && scrollRef.current) {
      const el = scrollRef.current
      const max = el.scrollHeight - el.clientHeight
      if (!restoredRef.current) {
        el.scrollTop = initialPercent * max
        setLineWidth(max > 0 ? initialPercent : 1)
        // 仅在有历史进度时回写（避免首次阅读时用 0 覆盖已有滚动位置）
        if (book && initialPercent > 0) updateProgress(book.id, currentIndex, max > 0 ? initialPercent : 1)
        restoredRef.current = true
      } else if (prevIndexRef.current !== currentIndex) {
        el.scrollTop = 0
        setLineWidth(max > 0 ? 0 : 1)
      }
      prevIndexRef.current = currentIndex
    } else if (mode === 'page' && pageInnerRef.current) {
      const w = pageInnerRef.current.scrollWidth
      const total = Math.max(1, Math.round(w / window.innerWidth))
      setPages(total)
      if (!restoredRef.current) {
        const p = initialPercent > 0 ? Math.round(initialPercent * (total - 1)) : 0
        setPageIndex(p)
        setLineWidth(total > 1 ? initialPercent : 1)
        restoredRef.current = true
      } else {
        setPageIndex(0)
        setLineWidth(total > 1 ? 0 : 1)
      }
      prevIndexRef.current = currentIndex
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, mode, loading])

  /* 搜索命中定位（独立 effect：findHi 变化不触发上面的页码重置） */
  useLayoutEffect(() => {
    if (loading || !content || !findHi || findHi.chapterIndex !== currentIndex) return
    const cont = mode === 'scroll' ? scrollRef.current : pageInnerRef.current
    const node = cont?.querySelector(`[data-pidx="${findHi.paraIndex}"]`) as HTMLElement | null
    if (!node) return
    if (mode === 'scroll' && scrollRef.current) {
      const top = node.offsetTop - scrollRef.current.clientHeight / 3
      scrollRef.current.scrollTop = Math.max(0, top)
    } else if (mode === 'page' && pageInnerRef.current) {
      const totalPages = Math.max(1, Math.round(pageInnerRef.current.scrollWidth / window.innerWidth))
      const page = clamp(Math.round(node.offsetLeft / window.innerWidth), 0, totalPages - 1)
      setPageIndex(page)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [findHi, content, mode, currentIndex, loading])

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
        // 用 lineWidthRef 读取最新进度，避免闭包捕获初始值导致进度被覆盖回 0
        updateProgress(bookIdRef.current, currentIndexRef.current, lineWidthRef.current)
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      if (findHiTimer.current) clearTimeout(findHiTimer.current)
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
    const vuri = useReaderStore.getState().ttsVoice
    if (vuri) {
      const v = voicesRef.current.find((x) => x.voiceURI === vuri)
      if (v) u.voice = v
    }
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
    // 朗读启动统一交给下方 [content, ttsOpen, loading] effect，避免双启动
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
    update({ ttsRate: next })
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

  // ===== 自动阅读 =====
  const stopAutoRead = useCallback(() => {
    if (autoReadRaf.current != null) {
      cancelAnimationFrame(autoReadRaf.current)
      autoReadRaf.current = null
    }
    if (autoReadTimer.current != null) {
      clearInterval(autoReadTimer.current)
      autoReadTimer.current = null
    }
    setAutoRead(false)
  }, [])

  const startAutoRead = useCallback(() => {
    if (typeof window === 'undefined') return
    if (ttsOpen) {
      toast('听书时无法自动阅读')
      return
    }
    if (loadingRef.current) {
      toast('章节加载中，请稍候')
      return
    }
    setAutoRead(true)
    if (mode === 'scroll') {
      const node = scrollRef.current
      if (!node) return
      let last = performance.now()
      const tick = (now: number) => {
        const dt = (now - last) / 1000
        last = now
        const el = scrollRef.current
        if (!el) {
          stopAutoRead()
          return
        }
        if (loadingRef.current) {
          autoReadRaf.current = requestAnimationFrame(tick)
          return
        }
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2
        if (atBottom) {
          if (currentIndexRef.current < chaptersRef.current.length - 1) {
            loadChapter(currentIndexRef.current + 1)
            last = performance.now()
            autoReadRaf.current = requestAnimationFrame(tick)
            return
          }
          stopAutoRead()
          toast('已读完本书')
          return
        }
        el.scrollTop += (el.clientHeight / autoReadSecondsRef.current) * dt
        autoReadRaf.current = requestAnimationFrame(tick)
      }
      autoReadRaf.current = requestAnimationFrame(tick)
    } else {
      const autoFlip = () => {
        const ci = currentIndexRef.current
        const pi = pageIndexRef.current
        const pg = pagesRef.current
        if (pi < pg - 1) {
          goPage(1)
        } else if (ci < chaptersRef.current.length - 1) {
          loadChapter(ci + 1)
        } else {
          stopAutoRead()
          toast('已读完本书')
        }
      }
      autoReadTimer.current = window.setInterval(
        autoFlip,
        Math.max(1, autoReadSecondsRef.current) * 1000,
      )
    }
  }, [mode, ttsOpen, loadChapter, goPage, stopAutoRead])

  const toggleAutoRead = () => {
    if (autoRead) stopAutoRead()
    else startAutoRead()
  }

  // ===== 睡眠定时 =====
  const finishSleep = useCallback(() => {
    stopAutoRead()
    closeTts()
    toast('已到睡眠时间，已为你暂停')
  }, [stopAutoRead])

  const startSleep = (mins: number) => {
    if (sleepTimerRef.current != null) clearInterval(sleepTimerRef.current)
    setSleepLeft(mins * 60)
    sleepTimerRef.current = window.setInterval(() => {
      setSleepLeft((s) => {
        if (s == null) return null
        if (s <= 1) {
          if (sleepTimerRef.current != null) {
            clearInterval(sleepTimerRef.current)
            sleepTimerRef.current = null
          }
          finishSleep()
          setSleepPreset(null)
          return null
        }
        return s - 1
      })
    }, 1000)
  }

  const stopSleep = () => {
    if (sleepTimerRef.current != null) clearInterval(sleepTimerRef.current)
    sleepTimerRef.current = null
    setSleepLeft(null)
    setSleepPreset(null)
  }

  const applySleep = (mins: number | null) => {
    if (mins == null) stopSleep()
    else {
      startSleep(mins)
      setSleepPreset(mins)
    }
  }

  /* 枚举可用语音（用于听书音色选择） */
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const synth = window.speechSynthesis
    const load = () => setVoices(synth.getVoices())
    load()
    if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', load)
    return () => {
      if (typeof synth.removeEventListener === 'function') synth.removeEventListener('voiceschanged', load)
    }
  }, [])

  /* 卸载时清理自动阅读 / 睡眠定时计时器 */
  useEffect(() => {
    return () => {
      if (autoReadRaf.current != null) cancelAnimationFrame(autoReadRaf.current)
      if (autoReadTimer.current != null) clearInterval(autoReadTimer.current)
      if (sleepTimerRef.current != null) clearInterval(sleepTimerRef.current)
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

  const onReaderPointerDown = (e: React.PointerEvent) => {
    pointerStartRef.current = { x: e.clientX, y: e.clientY, t: Date.now() }
  }

  const onReaderPointerUp = (e: React.PointerEvent) => {
    const start = pointerStartRef.current
    pointerStartRef.current = null
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    const dt = Date.now() - start.t
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8 || dt > 300) return

    // 点击交互元素/浮层时不 toggle
    const target = e.target as HTMLElement
    if (
      target.closest(
        'button, a, input, select, textarea, .sel-toolbar, .note-bubble, .tts-bar, .reader-bottom, .reader-top, .reader-tap-zone, .drawer, .sheet, .sheet-mask, .book-search',
      )
    )
      return

    // 优先关闭选择工具条 / 批注气泡
    if (sel) {
      clearSel()
      return
    }
    if (note) {
      setNote(null)
      return
    }

    // 如果正在文字选择，不 toggle（让 handleSelectionEnd 处理批注）
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed) return

    setUiVisible((v) => !v)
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

  // ===== 全书搜索（列出全部匹配 + 记录段落偏移以供精确定位） =====
  const runBookSearch = async (key: string) => {
    setSearchKey(key)
    const token = ++searchTokenRef.current
    if (!key.trim() || !book) {
      setSearchResults([])
      setSearchTotal(0)
      setFindHi(null)
      return
    }
    const results: typeof searchResults = []
    const k = key.trim()
    let total = 0
    const MAX = 80
    const collect = (txt: string, chapterIndex: number, title: string) => {
      if (results.length >= MAX) return
      const paras = txt.split(/\n{2,}/).filter((p) => p.trim().length > 0)
      const starts: number[] = []
      let cum = 0
      for (const p of paras) {
        starts.push(cum)
        cum += p.length + 2
      }
      let pos = txt.indexOf(k)
      while (pos >= 0) {
        total += 1
        if (results.length < MAX) {
          let pi = 0
          while (pi < paras.length && !(pos >= starts[pi] && pos < starts[pi] + paras[pi].length)) pi += 1
          if (pi < paras.length) {
            const localStart = pos - starts[pi]
            results.push({
              chapterIndex,
              title,
              paraIndex: pi,
              localStart,
              localEnd: localStart + k.length,
              snippet: makeSnippet(txt, pos, k.length),
            })
          }
        }
        pos = txt.indexOf(k, pos + k.length)
      }
    }
    if (isLocal) {
      const chaps = useLocalBookStore.getState().getChapters(book.id) || []
      chaps.forEach((c, idx) => collect(c.content, idx, c.title))
    } else {
      for (const ch of chapters) {
        if (token !== searchTokenRef.current) return
        const txt = await getCachedChapter(book.id, ch.index)
        if (token !== searchTokenRef.current) return
        if (txt) collect(txt, ch.index, ch.title)
      }
    }
    if (token !== searchTokenRef.current) return
    setSearchResults(results)
    setSearchTotal(total)
    setSearchCursor(-1)
  }

  const openSearch = () => {
    setSearchOpen(true)
    setSel(null)
  }
  const closeSearch = () => {
    searchTokenRef.current++
    setSearchOpen(false)
    setSearchResults([])
    setSearchKey('')
    setFindHi(null)
    if (findHiTimer.current) {
      clearTimeout(findHiTimer.current)
      findHiTimer.current = null
    }
  }
  /** 跳转到搜索结果的某一处（持久高亮，不自动消失，便于上一处/下一处循环） */
  const gotoSearch = (i: number) => {
    if (i < 0 || i >= searchResults.length) return
    const r = searchResults[i]
    setSearchCursor(i)
    setFindHi({
      chapterIndex: r.chapterIndex,
      paraIndex: r.paraIndex,
      localStart: r.localStart,
      localEnd: r.localEnd,
    })
    loadChapter(r.chapterIndex)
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

  const controlsVisible = uiVisible || autoRead
  // 底栏 / TTS 条显示时需为底部预留安全内边距，避免遮挡末屏文字
  const bottomSafe = uiVisible || autoRead || ttsOpen

  /* 段落渲染：带 # 标记的为标题（epub/md 解析所得），否则为正文 */
  const renderBlock = (p: string, i: number) => {
    const imgM = p.match(/^!\[\[IMG:(.+?)\]\]$/)
    if (imgM) {
      return <img key={i} className="rc-img" src={imgM[1]} alt="" loading="lazy" />
    }
    if (isSeparator(p)) {
      return <div key={i} className="rc-sep" aria-hidden />
    }
    const h = parseBlockHeading(p)
    if (h) {
      const tier = h.level <= 2 ? 1 : h.level <= 4 ? 2 : 3
      if (tier === 1)
        return (
          <h2 key={i} className="rc-h1">
            {renderHighlights(h.text, chapterAnns)}
          </h2>
        )
      if (tier === 2)
        return (
          <h3 key={i} className="rc-h2">
            {renderHighlights(h.text, chapterAnns)}
          </h3>
        )
      return (
        <h4 key={i} className="rc-h3">
          {renderHighlights(h.text, chapterAnns)}
        </h4>
      )
    }
    let inner: React.ReactNode = renderHighlights(p, chapterAnns)
    if (findHi && findHi.chapterIndex === currentIndex && findHi.paraIndex === i) {
      const before = p.slice(0, findHi.localStart)
      const match = p.slice(findHi.localStart, findHi.localEnd)
      const after = p.slice(findHi.localEnd)
      inner = (
        <>
          {renderHighlights(before, chapterAnns)}
          <mark className="hl-find">{match}</mark>
          {renderHighlights(after, chapterAnns)}
        </>
      )
    }
    return (
      <p key={i} className="reader-paragraph" data-pidx={i}>
        {inner}
      </p>
    )
  }

  return (
    <div
      className="reader"
      data-reader-theme={theme}
      data-controls={bottomSafe ? 'on' : 'off'}
      ref={readerRef}
      onPointerDown={onReaderPointerDown}
      onPointerUp={onReaderPointerUp}
    >
      {/* 亮度遮罩 */}
      {brightness < 1 && <div className="reader-dim" style={{ opacity: 1 - brightness }} />}

      {/* 睡眠定时胶囊（常驻可见） */}
      {sleepLeft != null && (
        <div
          className="sleep-pill"
          style={{
            position: 'absolute',
            top: 'max(14px, env(safe-area-inset-top, 0))',
            right: 16,
            zIndex: 25,
          }}
          onClick={stopSleep}
        >
          <IconClock size={14} stroke={1.5} />
          <span className="sp-time">{formatSleep(sleepLeft)}</span>
          <span className="sp-x">
            <IconX size={12} stroke={1.5} />
          </span>
        </div>
      )}

      {/* 顶部控件：flex 三栏，书名自适应截断，避免与按钮重叠 */}
      <div className={`reader-top ${uiVisible ? '' : 'reader-hidden'}`}>
        <button className="icon-btn" aria-label="返回" onClick={() => navigate(-1)}>
          <IconChevronLeft size={24} stroke={1.5} />
        </button>
        <div className="reader-top-title" title={book.title}>{book.title}</div>
        <div className="reader-top-actions">
          <button className="icon-btn" aria-label="搜索" onClick={openSearch}>
            <IconSearch size={22} stroke={1.5} />
          </button>
          <button className="icon-btn" aria-label="阅读设置" onClick={() => navigate('/reader-settings')}>
            <IconSettings size={22} stroke={1.5} />
          </button>
          <button className="icon-btn" aria-label="更多" onClick={() => setMoreOpen(true)}>
            <IconDotsVertical size={22} stroke={1.5} />
          </button>
        </div>
      </div>

      {!isLocal && book && (
        <SourceSwitchSheet
          open={sourceSheetOpen}
          title={book.title}
          current={{
            sourceId: book.sourceId,
            sourceName: source?.name ?? '未知源',
            bookUrl: book.bookUrl,
          }}
          alts={shelfBook?.altSources ?? []}
          onClose={() => setSourceSheetOpen(false)}
          onSwitch={handleSwitch}
        />
      )}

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
          <h1 className="rc-title">{chapter?.title}</h1>
          {paragraphs.map((p, i) => renderBlock(p, i))}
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
            data-anim={pageAnim}
            style={{
              ...contentStyle,
              transform: `translateX(-${pageIndex * 100}vw)`,
            }}
          >
            <h1 className="rc-title">{chapter?.title}</h1>
            {paragraphs.map((p, i) => renderBlock(p, i))}
          </div>
          <div className="reader-tap-layer">
            <div
              className="reader-tap-zone"
              onClick={() => {
                if (autoRead) stopAutoRead()
                goPage(-1)
              }}
            />
            <div
              className="reader-tap-zone"
              onClick={() => {
                if (autoRead) stopAutoRead()
                goPage(1)
              }}
            />
          </div>
        </div>
      )}

      {/* 底部控件（听书时让位给 TTS 条） */}
      {!ttsOpen && (
        <>
          {/* 收起时常驻微缩进度：沉浸阅读仍可见，不受 Dock 收起影响 */}
          {!controlsVisible && (
            <div className="reader-progress-mini">
              <span className="bar">
                <i style={{ width: `${lineWidth * 100}%` }} />
              </span>
              <span className="pct">{Math.round(lineWidth * 100)}%</span>
            </div>
          )}
        <div className={`reader-bottom ${controlsVisible ? '' : 'reader-hidden'}`}>
          <div className="reader-progress">
            <span className="pct">{chapters.length ? `第 ${currentIndex + 1} 章` : '--'}</span>
            <span className="bar">
              <i style={{ width: `${lineWidth * 100}%` }} />
            </span>
            <span className="pct">{Math.round(lineWidth * 100)}%</span>
          </div>
          <div className="reader-dock">
            <button
              className="dock-btn tap"
              aria-label="目录"
              onClick={() => {
                stopAutoRead()
                setDrawerTab('toc')
                setDrawerOpen(true)
              }}
            >
              <IconList size={20} stroke={1.5} />
              <span>目录</span>
            </button>
            <button
              className="dock-btn tap"
              aria-label="上一章"
              disabled={currentIndex === 0}
              onClick={() => {
                stopAutoRead()
                loadChapter(currentIndex - 1)
              }}
            >
              <IconChevronLeft size={20} stroke={1.5} />
              <span>上一章</span>
            </button>
            <button
              className="dock-btn tap"
              onClick={toggleAutoRead}
              aria-label="自动阅读"
              style={autoRead ? { color: 'var(--color-primary)', background: 'var(--color-primary-soft)' } : undefined}
            >
              {autoRead ? <IconPlayerPause size={20} stroke={1.5} /> : <IconPlayerPlay size={20} stroke={1.5} />}
              <span>{autoRead ? '暂停' : '自动'}</span>
            </button>
            <button className="dock-btn tap" onClick={startTts} aria-label="听书">
              <IconVolume size={20} stroke={1.5} />
              <span>听书</span>
            </button>
            <button
              className="dock-btn tap"
              aria-label="下一章"
              disabled={isLast}
              onClick={() => {
                stopAutoRead()
                loadChapter(currentIndex + 1)
              }}
            >
              <IconChevronRight size={20} stroke={1.5} />
              <span>下一章</span>
            </button>
          </div>
        </div>
        </>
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
          {searchResults.length > 0 && (
            <div className="bs-nav">
              <button
                className="bs-nav-btn tap"
                aria-label="上一处"
                onClick={() =>
                  gotoSearch(searchCursor <= 0 ? searchResults.length - 1 : searchCursor - 1)
                }
              >
                <IconChevronLeft size={18} stroke={1.5} />
              </button>
              <span className="bs-nav-info">
                第 {(searchCursor < 0 ? 0 : searchCursor) + 1} / {searchResults.length} 处
              </span>
              <button
                className="bs-nav-btn tap"
                aria-label="下一处"
                onClick={() =>
                  gotoSearch(searchCursor < 0 ? 0 : (searchCursor + 1) % searchResults.length)
                }
              >
                <IconChevronRight size={18} stroke={1.5} />
              </button>
            </div>
          )}
          <div className="bs-list">
            {searchKey && (
              <div className="bs-count">
                {searchResults.length === 0
                  ? '没有匹配内容'
                  : searchTotal > searchResults.length
                    ? `共 ${searchTotal} 处，显示前 ${searchResults.length} 处`
                    : `共 ${searchTotal} 处匹配`}
              </div>
            )}
            {searchResults.length === 0 ? (
              <StateView
                type="empty"
                compact
                text={searchKey ? '没有匹配内容' : '输入关键词检索全书'}
              />
            ) : (
              searchResults.map((r, i) => (
                <button key={i} className="list-item card bs-item tap" onClick={() => gotoSearch(i)}>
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

      {/* 更多菜单：把不常用的顶栏操作收进来，避免书名被挤压 */}
      {moreOpen && (
        <>
          <div className="sheet-mask open" onClick={() => setMoreOpen(false)} />
          <div className="sheet open">
            <div className="sheet-grip" />
            <div className="sheet-title">更多</div>
            <div className="menu-list">
              <button
                className="list-item card tap"
                onClick={() => { toggleBookmark(); setMoreOpen(false) }}
              >
                <span className="li-icon">
                  <IconBookmark size={20} stroke={1.5} style={hasBookmark ? { color: 'var(--color-primary)' } : undefined} />
                </span>
                <span className="li-main">
                  <span className="li-title">{hasBookmark ? '移除书签' : '添加书签'}</span>
                  <span className="li-sub">标记或取消当前章节位置</span>
                </span>
              </button>
              <button
                className="list-item card tap"
                onClick={() => { setDrawerTab('toc'); setDrawerOpen(true); setMoreOpen(false) }}
              >
                <span className="li-icon">
                  <IconList size={20} stroke={1.5} />
                </span>
                <span className="li-main">
                  <span className="li-title">目录</span>
                  <span className="li-sub">查看全书章节</span>
                </span>
              </button>
              {!isLocal && (
                <>
                  <button
                    className="list-item card tap"
                    disabled={caching}
                    onClick={() => { handleCacheAll(); setMoreOpen(false) }}
                  >
                    <span className="li-icon">
                      <IconDownload size={20} stroke={1.5} style={caching ? { opacity: 0.5 } : undefined} />
                    </span>
                    <span className="li-main">
                      <span className="li-title">缓存全书</span>
                      <span className="li-sub">{caching ? `正在缓存…${cacheDone}/${chapters.length}` : '下载后续章节到本地'}</span>
                    </span>
                  </button>
                  <button
                    className="list-item card tap"
                    onClick={() => { setSourceSheetOpen(true); setMoreOpen(false) }}
                  >
                    <span className="li-icon">
                      <IconExchange size={20} stroke={1.5} />
                    </span>
                    <span className="li-main">
                      <span className="li-title">换源</span>
                      <span className="li-sub">切换到其他书源</span>
                    </span>
                  </button>
                </>
              )}
              <div
                className="setting-row"
                style={{ flexWrap: 'wrap', borderBottom: 'none', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--divider)' }}
              >
                <span className="sr-label">睡眠定时</span>
                <div className="sr-ctrl" style={{ flexBasis: '100%', marginTop: 8 }}>
                  <div className="seg">
                    <button
                      className={`seg-item tap ${sleepPreset === null ? 'seg-item-active' : ''}`}
                      onClick={() => applySleep(null)}
                    >
                      关闭
                    </button>
                    {[15, 30, 45, 60].map((m) => (
                      <button
                        key={m}
                        className={`seg-item tap ${sleepPreset === m ? 'seg-item-active' : ''}`}
                        onClick={() => applySleep(m)}
                      >
                        {m}分
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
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
            lastReadIndex={initialIndex}
            height={460}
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
              <StateView type="empty" compact text="还没有书签" />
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
              <StateView type="empty" compact text="还没有批注与划线" />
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


      {/* 选择/批注时点击空白关闭 */}
      {sel && <div className="book-search-mask" onClick={clearSel} />}
    </div>
  )
}
