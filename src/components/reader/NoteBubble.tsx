interface NoteBubbleProps {
  x: number
  y: number
  text: string
  value: string
  onChange: (v: string) => void
  onSave: () => void
  onCancel: () => void
}

/** 批注输入气泡 */
export function NoteBubble({ x, y, text, value, onChange, onSave, onCancel }: NoteBubbleProps) {
  return (
    <div
      className="note-bubble"
      style={{ left: x, top: y, transform: 'translate(-50%, -100%)' }}
    >
      <div className="note-bubble-head">为这段添加批注</div>
      <div className="note-bubble-text">{text}</div>
      <textarea
        className="field-input"
        style={{ marginTop: 10, minHeight: 64 }}
        placeholder="写下你的想法…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="note-bubble-actions">
        <button className="btn btn-sm" onClick={onSave}>保存</button>
        <button className="btn btn-ghost tap" style={{ padding: '7px 14px' }} onClick={onCancel}>取消</button>
      </div>
    </div>
  )
}
