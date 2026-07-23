import { useState } from 'react'
import {
  IconPlus,
  IconTrash,
  IconPencil,
  IconAdjustmentsHorizontal,
  IconInfoCircle,
} from '@tabler/icons-react'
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
          <button
            className="btn btn-secondary tap"
            style={{ borderRadius: 999, padding: '8px 14px', fontSize: 13 }}
            onClick={openImport}
          >
            <IconPlus size={16} stroke={1.5} />
            新增源
          </button>
        }
      />
      <div className="page-body no-scrollbar">
        <div className="section-head">
          <span>已启用小说源：{novelCount} 个</span>
        </div>

        {sources.length === 0 ? (
          <StateView type="empty" text="还没有书源，点击右上角导入" />
        ) : (
          <div className="card" style={{ padding: 0 }}>
            {sources.map((s) => (
              <div className="list-item" key={s.id}>
                <span className="li-icon">
                  <IconAdjustmentsHorizontal size={20} stroke={1.5} />
                </span>
                <span className="li-main">
                  <span className="li-title">
                    {s.name}
                    <span
                      className={`tag ${s.type === 'novel' ? 'tag-mint' : 'tag-neutral'}`}
                      style={{ marginLeft: 6 }}
                    >
                      {s.type === 'novel' ? '小说' : '视频'}
                    </span>
                  </span>
                  <span className="li-sub">{s.baseUrl}</span>
                </span>
                <span className="li-icon" style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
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
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 信息提示卡片 */}
        <div
          className="card"
          style={{ marginTop: 16, background: 'var(--color-primary-soft)', borderColor: 'transparent' }}
        >
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <IconInfoCircle size={20} stroke={1.5} style={{ color: 'var(--color-primary)', marginTop: 2, flex: 'none' }} />
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              书源规则化配置，可定义「搜索 / 列表 / 目录 / 正文」抓取规则。点击「新增源」体验配置面板。
            </div>
          </div>
        </div>
      </div>

      {/* 新增 / 编辑源面板 */}
      {(importOpen || editId) && (
        <>
          <div className="mask" onClick={() => { setImportOpen(false); setEditId(null) }} />
          <div className="sheet">
            <div className="sheet-grip" />
            <div className="sheet-title">{importOpen ? '导入书源' : '编辑书源'}</div>
            <div className="field">
              <label>源配置（YAML / JSON）</label>
              <textarea
                className="source-textarea"
                value={draft}
                spellCheck={false}
                onChange={(e) => setDraft(e.target.value)}
              />
            </div>
            {err && <div className="source-err">{err}</div>}
            <div className="sheet-actions">
              <button
                className="btn btn-secondary tap"
                style={{ flex: 1 }}
                onClick={() => { setImportOpen(false); setEditId(null) }}
              >
                取消
              </button>
              <button className="btn btn-primary tap" style={{ flex: 1 }} onClick={saveDraft}>
                保存
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
