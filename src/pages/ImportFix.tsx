import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconChevronLeft,
  IconFileText,
  IconAlertTriangle,
  IconCheck,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { StateView } from '@/components/StateView'
import { toast } from '@/components/Toast'
import { useBookStore } from '@/store/useBookStore'
import { useLocalBookStore } from '@/store/useLocalBookStore'
import {
  parseLocalFileEncoded,
  TEXT_ENCODINGS,
  type TextEncoding,
} from '@/lib/localBook'

interface PickedFile {
  name: string
  size: number
  status: 'pending' | 'done' | 'error'
  chapters: number
  preview: string
  garbled: boolean
}

/** 粗略检测乱码：连续出现大量替换符 U+FFFD 视为解码失败 */
function looksGarbled(text: string): boolean {
  if (!text) return false
  const fffd = (text.match(/�/g) || []).length
  return fffd > Math.max(8, text.length * 0.02)
}

export function ImportFix() {
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [encoding, setEncoding] = useState<TextEncoding>('UTF-8')
  const [files, setFiles] = useState<PickedFile[]>([])
  const [busy, setBusy] = useState(false)

  const pick = async (list: FileList | null) => {
    if (!list || list.length === 0) return
    const file = list[0]
    if (!/\.(txt|md)$/i.test(file.name)) {
      toast('仅支持 txt / md 文本文件')
      return
    }
    setBusy(true)
    try {
      const chapters = await parseLocalFileEncoded(file, encoding)
      const joined = chapters.map((c) => c.content).join('\n')
      const preview = chapters[0]?.content.slice(0, 240) ?? ''
      const garbled = looksGarbled(preview)
      setFiles([
        {
          name: file.name,
          size: file.size,
          status: 'done',
          chapters: chapters.length,
          preview,
          garbled,
        },
      ])
    } catch {
      setFiles([
        {
          name: file.name,
          size: file.size,
          status: 'error',
          chapters: 0,
          preview: '',
          garbled: false,
        },
      ])
    } finally {
      setBusy(false)
    }
  }

  const reDecode = async (file: File) => {
    setBusy(true)
    try {
      const chapters = await parseLocalFileEncoded(file, encoding)
      const preview = chapters[0]?.content.slice(0, 240) ?? ''
      setFiles([
        {
          name: file.name,
          size: file.size,
          status: 'done',
          chapters: chapters.length,
          preview,
          garbled: looksGarbled(preview),
        },
      ])
    } finally {
      setBusy(false)
    }
  }

  const importIt = async () => {
    const f = files[0]
    if (!f || f.status !== 'done') return
    setBusy(true)
    try {
      const input = fileRef.current
      if (!input?.files || input.files.length === 0) {
        toast('请重新选择文件')
        return
      }
      const chapters = await parseLocalFileEncoded(input.files[0], encoding)
      const id = `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
      useLocalBookStore.getState().addLocalBook(id, chapters)
      useBookStore.getState().addLocalBook(
        id,
        input.files[0].name.replace(/\.(txt|md)$/i, ''),
        undefined,
        chapters,
      )
      toast('已导入到书架')
      setTimeout(() => navigate('/'), 600)
    } catch {
      toast('导入失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  const currentFile = fileRef.current?.files?.[0]

  return (
    <div className="page">
      <AppBar
        title="通用解析纠错"
        left={
          <button className="tap icon-btn" aria-label="返回" onClick={() => navigate(-1)}>
            <IconChevronLeft size={22} stroke={1.5} />
          </button>
        }
      />

      <div className="page-body no-scrollbar">
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.md"
          hidden
          onChange={(e) => pick(e.target.files)}
        />
        <button className="btn btn-primary btn-block tap" onClick={() => fileRef.current?.click()}>
          选择文件
        </button>

        <div className="section-head" style={{ marginTop: 'var(--space-lg)' }}>
          <span>编码</span>
        </div>
        <div className="seg" style={{ flexWrap: 'wrap', gap: 8 }}>
          {TEXT_ENCODINGS.map((enc) => (
            <button
              key={enc}
              className={`seg-item tap ${encoding === enc ? 'on' : ''}`}
              onClick={() => {
                setEncoding(enc)
                if (currentFile) reDecode(currentFile)
              }}
            >
              {enc}
            </button>
          ))}
        </div>
        <p className="li-sub" style={{ margin: '10px 6px 0' }}>
          切换编码后自动重新解析，预览正常（无乱码）即可导入。
        </p>

        {files.length === 0 ? (
          <StateView type="empty" text="选择文件后预览解码效果" />
        ) : (
          files.map((f) => (
            <div key={f.name} className="card" style={{ marginTop: 16, padding: 'var(--space-lg)' }}>
              <div className="list-item import-file-item" style={{ padding: 0 }}>
                <span className="li-icon">
                  <IconFileText size={20} stroke={1.5} />
                </span>
                <span className="li-main">
                  <span className="li-title">{f.name}</span>
                  <span className="li-sub">
                    {f.status === 'done' ? `已解析 ${f.chapters} 章 · ${encoding}` : '解析失败'}
                  </span>
                </span>
                {f.status === 'done' && (
                  <span className="li-icon" style={{ color: 'var(--color-success)' }}>
                    <IconCheck size={20} stroke={1.5} />
                  </span>
                )}
              </div>

              {f.garbled && (
                <div className="warn-bar" style={{ marginTop: 12 }}>
                  <IconAlertTriangle size={16} stroke={1.5} />
                  <span>检测到乱码，请尝试切换为 GBK / GB2312 等编码</span>
                </div>
              )}

              {f.preview && (
                <pre className="fix-preview">{f.preview}</pre>
              )}
            </div>
          ))
        )}

        {files.length > 0 && files[0].status === 'done' && (
          <button
            className="btn btn-primary btn-block tap"
            style={{ marginTop: 20 }}
            disabled={busy}
            onClick={importIt}
          >
            {busy ? '导入中…' : '导入到书架'}
          </button>
        )}
      </div>
    </div>
  )
}
