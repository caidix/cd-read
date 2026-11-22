import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconChevronLeft,
  IconFileText,
  IconCheck,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { StateView } from '@/components/StateView'
import { toast } from '@/components/Toast'
import { useBookStore } from '@/store/useBookStore'
import { useLocalBookStore } from '@/store/useLocalBookStore'
import { parseLocalFile } from '@/lib/localBook'

interface PickedFile {
  name: string
  size: number
  status: 'pending' | 'parsing' | 'done' | 'error'
  chapters: number
}

export function ImportLocal() {
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<PickedFile[]>([])
  const [busy, setBusy] = useState(false)

  const pick = async (list: FileList | null) => {
    if (!list || list.length === 0) return
    const additions: PickedFile[] = Array.from(list)
      .filter((f) => /\.(txt|md|epub)$/i.test(f.name))
      .map((f) => ({ name: f.name, size: f.size, status: 'pending', chapters: 0 }))
    if (additions.length === 0) {
      toast('仅支持 txt / md / epub 文件')
      return
    }
    setFiles((prev) => [...prev, ...additions])
  }

  const importAll = async () => {
    const input = fileRef.current
    if (!input?.files || input.files.length === 0) {
      toast('请先选择文件')
      return
    }
    setBusy(true)
    const pending = Array.from(input.files).filter((f) => /\.(txt|md|epub)$/i.test(f.name))
    try {
      for (const file of pending) {
        const chapters = await parseLocalFile(file)
        const id = `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
        useLocalBookStore.getState().addLocalBook(id, chapters)
        useBookStore.getState().addLocalBook(
          id,
          file.name.replace(/\.(txt|md|epub)$/i, ''),
          undefined,
          chapters,
        )
        setFiles((prev) =>
          prev.map((f) =>
            f.name === file.name ? { ...f, status: 'done', chapters: chapters.length } : f,
          ),
        )
      }
      toast('已导入到书架')
      setTimeout(() => navigate('/'), 600)
    } catch {
      toast('导入失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <AppBar
        title="本地文件"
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
          accept=".txt,.md,.epub"
          multiple
          hidden
          onChange={(e) => pick(e.target.files)}
        />
        <button className="btn btn-primary btn-block tap" onClick={() => fileRef.current?.click()}>
          选择文件
        </button>

        {files.length === 0 ? (
          <StateView type="empty" text="还没有选择文件，支持 txt / md / epub" />
        ) : (
          <div className="section-head">
            <span>待导入（{files.length}）</span>
          </div>
        )}

        {files.map((f) => (
          <div key={f.name} className="list-item card import-file-item" style={{ marginTop: 10 }}>
            <span className="li-icon">
              <IconFileText size={20} stroke={1.5} />
            </span>
            <span className="li-main">
              <span className="li-title">{f.name}</span>
              <span className="li-sub">
                {f.status === 'done'
                  ? `已解析 ${f.chapters} 章`
                  : `${(f.size / 1024).toFixed(0)} KB`}
              </span>
            </span>
            {f.status === 'done' && (
              <span className="li-icon" style={{ color: 'var(--color-success)' }}>
                <IconCheck size={20} stroke={1.5} />
              </span>
            )}
          </div>
        ))}

        {files.length > 0 && (
          <button
            className="btn btn-primary btn-block tap"
            style={{ marginTop: 20 }}
            disabled={busy}
            onClick={importAll}
          >
            {busy ? '导入中…' : `导入 ${files.length} 本`}
          </button>
        )}
      </div>
    </div>
  )
}
