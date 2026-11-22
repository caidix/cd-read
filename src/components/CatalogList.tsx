import { useState, useEffect, useMemo } from 'react'
import { FixedSizeList } from 'react-window'
import { IconSearch, IconX, IconCheck, IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import { cx } from '@/lib/utils'
import type { ChapterItem } from '@/types'

interface CatalogListProps {
  chapters: ChapterItem[]
  activeIndex: number
  /** 上次阅读位置（用于「上次」标记），可与 activeIndex 不同 */
  lastReadIndex?: number
  onSelect: (index: number) => void
  height?: number
}

/** 固定区间 Tab 配置 */
const RANGE_SIZE = 50

interface RangeTab {
  /** 区间起始章索引（含） */
  start: number
  /** 区间结束章索引（含） */
  end: number
  /** 显示标签，如 "1-50" */
  label: string
}

/**
 * 生成固定区间 Tab 列表
 * 例如 829 章 → [1-50, 51-100, ..., 801-829]
 */
function buildRangeTabs(total: number): RangeTab[] {
  if (total <= 0) return []
  const tabs: RangeTab[] = []
  for (let s = 0; s < total; s += RANGE_SIZE) {
    const e = Math.min(s + RANGE_SIZE - 1, total - 1)
    tabs.push({ start: s, end: e, label: `${s + 1}-${e + 1}` })
  }
  return tabs
}

/** 找到某个章节索引所属的 Tab 索引 */
function findTabIndexForChapter(chapterIndex: number, tabs: RangeTab[]): number {
  for (let i = 0; i < tabs.length; i++) {
    if (chapterIndex >= tabs[i].start && chapterIndex <= tabs[i].end) return i
  }
  return 0
}

/**
 * 虚拟滚动目录（react-window）
 * L4 设计：固定区间分页 Tab（每 50 章）+ 搜索 + 序号 + 已读✔ + 当前高亮 + 上次标记
 *
 * 交互设计：
 * - 默认自动定位到当前阅读章节所在的区间 Tab
 * - 搜索在当前选中的区间内进行（跨区间搜索需先切"全部"）
 * - Tab 栏支持横向滚动（长书时）
 * - 当前章节所在 Tab 有微弱指示器
 */
export function CatalogList({
  chapters,
  activeIndex,
  lastReadIndex,
  onSelect,
  height = 460,
}: CatalogListProps) {
  const [query, setQuery] = useState('')
  const [rangeIndex, setRangeIndex] = useState<number>(0)
  const [pageSize, setPageSize] = useState(0) // 0 = 显示选中区间的全部章节（不分页）

  const rangeTabs = useMemo(() => buildRangeTabs(chapters.length), [chapters.length])

  // 初始化 / activeIndex 变化时，自动定位到当前章节所在的 Tab
  useEffect(() => {
    if (rangeTabs.length > 0) {
      setRangeIndex(findTabIndexForChapter(activeIndex, rangeTabs))
    }
  }, [activeIndex, rangeTabs])

  /** 当前选中的区间内的原始章节数据 */
  const rangeChapters = useMemo(() => {
    if (rangeTabs.length === 0) return []
    if (query.trim()) {
      // 搜索模式：在当前区间内过滤
      const q = query.trim().toLowerCase()
      const tab = rangeTabs[rangeIndex]
      if (!tab) return chapters.filter((c) => c.title.toLowerCase().includes(q))
      return chapters.slice(tab.start, tab.end + 1).filter((c) =>
        c.title.toLowerCase().includes(q)
      )
    }
    // 非搜索模式：返回当前区间全部章节
    const tab = rangeTabs[rangeIndex]
    if (!tab) return chapters
    return chapters.slice(tab.start, tab.end + 1)
  }, [chapters, rangeIndex, rangeTabs, query])

  // 搜索/切换区间时重置内部页码（如果未来加二级分页的话）
  useEffect(() => {
    /* 区间变化时可在此做额外清理 */
  }, [query, rangeIndex])

  const totalInRange = rangeChapters.length
  const rowData = { list: rangeChapters, activeIndex, lastReadIndex, onSelect }

  // 计算当前区间信息用于显示
  const currentTab = rangeTabs[rangeIndex] ?? null
  const hasPrevTab = rangeIndex > 0
  const hasNextTab = rangeIndex < rangeTabs.length - 1

  return (
    <div className="catalog-wrap">
      {/* ====== 区间 Tab 栏（L4：紧凑胶囊 + 活跃指示 + 横向滚动）====== */}
      <div className="catalog-range-tabs">
        {/* 左箭头：切到上一个区间 */}
        <button
          className={cx('catalog-range-arrow tap', !hasPrevTab && 'catalog-range-arrow-disabled')}
          disabled={!hasPrevTab}
          onClick={() => hasPrevTab && setRangeIndex((i) => i - 1)}
          aria-label="上一组"
        >
          <IconChevronLeft size={16} stroke={1.5} />
        </button>

        {/* Tab 胶囊横向列表 */}
        <div className="catalog-range-scroll">
          <div className="catalog-range-list">
            {rangeTabs.map((tab, i) => {
              const isActive = i === rangeIndex
              const hasCurrentChapter = activeIndex >= tab.start && activeIndex <= tab.end
              return (
                <button
                  key={tab.start}
                  className={cx(
                    'catalog-range-chip tap',
                    isActive && 'catalog-range-chip-active',
                    !isActive && hasCurrentChapter && 'catalog-range-chip-has-current',
                  )}
                  onClick={() => setRangeIndex(i)}
                >
                  <span className="catalog-range-label">{tab.label}</span>
                  {hasCurrentChapter && !isActive && (
                    <span className="catalog-range-dot" />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* 右箭头：切到下一个区间 */}
        <button
          className={cx('catalog-range-arrow tap', !hasNextTab && 'catalog-range-arrow-disabled')}
          disabled={!hasNextTab}
          onClick={() => hasNextTab && setRangeIndex((i) => i + 1)}
          aria-label="下一组"
        >
          <IconChevronRight size={16} stroke={1.5} />
        </button>
      </div>

      {/* 区间信息条：显示 "第 101-150 章 / 共 829 章" */}
      {currentTab && (
        <div className="catalog-range-info">
          <span className="catalog-range-detail">
            第 <strong>{currentTab.start + 1}-{currentTab.end + 1}</strong> 章
            <span className="catalog-range-sep">/</span>
            共 <strong>{chapters.length}</strong> 章
          </span>
        </div>
      )}

      {/* ====== 搜索框（在区间内搜索）====== */}
      <div className="catalog-search">
        <div className="search-box">
          <IconSearch size={18} stroke={1.5} />
          <input
            value={query}
            placeholder={`在 ${currentTab?.label ?? '全部'} 章中搜索`}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              className="catalog-search-clear tap"
              aria-label="清除"
              onClick={() => setQuery('')}
            >
              <IconX size={16} stroke={1.5} />
            </button>
          )}
        </div>
        {query && (
          <div className="catalog-search-hint">
            找到 <strong>{totalInRange}</strong> 个结果
          </div>
        )}
      </div>

      {/* ====== 虚拟滚动列表 ====== */}
      <div className="catalog-list-area">
        {totalInRange === 0 ? (
          <div className="catalog-empty">
            <IconSearch size={32} stroke={1} className="catalog-empty-icon" />
            <p className="catalog-empty-text">无匹配章节</p>
            <p className="catalog-empty-hint">尝试其他关键词</p>
          </div>
        ) : (
          <FixedSizeList
            height={height}
            width="100%"
            itemCount={totalInRange}
            itemSize={48}
            itemData={rowData}
            itemKey={(i, d) => (d as typeof rowData).list[i].index}
          >
            {({ index, style, data }) => {
              const d = data as typeof rowData
              const ch = d.list[index]
              const isRead = ch.index < d.activeIndex
              const isCurrent = ch.index === d.activeIndex
              const isLast =
                d.lastReadIndex != null &&
                ch.index === d.lastReadIndex &&
                ch.index !== d.activeIndex
              return (
                <div style={style}>
                  <button
                    className={cx(
                      'reader-catalog-item',
                      'tap',
                      isCurrent && 'reader-catalog-item-active',
                      isRead && 'reader-catalog-item-read',
                    )}
                    onClick={() => d.onSelect(ch.index)}
                  >
                    <span className="ci-no">{ch.index + 1}</span>
                    <span className="ci-title">{ch.title}</span>
                    {isRead && <IconCheck size={15} stroke={1.5} className="ci-check" />}
                    {isLast && <span className="ci-last">上次</span>}
                  </button>
                </div>
              )
            }}
          </FixedSizeList>
        )}
      </div>

      {/* ====== 底部快捷跳转（L4：显示相邻区间入口）====== */}
      <div className="catalog-footer">
        <div className="catalog-nav-tabs">
          {hasPrevTab && (
            <button
              className="catalog-nav-btn tap"
              onClick={() => setRangeIndex((i) => i - 1)}
            >
              <IconChevronLeft size={14} stroke={1.5} />
              <span>{rangeTabs[rangeIndex - 1].label}</span>
            </button>
          )}
          {hasNextTab && (
            <button
              className="catalog-nav-btn tap"
              onClick={() => setRangeIndex((i) => i + 1)}
            >
              <span>{rangeTabs[rangeIndex + 1].label}</span>
              <IconChevronRight size={14} stroke={1.5} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
