/**
 * 骨架屏占位组件（流式加载 / shimmer 流光）。
 * 纯展示、无状态、无副作用。外框复用真实布局 class（.list-item / .detail-hero /
 * .detail-cover / .detail-info），行高与间距由真实结构决定；components.css 里的
 * .sk-* 只负责「灰条」自身尺寸。
 */

interface SkeletonListProps {
  /** 骨架行数，默认 5 */
  rows?: number
  /** 是否套用卡片行（导入源列表用 `.list-item card`），默认 false */
  card?: boolean
}

/** 列表行骨架：外包复用 .list-item 真实结构，保证行高与加载后完全一致 */
export function SkeletonList({ rows = 5, card = false }: SkeletonListProps) {
  return (
    <div aria-busy="true" aria-label="加载中">
      {Array.from({ length: rows }, (_, i) => (
        <div className={card ? 'list-item card' : 'list-item'} key={i}>
          <span className="li-icon">
            <span className="sk-dot shimmer" />
          </span>
          <span className="li-main">
            <span className="li-title">
              <span className="sk-bar sk-bar-lg sk-bar-w1 shimmer" />
            </span>
            <span className="li-sub">
              <span className="sk-bar sk-bar-w2 shimmer" />
            </span>
          </span>
        </div>
      ))}
    </div>
  )
}

/** 详情骨架：复用 .detail-hero / .detail-cover / .detail-info，零尺寸漂移 */
export function SkeletonDetail() {
  return (
    <div className="detail-hero" aria-busy="true" aria-label="加载中">
      <div className="detail-cover">
        <div className="cover shimmer" />
      </div>
      <div className="detail-info">
        <span className="sk-bar sk-bar-lg shimmer" style={{ width: '70%' }} />
        <span className="sk-bar shimmer" style={{ width: '40%', marginTop: 10 }} />
        <div className="sk-chips">
          <span className="sk-chip shimmer" />
          <span className="sk-chip shimmer" />
          <span className="sk-chip shimmer" />
        </div>
      </div>
    </div>
  )
}
