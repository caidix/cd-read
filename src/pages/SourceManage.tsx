import { useState } from 'react'
import {
  IconPlus,
  IconTrash,
  IconPencil,
  IconAdjustmentsHorizontal,
  IconInfoCircle,
  IconLink,
  IconWorld,
  IconRotateClockwise,
  IconCheck,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { Switch } from '@/components/Switch'
import { StateView } from '@/components/StateView'
import { toast } from '@/components/Toast'
import { useSourceStore } from '@/store/useSourceStore'
import { parseSourceConfig, serializeSource } from '@/services/sourceCodec'
import type { SourceConfig } from '@/types'

/** 相对时间格式化（订阅更新时间） */
function fmtAgo(ts: number): string {
  if (!ts) return '未同步'
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  if (m < 1) return '刚刚'
  if (m < 60) return `${m} 分钟前`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} 小时前`
  return `${Math.floor(h / 24)} 天前`
}

export function SourceManage() {
  const sources = useSourceStore((s) => s.sources)
  const toggleSource = useSourceStore((s) => s.toggleSource)
  const removeSource = useSourceStore((s) => s.removeSource)
  const addSource = useSourceStore((s) => s.addSource)
  const updateSource = useSourceStore((s) => s.updateSource)
  const subscriptions = useSourceStore((s) => s.subscriptions)
  const addSubscription = useSourceStore((s) => s.addSubscription)
  const removeSubscription = useSourceStore((s) => s.removeSubscription)
  const refreshSubscriptions = useSourceStore((s) => s.refreshSubscriptions)
  const importSources = useSourceStore((s) => s.importSources)

  const [subUrl, setSubUrl] = useState('')
  const [subLoading, setSubLoading] = useState(false)

  const doSubscribe = async () => {
    const url = subUrl.trim()
    if (!url) {
      toast('请粘贴书源订阅链接')
      return
    }
    setSubLoading(true)
    try {
      await addSubscription(url)
      toast('订阅成功，已合并书源')
      setSubUrl('')
    } catch (e) {
      toast(e instanceof Error ? e.message : '订阅失败')
    } finally {
      setSubLoading(false)
    }
  }

  const doRefreshAll = async () => {
    setSubLoading(true)
    try {
      await refreshSubscriptions()
    } finally {
      setSubLoading(false)
    }
  }

  const loadExample = async () => {
    try {
      const resp = await fetch(`${import.meta.env.BASE_URL}sources/example.json`)
      if (!resp.ok) throw new Error('示例文件缺失')
      importSources(await resp.text())
    } catch (e) {
      toast(e instanceof Error ? e.message : '加载示例失败')
    }
  }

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

        {/* 书源订阅 */}
        <div className="section-head" style={{ marginTop: 20 }}>
          <span>书源订阅</span>
          {subscriptions.length > 0 && (
            <button
              className="btn btn-sm btn-secondary tap"
              style={{ marginLeft: 'auto' }}
              disabled={subLoading}
              onClick={doRefreshAll}
            >
              <IconRotateClockwise size={14} stroke={1.5} />
              刷新全部
            </button>
          )}
        </div>

        <div className="card" style={{ padding: 14, gap: 10, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <div className="search-box" style={{ flex: 1, margin: 0 }}>
              <IconLink size={18} stroke={1.5} />
              <input
                value={subUrl}
                placeholder="粘贴书源订阅链接（JSON / YAML 数组）"
                onChange={(e) => setSubUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && doSubscribe()}
              />
            </div>
            <button
              className="btn btn-primary tap"
              style={{ padding: '0 16px', borderRadius: 999, whiteSpace: 'nowrap' }}
              disabled={subLoading}
              onClick={doSubscribe}
            >
              {subLoading ? '同步中' : '订阅'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              className="btn btn-sm btn-secondary tap"
              disabled={subLoading}
              onClick={loadExample}
            >
              加载示例（演示）
            </button>
          </div>

          {subscriptions.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.6 }}>
              还没有订阅。粘贴一个书源仓库链接，一键拉取并合并到「已启用小说源」。
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {subscriptions.map((sub) => (
                <div
                  key={sub.url}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}
                >
                  <IconWorld size={16} stroke={1.5} style={{ color: 'var(--text-tertiary)', flex: 'none' }} />
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {sub.url}
                  </span>
                  <span style={{ color: 'var(--text-tertiary)', flex: 'none' }}>
                    <IconCheck size={14} stroke={1.5} style={{ color: 'var(--color-mint)', verticalAlign: '-2px', marginRight: 2 }} />
                    {fmtAgo(sub.updatedAt)}
                  </span>
                  <button
                    className="tap icon-btn"
                    aria-label="刷新该订阅"
                    disabled={subLoading}
                    onClick={() => refreshSubscriptions()}
                  >
                    <IconRotateClockwise size={16} stroke={1.5} />
                  </button>
                  <button
                    className="tap icon-btn"
                    aria-label="删除订阅"
                    disabled={subLoading}
                    onClick={() => {
                      removeSubscription(sub.url)
                      toast('已取消订阅')
                    }}
                  >
                    <IconTrash size={16} stroke={1.5} />
                  </button>
                </div>
              ))}
            </div>
          )}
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
