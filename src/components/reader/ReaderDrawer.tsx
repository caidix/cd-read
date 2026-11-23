import { IconX, IconBookmark, IconTrash, IconNote } from '@tabler/icons-react'
import { CatalogList } from '@/components/CatalogList'
import { StateView } from '@/components/StateView'
import { useBookmarkStore } from '@/store/useBookmarkStore'
import { useAnnotationStore } from '@/store/useAnnotationStore'
import type { ChapterItem, Annotation } from '@/types'
import type { DrawerTab } from '@/lib/readerUtils'

interface BookmarkItem {
  id: string
  chapterIndex: number
  chapterTitle?: string
  excerpt?: string
}

interface ReaderDrawerProps {
  open: boolean
  tab: DrawerTab
  onTab: (tab: DrawerTab) => void
  onClose: () => void
  chapters: ChapterItem[]
  currentIndex: number
  initialIndex: number
  onSelectChapter: (i: number) => void
  hasBookmark: boolean
  onToggleBookmark: () => void
  bookmarks: BookmarkItem[]
  onJumpBookmark: (chapterIndex: number) => void
  chapterTitle: string | undefined
  annotations: Annotation[]
}

/** 目录 / 书签 / 笔记抽屉 */
export function ReaderDrawer({
  open,
  tab,
  onTab,
  onClose,
  chapters,
  currentIndex,
  initialIndex,
  onSelectChapter,
  hasBookmark,
  onToggleBookmark,
  bookmarks,
  onJumpBookmark,
  chapterTitle,
  annotations,
}: ReaderDrawerProps) {
  return (
    <>
      <div className={`drawer-mask ${open ? 'open' : ''}`} onClick={onClose} />
      <div className={`drawer ${open ? 'open' : ''}`}>
        <div className="drawer-head">
          <div className="seg" style={{ flex: 1 }}>
            <button className={`seg-item tap ${tab === 'toc' ? 'seg-item-active' : ''}`} onClick={() => onTab('toc')}>目录</button>
            <button className={`seg-item tap ${tab === 'bookmark' ? 'seg-item-active' : ''}`} onClick={() => onTab('bookmark')}>书签</button>
            <button className={`seg-item tap ${tab === 'note' ? 'seg-item-active' : ''}`} onClick={() => onTab('note')}>笔记</button>
          </div>
          <button className="icon-btn tap" aria-label="关闭" onClick={onClose}>
            <IconX size={20} stroke={1.5} />
          </button>
        </div>

        {tab === 'toc' && (
          <>
            <div className="toc-progress">
              <span className="pct">已读 {currentIndex + 1}</span>
              <div className="progress" style={{ flex: 1 }}>
                <div className="progress-fill" style={{ width: `${chapters.length ? ((currentIndex + 1) / chapters.length) * 100 : 0}%` }} />
              </div>
              <span className="pct">共 {chapters.length}</span>
            </div>
            <CatalogList
              chapters={chapters}
              activeIndex={currentIndex}
              lastReadIndex={initialIndex}
              height={460}
              onSelect={(i) => { onSelectChapter(i); onClose() }}
            />
          </>
        )}

        {tab === 'bookmark' && (
          <div className="bm-list">
            <button className="list-item card tap" style={{ marginTop: 8 }} onClick={onToggleBookmark}>
              <span className="li-icon"><IconBookmark size={20} stroke={1.5} /></span>
              <span className="li-main">
                <span className="li-title">在「{chapterTitle}」添加书签</span>
                <span className="li-sub">{hasBookmark ? '当前章已有书签，点击移除' : '标记当前阅读位置'}</span>
              </span>
            </button>
            {bookmarks.length === 0 ? (
              <StateView type="empty" compact text="还没有书签" />
            ) : (
              bookmarks.map((b) => (
                <div key={b.id} className="list-item card bm-item">
                  <span className="li-icon"><IconBookmark size={20} stroke={1.5} /></span>
                  <span className="li-main tap" onClick={() => onJumpBookmark(b.chapterIndex)}>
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

        {tab === 'note' && (
          <div className="bm-list">
            {annotations.length === 0 ? (
              <StateView type="empty" compact text="还没有批注与划线" />
            ) : (
              annotations.slice().reverse().map((a) => (
                <div key={a.id} className="list-item card bm-item">
                  <span className="li-icon">
                    <IconNote size={20} stroke={1.5} style={{ color: a.type === 'mint' ? 'var(--color-mint)' : 'var(--color-primary)' }} />
                  </span>
                  <span className="li-main tap" onClick={() => { onClose(); onSelectChapter(a.chapterIndex) }}>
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
    </>
  )
}
