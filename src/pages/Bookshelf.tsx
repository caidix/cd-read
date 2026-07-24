import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconSearch,
  IconFolderPlus,
  IconChevronRight,
  IconSun,
  IconCloud,
  IconBook,
  IconMoon,
  IconCheck,
  IconX,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { BookCard } from '@/components/BookCard'
import { StateView } from '@/components/StateView'
import { toast } from '@/components/Toast'
import { useBookStore } from '@/store/useBookStore'
import { useSettingStore, type AppTheme } from '@/store/useSettingStore'

/** 顶栏主题快捷浮层选项 */
const THEME_OPTIONS: { key: AppTheme; label: string; Icon: typeof IconSun }[] = [
  { key: 'light', label: '纯白', Icon: IconSun },
  { key: 'frost', label: '磨砂', Icon: IconCloud },
  { key: 'sepia', label: '护眼', Icon: IconBook },
  { key: 'dark', label: '暗黑', Icon: IconMoon },
]

export function Bookshelf() {
  const navigate = useNavigate()
  const books = useBookStore((s) => s.books)
  const removeBook = useBookStore((s) => s.removeBook)
  const theme = useSettingStore((s) => s.theme)
  const setTheme = useSettingStore((s) => s.setTheme)

  const [themeOpen, setThemeOpen] = useState(false)
  const [batch, setBatch] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const topRef = useRef<HTMLDivElement>(null)

  // 点击空白处关闭主题浮层
  useEffect(() => {
    if (!themeOpen) return
    const onDocClick = (e: MouseEvent) => {
      if (topRef.current && !topRef.current.contains(e.target as Node)) {
        setThemeOpen(false)
      }
    }
    document.addEventListener('click', onDocClick)
    return () => document.removeEventListener('click', onDocClick)
  }, [themeOpen])

  // 进入批量模式时清空选择
  useEffect(() => {
    if (!batch) setSelected(new Set())
  }, [batch])

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const CurrentThemeIcon =
    THEME_OPTIONS.find((t) => t.key === theme)?.Icon ?? IconSun

  const batchBar = batch && (
    <div className="batch-bar">
      <button
        className="tap icon-btn"
        aria-label="取消"
        onClick={() => setBatch(false)}
      >
        <IconX size={22} stroke={1.5} />
      </button>
      <span className="mid">已选 {selected.size} 项</span>
      <button
        className="tap icon-btn"
        aria-label="全选"
        onClick={() =>
          setSelected(new Set(books.map((b) => b.id)))
        }
      >
        <IconCheck size={22} stroke={1.5} />
      </button>
    </div>
  )

  return (
    <div className="page">
      <AppBar
        title={batch ? '选择书籍' : '书架'}
        right={
          batch ? (
            <></>
          ) : (
            <>
              <button
                className="tap icon-btn"
                aria-label="主题切换"
                onClick={(e) => {
                  e.stopPropagation()
                  setThemeOpen((v) => !v)
                }}
              >
                <CurrentThemeIcon size={22} stroke={1.5} />
              </button>
              <button
                className="tap icon-btn"
                aria-label="搜索"
                onClick={() => navigate('/search')}
              >
                <IconSearch size={22} stroke={1.5} />
              </button>
              <button
                className="btn-text tap"
                style={{ color: 'var(--color-primary)', fontSize: 14 }}
                onClick={() => setBatch(true)}
              >
                选择
              </button>

              {/* 主题快捷浮层 */}
              <div
                className={`theme-popover ${themeOpen ? 'open' : ''}`}
                ref={topRef}
              >
                {THEME_OPTIONS.map((t) => (
                  <div
                    key={t.key}
                    className={`theme-row tap ${theme === t.key ? 'active' : ''}`}
                    onClick={() => {
                      setTheme(t.key)
                      setThemeOpen(false)
                    }}
                  >
                    <span className={`sw sw-${t.key}`}>
                      <t.Icon size={13} stroke={1.5} />
                    </span>
                    {t.label}
                  </div>
                ))}
              </div>
            </>
          )
        }
      />

      {batchBar}

      <div className="page-body no-scrollbar">
        {/* 导入本地书籍入口 */}
        <button
          className="import-entry tap"
          onClick={() => navigate('/import')}
        >
          <span className="import-entry-icon">
            <IconFolderPlus size={26} stroke={1.5} />
          </span>
          <span className="import-entry-text">
            <span className="import-entry-title">导入本地书籍</span>
            <span className="import-entry-sub">支持 txt / epub / PDF，本地优先不上传</span>
          </span>
          <IconChevronRight className="import-entry-arrow" size={20} stroke={1.5} />
        </button>

        <div className="section-head">
          <span>我的书架</span>
          <span>{books.length ? `${books.length} 本` : ''}</span>
        </div>

        {books.length === 0 ? (
          <StateView type="empty" text="书架还是空的，去搜索添加书籍吧" />
        ) : (
          <div className="book-grid">
            {books.map((book) => (
              <div
                key={book.id}
                className={`book-card-wrap ${selected.has(book.id) ? 'selected' : ''}`}
                onClick={() => {
                  if (batch) toggleSelect(book.id)
                  else navigate(`/book/${book.id}`)
                }}
              >
                {batch && (
                  <span className={`check ${selected.has(book.id) ? 'on' : ''}`}>
                    {selected.has(book.id) && <IconCheck size={14} stroke={2} />}
                  </span>
                )}
                <BookCard book={book} onClick={() => {}} />
              </div>
            ))}
          </div>
        )}
      </div>

      {batch && selected.size > 0 && (
        <div className="batch-actions">
          <button
            className="btn btn-secondary tap"
            onClick={() => {
              selected.forEach((id) => removeBook(id))
              setSelected(new Set())
              toast('已删除所选书籍')
            }}
          >
            删除
          </button>
          <button
            className="btn btn-primary tap"
            onClick={() => {
              toast('已加入书架')
              setSelected(new Set())
            }}
          >
            完成（{selected.size}）
          </button>
        </div>
      )}
    </div>
  )
}
