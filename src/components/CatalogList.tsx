import { FixedSizeList } from 'react-window'
import { cx } from '@/lib/utils'
import type { ChapterItem } from '@/types'

interface CatalogListProps {
  chapters: ChapterItem[]
  activeIndex: number
  onSelect: (index: number) => void
  height?: number
}

interface RowData {
  chapters: ChapterItem[]
  activeIndex: number
  onSelect: (index: number) => void
}

/**
 * 虚拟化目录列表（react-window）
 * 章节数可达数千，长列表用虚拟滚动避免卡顿。
 */
export function CatalogList({ chapters, activeIndex, onSelect, height = 380 }: CatalogListProps) {
  const itemData: RowData = { chapters, activeIndex, onSelect }

  return (
    <FixedSizeList
      height={height}
      width="100%"
      itemCount={chapters.length}
      itemSize={46}
      itemData={itemData}
    >
      {({ index, style, data }) => {
        const ch = data.chapters[index]
        return (
          <div style={style}>
            <button
              className={cx(
                'reader-catalog-item',
                'tap',
                ch.index === data.activeIndex && 'reader-catalog-item-active',
              )}
              onClick={() => data.onSelect(ch.index)}
            >
              {ch.title}
            </button>
          </div>
        )
      }}
    </FixedSizeList>
  )
}
