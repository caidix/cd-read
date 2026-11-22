import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconBookmark,
  IconNote,
  IconTrash,
  IconChevronRight,
  IconPencil,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { StateView } from '@/components/StateView'
import { useBookmarkStore } from '@/store/useBookmarkStore'
import { useAnnotationStore } from '@/store/useAnnotationStore'
import { useBookStore } from '@/store/useBookStore'
import { toast } from '@/components/Toast'

/** 跨书「书签与笔记」管理：聚合所有书的书签 / 批注，支持跳转、编辑、删除 */
export function Marks() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<'bookmark' | 'note'>('bookmark')
  const [editId, setEditId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const bookmarks = useBookmarkStore((s) => s.bookmarks)
  const removeBookmark = useBookmarkStore((s) => s.remove)
  const annotations = useAnnotationStore((s) => s.annotations)
  const removeAnnotation = useAnnotationStore((s) => s.remove)
  const updateAnnotation = useAnnotationStore((s) => s.update)
  const books = useBookStore((s) => s.books)

  const bookMap = new Map(books.map((b) => [b.id, b]))
  const bookTitle = (id: string) => bookMap.get(id)?.title ?? '未知书籍'

  const goto = (bookId: string, chapterIndex: number) => {
    navigate(`/read/${bookId}`, { state: { startChapter: chapterIndex } })
  }

  const openEdit = (id: string, current?: string) => {
    setEditId(id)
    setEditValue(current ?? '')
  }
  const saveEdit = () => {
    if (!editId) return
    updateAnnotation(editId, { note: editValue || undefined })
    setEditId(null)
    toast('已更新批注')
  }

  return (
    <div className="page">
      <AppBar title="书签与笔记" />
      <div className="page-body no-scrollbar">
        <div className="seg" style={{ margin: '8px 0 4px' }}>
          <button
            className={`seg-item tap ${tab === 'bookmark' ? 'seg-item-active' : ''}`}
            onClick={() => setTab('bookmark')}
          >
            书签
          </button>
          <button
            className={`seg-item tap ${tab === 'note' ? 'seg-item-active' : ''}`}
            onClick={() => setTab('note')}
          >
            笔记
          </button>
        </div>

        {tab === 'bookmark' && (
          bookmarks.length === 0 ? (
            <StateView type="empty" text="还没有书签" sub="阅读时点工具栏「书签」添加" />
          ) : (
            bookmarks.map((b) => (
              <div key={b.id} className="list-item card bm-item">
                <span className="li-icon">
                  <IconBookmark size={20} stroke={1.5} style={{ color: 'var(--color-primary)' }} />
                </span>
                <span
                  className="li-main tap"
                  onClick={() => goto(b.bookId, b.chapterIndex)}
                >
                  <span className="li-title">{b.chapterTitle || `第 ${b.chapterIndex + 1} 章`}</span>
                  <span className="li-sub">
                    {bookTitle(b.bookId)}
                    {b.excerpt ? ` · ${b.excerpt}` : ''}
                  </span>
                </span>
                <span className="li-actions">
                  <button
                    className="li-icon bm-del tap"
                    aria-label="删除"
                    onClick={() => removeBookmark(b.id)}
                  >
                    <IconTrash size={18} stroke={1.5} />
                  </button>
                </span>
              </div>
            ))
          )
        )}

        {tab === 'note' && (
          annotations.length === 0 ? (
            <StateView type="empty" text="还没有批注与划线" sub="阅读时选中文字即可添加" />
          ) : (
            annotations
              .slice()
              .reverse()
              .map((a) => (
                <div key={a.id} className="list-item card bm-item">
                  <span className="li-icon">
                    <IconNote
                      size={20}
                      stroke={1.5}
                      style={{ color: a.type === 'mint' ? 'var(--color-mint)' : 'var(--color-primary)' }}
                    />
                  </span>
                  <span
                    className="li-main tap"
                    onClick={() => goto(a.bookId, a.chapterIndex)}
                  >
                    <span className="li-title">{a.text}</span>
                    <span className="li-sub">
                      {bookTitle(a.bookId)}
                      {a.note ? ` · 批注：${a.note}` : ` · 第 ${a.chapterIndex + 1} 章`}
                    </span>
                  </span>
                  <span className="li-actions">
                    <button
                      className="li-icon tap"
                      aria-label="编辑"
                      onClick={() => openEdit(a.id, a.note)}
                    >
                      <IconPencil size={18} stroke={1.5} />
                    </button>
                    <button
                      className="li-icon bm-del tap"
                      aria-label="删除"
                      onClick={() => removeAnnotation(a.id)}
                    >
                      <IconTrash size={18} stroke={1.5} />
                    </button>
                  </span>
                </div>
              ))
          )
        )}
      </div>

      {/* 批注编辑 sheet */}
      {editId && (
        <>
          <div className="sheet-mask open" onClick={() => setEditId(null)} />
          <div className="sheet open">
            <div className="sheet-grip" />
            <div className="sheet-title">编辑批注</div>
            <textarea
              className="field-input"
              style={{ margin: '12px 8px', minHeight: 90 }}
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              placeholder="写下你的想法…"
            />
            <div style={{ display: 'flex', gap: 8, padding: '0 12px 16px' }}>
              <button className="btn btn-secondary tap" style={{ flex: 1 }} onClick={() => setEditId(null)}>
                取消
              </button>
              <button className="btn btn-primary tap" style={{ flex: 1 }} onClick={saveEdit}>
                保存
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
