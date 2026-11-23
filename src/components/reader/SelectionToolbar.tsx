import { IconCopy, IconHighlight, IconNote, IconVolume } from '@tabler/icons-react'
import { toast } from '@/components/Toast'

interface SelectionToolbarProps {
  text: string
  x: number
  y: number
  onClear: () => void
  onHighlight: () => void
  onNote: () => void
  onSpeak: (text: string) => void
}

/** 文字选择工具条 */
export function SelectionToolbar({
  text,
  x,
  y,
  onClear,
  onHighlight,
  onNote,
  onSpeak,
}: SelectionToolbarProps) {
  return (
    <div
      className="sel-toolbar"
      style={{ left: x, top: y, transform: 'translate(-50%, -100%)' }}
      onMouseDown={(e) => e.preventDefault()}
    >
      <button
        className="sel-btn"
        aria-label="复制"
        onClick={() => {
          navigator.clipboard?.writeText(text)
          toast('已复制')
          onClear()
        }}
      >
        <IconCopy size={18} stroke={1.5} />
      </button>
      <button className="sel-btn" aria-label="划线" onClick={onHighlight}>
        <IconHighlight size={18} stroke={1.5} />
      </button>
      <button className="sel-btn" aria-label="笔记" onClick={onNote}>
        <IconNote size={18} stroke={1.5} />
      </button>
      <button className="sel-btn" aria-label="听此段" onClick={() => onSpeak(text)}>
        <IconVolume size={18} stroke={1.5} />
      </button>
    </div>
  )
}
