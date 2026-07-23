import { useState } from 'react'
import { IconPlus, IconTrash, IconPencil } from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { Switch } from '@/components/Switch'
import { StateView } from '@/components/StateView'
import { toast } from '@/components/Toast'
import { useSourceStore } from '@/store/useSourceStore'
import { parseSourceConfig, serializeSource } from '@/services/sourceCodec'
import type { SourceConfig } from '@/types'

export function SourceManage() {
  const sources = useSourceStore((s) => s.sources)
  const toggleSource = useSourceStore((s) => s.toggleSource)
  const removeSource = useSourceStore((s) => s.removeSource)
  const addSource = useSourceStore((s) => s.addSource)
  const updateSource = useSourceStore((s) => s.updateSource)

  const [editId, setEditId] = useState<string | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [err, setErr] = useState('')

  const editTarget = sources.find((s) => s.id === editId) ?? null

  const openEdit = (s: SourceConfig) => {
    setDraft(serializeSource(s))
    setErr('')
    setEditId(s.id)
  }

  const openImport = () => {
    setDraft(
      '# 在此粘贴书源 YAML / JSON 配置\n# 字段：id, name, type, baseUrl, search, catalog, content\n',
    )
    setErr('')
    setImportOpen(true)
  }

  const saveDraft = () => {
    try {
      const parsed = parseSourceConfig(draft)
      if (importOpen) {
        if (sources.some((s) => s.id === parsed.id)) {
          setErr('已存在相同 id 的书源')
          return
        }
        addSource(parsed)
        toast('书源已导入')
      } else if (editId) {
        // 保持 id 不变，仅更新其余字段
        const { id: _omit, ...rest } = parsed
        updateSource(editId, rest)
        toast('书源已更新')
      }
      setImportOpen(false)
      setEditId(null)
    } catch (e) {
      setErr(e instanceof Error ? e.message : '解析失败')
    }
  }

  const novelCount = sources.filter((s) => s.type === 'novel' && s.enabled).length

  return (
    <div className="page">
      <AppBar
        title="源管理"
        showBack
        right={
          <button className="tap icon-btn" aria-label="导入书源" onClick={openImport}>
            <IconPlus size={22} stroke={1.5} />
          </button>
        }
      />
      <div className="page-body no-scrollbar">
        <div className="section-title">已启用小说源：{novelCount} 个</div>
        {sources.length === 0 ? (
          <StateView type="empty" text="还没有书源，点击右上角导入" />
        ) : (
          <div className="source-list">
            {sources.map((s) => (
              <div className="source-item card" key={s.id}>
                <div className="source-info">
                  <div className="source-name">
                    {s.name}
                    <span className={`source-badge source-${s.type}`}>
                      {s.type === 'novel' ? '小说' : '视频'}
                    </span>
                  </div>
                  <div className="source-url">{s.baseUrl}</div>
                </div>
                <div className="source-actions">
                  <button className="tap icon-btn" aria-label="编辑" onClick={() => openEdit(s)}>
                    <IconPencil size={18} stroke={1.5} />
                  </button>
                  <button
                    className="tap icon-btn"
                    aria-label="删除"
                    onClick={() => {
                      removeSource(s.id)
                      toast('已删除')
                    }}
                  >
                    <IconTrash size={18} stroke={1.5} />
                  </button>
                  <Switch checked={s.enabled} onChange={() => toggleSource(s.id)} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {(importOpen || editId) && (
        <>
          <div className="mask" onClick={() => { setImportOpen(false); setEditId(null) }} />
          <div className="panel">
            <div className="panel-title">{importOpen ? '导入书源' : '编辑书源'}</div>
            <textarea
              className="source-textarea"
              value={draft}
              spellCheck={false}
              onChange={(e) => setDraft(e.target.value)}
            />
            {err && <div className="source-err">{err}</div>}
            <div className="panel-row" style={{ justifyContent: 'flex-end', gap: 12 }}>
              <button
                className="btn-ghost tap"
                onClick={() => { setImportOpen(false); setEditId(null) }}
              >
                取消
              </button>
              <button className="btn-primary tap" onClick={saveDraft}>
                保存
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
