import { useState } from 'react'
import {
  IconCheck,
  IconRefresh,
  IconX,
} from '@tabler/icons-react'
import { toast } from '@/components/Toast'
import { useSourceStore } from '@/store/useSourceStore'
import { findAltSources } from '@/services/bookService'
import type { AltSource } from '@/types'

interface Props {
  open: boolean
  /** 书名，用于跨源匹配 */
  title: string
  current: AltSource
  /** 已知备选源（已匹配过的） */
  alts: AltSource[]
  onClose: () => void
  /** 选中某源（由父级执行切换 + 刷新） */
  onSwitch: (alt: AltSource) => void
}

/**
 * 换源底部抽屉：列出当前源、已知备选、以及「搜索其他书源」实时匹配结果。
 * 选中即回调 onSwitch，父级负责真正切换并刷新目录。
 */
export function SourceSwitchSheet({ open, title, current, alts, onClose, onSwitch }: Props) {
  const [found, setFound] = useState<AltSource[]>([])
  const [searching, setSearching] = useState(false)

  const runSearch = async () => {
    setSearching(true)
    try {
      const sources = useSourceStore.getState().sources
      const list = await findAltSources(title, sources, current.sourceId)
      // 过滤掉已存在的（当前源 + 已知备选）
      const known = new Set<string>([
        `${current.sourceId}::${current.bookUrl}`,
        ...alts.map((a) => `${a.sourceId}::${a.bookUrl}`),
      ])
      const fresh = list.filter((b) => !known.has(`${b.sourceId}::${b.bookUrl}`))
      setFound(fresh)
      if (fresh.length === 0) toast('未在其他书源找到同名书籍')
    } catch {
      toast('搜索失败，请检查网络')
    } finally {
      setSearching(false)
    }
  }

  const options: AltSource[] = [
    current,
    ...alts.filter((a) => !(a.sourceId === current.sourceId && a.bookUrl === current.bookUrl)),
    ...found,
  ]

  return (
    <>
      <div className={`sheet-mask ${open ? 'open' : ''}`} onClick={onClose} />
      <div className={`sheet ${open ? 'open' : ''}`} style={{ maxHeight: '72vh', overflowY: 'auto' }}>
        <div className="sheet-grip" />
        <div className="sheet-title">切换书源</div>

        <div className="lib-list">
          {options.map((opt) => {
            const isCurrent = opt.sourceId === current.sourceId && opt.bookUrl === current.bookUrl
            return (
              <button
                key={`${opt.sourceId}::${opt.bookUrl}`}
                className="setting-row tap"
                style={{ width: '100%', textAlign: 'left' }}
                onClick={() => {
                  if (!isCurrent) onSwitch(opt)
                  else onClose()
                }}
              >
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <span style={{ color: 'var(--text-primary)', fontSize: 15 }}>{opt.sourceName}</span>
                  <span
                    style={{
                      color: 'var(--text-tertiary)',
                      fontSize: 12,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: '62vw',
                    }}
                  >
                    {opt.bookUrl}
                  </span>
                </span>
                {isCurrent && <IconCheck size={20} stroke={1.5} style={{ color: 'var(--color-primary)' }} />}
              </button>
            )
          })}
        </div>

        <div className="sheet-actions">
          <button className="btn btn-secondary btn-block tap" onClick={onClose}>
            <IconX size={18} stroke={1.5} />
            取消
          </button>
          <button
            className="btn btn-primary btn-block tap"
            onClick={runSearch}
            disabled={searching}
          >
            <IconRefresh size={18} stroke={1.5} />
            {searching ? '搜索中…' : '搜索其他书源'}
          </button>
        </div>
      </div>
    </>
  )
}
