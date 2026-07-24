import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconChevronLeft,
  IconLink,
  IconCheck,
  IconAlertTriangle,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { toast } from '@/components/Toast'
import { useBookStore } from '@/store/useBookStore'
import { useSourceStore } from '@/store/useSourceStore'
import { buildBookId } from '@/lib/utils'
import type { BookSearchItem } from '@/types'

/** 从 URL 推断一个可读书名（取路径最后一段，去扩展名） */
function deriveTitle(url: string): string {
  try {
    const u = new URL(url)
    const seg = u.pathname.split('/').filter(Boolean).pop() || u.hostname
    return decodeURIComponent(seg).replace(/\.(html?|txt|epub)$/i, '')
  } catch {
    return url.replace(/^https?:\/\//, '').slice(0, 40)
  }
}

export function ImportLink() {
  const navigate = useNavigate()
  const sources = useSourceStore((s) => s.sources)
  const novelSources = sources.filter((s) => s.enabled && s.type === 'novel')

  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [sourceId, setSourceId] = useState(novelSources[0]?.id ?? '')
  const [busy, setBusy] = useState(false)

  const valid = /^https?:\/\/.+/i.test(url.trim())
  const canSubmit = valid && !!sourceId

  const submit = async () => {
    if (!canSubmit) {
      toast('请填写有效的书籍链接')
      return
    }
    const source = novelSources.find((s) => s.id === sourceId)
    if (!source) {
      toast('所选书源不可用')
      return
    }
    setBusy(true)
    try {
      const item: BookSearchItem = {
        sourceId: source.id,
        sourceName: source.name,
        bookUrl: url.trim(),
        title: title.trim() || deriveTitle(url.trim()),
        author: '',
        cover: '',
        intro: '',
        latest: '',
      }
      const book = useBookStore.getState().addBook(item, source.name)
      toast('已加入书架')
      setTimeout(() => navigate(`/book/${book.id}`, { state: { item } }), 500)
    } catch {
      toast('导入失败，请检查链接')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <AppBar
        title="粘贴链接"
        left={
          <button className="tap icon-btn" aria-label="返回" onClick={() => navigate(-1)}>
            <IconChevronLeft size={22} stroke={1.5} />
          </button>
        }
      />

      <div className="page-body no-scrollbar">
        <div className="card" style={{ padding: 'var(--space-lg)' }}>
          <label className="field-label">
            <IconLink size={16} stroke={1.5} /> 书籍地址
          </label>
          <input
            className="field-input"
            value={url}
            placeholder="https://example.com/book/123"
            onChange={(e) => setUrl(e.target.value)}
          />
          {url && !valid && (
            <div className="warn-bar">
              <IconAlertTriangle size={16} stroke={1.5} />
              <span>链接格式不正确，需以 http(s):// 开头</span>
            </div>
          )}

          <label className="field-label" style={{ marginTop: 'var(--space-lg)' }}>
            书名（可选）
          </label>
          <input
            className="field-input"
            value={title}
            placeholder="留空则自动从链接识别"
            onChange={(e) => setTitle(e.target.value)}
          />

          <label className="field-label" style={{ marginTop: 'var(--space-lg)' }}>
            归属书源
          </label>
          <div className="seg" style={{ flexWrap: 'wrap', gap: 8 }}>
            {novelSources.length === 0 && (
              <span className="li-sub">暂无已启用的小说书源，请到「书源」页开启</span>
            )}
            {novelSources.map((s) => (
              <button
                key={s.id}
                className={`seg-item tap ${sourceId === s.id ? 'on' : ''}`}
                onClick={() => setSourceId(s.id)}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        {novelSources.length > 0 && (
          <p className="li-sub" style={{ margin: '12px 6px 0' }}>
            链接归属的书源需与链接站点匹配，否则目录解析可能失败。
          </p>
        )}

        <button
          className="btn btn-primary btn-block tap"
          style={{ marginTop: 20 }}
          disabled={!canSubmit || busy}
          onClick={submit}
        >
          {busy ? '导入中…' : '加入书架'}
        </button>

        {bookDoneHint(canSubmit)}
      </div>
    </div>
  )
}

function bookDoneHint(canSubmit: boolean) {
  if (!canSubmit) return null
  return (
    <div className="tag-row" style={{ marginTop: 14 }}>
      <span className="chip">
        <IconCheck size={14} stroke={1.5} /> 导入后可在书架中阅读
      </span>
    </div>
  )
}
