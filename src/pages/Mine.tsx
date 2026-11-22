import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconUser,
  IconFolderPlus,
  IconTrash,
  IconBook,
  IconChartBar,
  IconChevronRight,
  IconAdjustments,
  IconBookmark,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { useBookStore } from '@/store/useBookStore'
import { getCacheSize, clearAllCache } from '@/lib/storage'
import { formatBytes } from '@/lib/utils'
import { toast } from '@/components/Toast'

export function Mine() {
  const navigate = useNavigate()
  const books = useBookStore((s) => s.books)

  const [cacheSize, setCacheSize] = useState(0)

  const refresh = () => {
    getCacheSize().then(setCacheSize)
  }
  useEffect(refresh, [])

  const clearCache = async () => {
    await clearAllCache()
    refresh()
    toast('章节缓存已清空')
  }

  // 已读数量（有阅读进度的书）
  const readCount = books.filter((b) => (b.lastReadPosition ?? 0) > 0).length

  return (
    <div className="page">
      <AppBar title="我的" />
      <div className="page-body no-scrollbar">
        {/* 用户卡片 */}
        <div
          className="card"
          style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 8 }}
        >
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              background: 'var(--color-primary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 'none',
            }}
          >
            <IconUser size={28} stroke={1.5} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 'var(--fs-subtitle)', fontWeight: 'var(--fw-semibold)', color: 'var(--text-primary)' }}>
              阅读者
            </div>
            <div style={{ fontSize: 'var(--fs-caption)', color: 'var(--text-tertiary)', marginTop: 3 }}>
              已读 {readCount} 本 · 纯净无广告
            </div>
          </div>
        </div>

        {/* 阅读设置（统一入口，跳阅读配置页） */}
        <div className="section-head">
          <span>阅读设置</span>
        </div>
        <div className="card" style={{ padding: 0 }}>
          <button
            className="list-item tap"
            style={{ width: '100%', border: 'none' }}
            onClick={() => navigate('/reader-settings')}
          >
            <span className="li-icon">
              <IconAdjustments size={20} stroke={1.5} />
            </span>
            <span className="li-main">
              <span className="li-title">阅读设置</span>
              <span className="li-sub">字号 · 行距 · 主题 · 翻页 · 听书</span>
            </span>
            <IconChevronRight size={18} stroke={1.5} className="li-icon" />
          </button>
        </div>

        {/* 书库 */}
        <div className="section-head">
          <span>书库</span>
        </div>
        <div className="card" style={{ padding: 0 }}>
          <button
            className="list-item tap"
            style={{ width: '100%', border: 'none' }}
            onClick={() => navigate('/import')}
          >
            <span className="li-icon">
              <IconFolderPlus size={20} stroke={1.5} />
            </span>
            <span className="li-main">
              <span className="li-title">导入书籍</span>
              <span className="li-sub">本地 / WiFi / 云盘 / 书源</span>
            </span>
            <IconChevronRight size={18} stroke={1.5} className="li-icon" />
          </button>
          <button
            className="list-item tap"
            style={{ width: '100%', border: 'none', borderTop: '1px solid var(--divider)' }}
            onClick={() => navigate('/data')}
          >
            <span className="li-icon">
              <IconChartBar size={20} stroke={1.5} />
            </span>
            <span className="li-main">
              <span className="li-title">阅读数据</span>
              <span className="li-sub">时长 · 热力 · 进度</span>
            </span>
            <IconChevronRight size={18} stroke={1.5} className="li-icon" />
          </button>
          <button
            className="list-item tap"
            style={{ width: '100%', border: 'none', borderTop: '1px solid var(--divider)' }}
            onClick={() => navigate('/marks')}
          >
            <span className="li-icon">
              <IconBookmark size={20} stroke={1.5} />
            </span>
            <span className="li-main">
              <span className="li-title">书签与笔记</span>
              <span className="li-sub">跨书管理书签 · 批注</span>
            </span>
            <IconChevronRight size={18} stroke={1.5} className="li-icon" />
          </button>
          <div className="list-item" style={{ borderTop: '1px solid var(--divider)' }}>
            <span className="li-icon">
              <IconTrash size={20} stroke={1.5} />
            </span>
            <span className="li-main">
              <span className="li-title">缓存管理</span>
              <span className="li-sub">
                {cacheSize ? `已用 ${formatBytes(cacheSize)}` : '暂无缓存'}
              </span>
            </span>
            <button
              className="btn btn-secondary tap"
              style={{ padding: '6px 12px', fontSize: 12, borderRadius: 999 }}
              onClick={clearCache}
            >
              清空
            </button>
          </div>
        </div>

        {/* 关于 */}
        <div className="section-head">
          <span>关于</span>
        </div>
        <div className="card" style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 600,
              color: 'var(--text-primary)',
              marginBottom: 8,
            }}
          >
            <IconBook size={20} stroke={1.5} style={{ color: 'var(--color-primary)' }} />
            CD-Read 纯净阅读
          </div>
          本地优先 · 多源聚合 · 纯净无广告。所有导入书籍仅在你的设备本地解析与存储。
        </div>
      </div>
    </div>
  )
}
