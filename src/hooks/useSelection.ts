import { useState, useRef } from 'react'
import { useAnnotationStore } from '@/store/useAnnotationStore'
import { toast } from '@/components/Toast'

interface SelectionState {
  text: string
  x: number
  y: number
}

interface UseSelectionParams {
  /** 当前 book id（批注归属） */
  bookId: string | undefined
  /** 当前章节索引（批注定位） */
  chapterIndex: number
  /** 朗读选中文本 */
  speakText: (text: string) => void
}

/** 文字选择 / 划线 / 批注（从 Reader.tsx 整段搬家，逻辑不变） */
export function useSelection({ bookId, chapterIndex, speakText }: UseSelectionParams) {
  const [sel, setSel] = useState<SelectionState | null>(null)
  const [note, setNote] = useState<SelectionState | null>(null)
  const [noteValue, setNoteValue] = useState('')
  const readerRef = useRef<HTMLDivElement>(null)
  const pointerStartRef = useRef<{ x: number; y: number; t: number } | null>(null)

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

  const onReaderPointerUp = (e: React.PointerEvent, uiVisible: boolean, setUiVisible: (v: boolean | ((p: boolean) => boolean)) => void) => {
    const start = pointerStartRef.current
    pointerStartRef.current = null
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    const dt = Date.now() - start.t
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8 || dt > 300) return

    const target = e.target as HTMLElement
    if (
      target.closest(
        'button, a, input, select, textarea, .sel-toolbar, .note-bubble, .tts-bar, .reader-bottom, .reader-top, .reader-tap-zone, .drawer, .sheet, .sheet-mask, .book-search',
      )
    )
      return

    if (sel) {
      clearSel()
      return
    }
    if (note) {
      setNote(null)
      return
    }

    const selection = window.getSelection()
    if (selection && !selection.isCollapsed) return

    setUiVisible((v: boolean) => !v)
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
    if (!bookId || !sel) return
    useAnnotationStore.getState().add({
      bookId,
      chapterIndex,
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
    if (!bookId || !note) return
    useAnnotationStore.getState().add({
      bookId,
      chapterIndex,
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
    speakText(text)
    clearSel()
  }

  return {
    sel,
    setSel,
    note,
    noteValue,
    setNoteValue,
    setNote,
    readerRef,
    clearSel,
    onReaderPointerDown,
    onReaderPointerUp,
    handleSelectionEnd,
    doHighlight,
    openNote,
    saveNote,
    speakSelection,
  }
}
