import { useNavigate } from 'react-router-dom'
import {
  IconChevronLeft,
  IconClock,
  IconCalendar,
  IconFlame,
  IconChecks,
  IconTrendingUp,
  IconBook,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { StateView } from '@/components/StateView'
import { useReadingDataStore } from '@/store/useReadingDataStore'
import { useBookStore } from '@/store/useBookStore'

/** 分钟 → "Xh Ym" */
function fmtDuration(min: number): string {
  const m = Math.round(min)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r > 0 ? `${h}h ${r}m` : `${h}h`
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

export function ReadingData() {
  const navigate = useNavigate()
  const data = useReadingDataStore()
  const books = useBookStore((s) => s.books)

  const week = data.getWeek()
  const weekMin = week.reduce((a, b) => a + b, 0)
  const totalMin = data.totalMinutes()
  const streak = data.streak()
  const heat = data.heatLevels()
  const maxBar = Math.max(...week, 1)

  const finished = books.filter(
    (b) => b.totalChapters && b.lastReadChapter + 1 >= b.totalChapters,
  ).length
  const inProgress = books
    .filter((b) => b.totalChapters && b.lastReadChapter + 1 < b.totalChapters)
    .sort((a, b) => b.updatedAt - a.updatedAt)

  const avgDaily = weekMin / 7
  // 取最近在读的一本，按 8 分钟/章 估算剩余时长
  const top = inProgress[0]
  let estDays: number | null = null
  let estBook = ''
  if (top && avgDaily > 0) {
    const remainCh = top.totalChapters! - top.lastReadChapter - 1
    const estMin = remainCh * 8
    estDays = Math.ceil(estMin / avgDaily)
    estBook = top.title
  }

  const empty = totalMin === 0 && books.length === 0

  return (
    <div className="page">
      <AppBar
        title="阅读数据"
        left={
          <button className="tap icon-btn" aria-label="返回" onClick={() => navigate(-1)}>
            <IconChevronLeft size={22} stroke={1.5} />
          </button>
        }
      />

      <div className="page-body no-scrollbar">
        {empty ? (
          <div className="card" style={{ padding: 'var(--space-lg)', textAlign: 'center' }}>
            <IconBook size={40} stroke={1.5} style={{ color: 'var(--text-tertiary)' }} />
            <p className="li-sub" style={{ marginTop: 10 }}>
              还没有阅读记录，去书架挑一本书开始吧
            </p>
          </div>
        ) : (
          <>
            {/* 2x2 统计卡 */}
            <div className="stat-grid">
              <div className="card stat-card">
                <span className="stat-ic">
                  <IconClock size={20} stroke={1.5} />
                </span>
                <span className="stat-num stat-num-sm">{fmtDuration(totalMin)}</span>
                <span className="stat-label">累计阅读</span>
              </div>
              <div className="card stat-card">
                <span className="stat-ic">
                  <IconCalendar size={20} stroke={1.5} />
                </span>
                <span className="stat-num stat-num-sm">{fmtDuration(weekMin)}</span>
                <span className="stat-label">本周阅读</span>
              </div>
              <div className="card stat-card">
                <span className="stat-ic">
                  <IconFlame size={20} stroke={1.5} />
                </span>
                <span className="stat-num">{streak}</span>
                <span className="stat-label">连续天数</span>
              </div>
              <div className="card stat-card">
                <span className="stat-ic">
                  <IconChecks size={20} stroke={1.5} />
                </span>
                <span className="stat-num">{finished}</span>
                <span className="stat-label">读完本数</span>
              </div>
            </div>

            {/* 近 7 天柱状图 */}
            <div className="section-head">
              <span>近 7 天</span>
            </div>
            <div className="card bar-chart">
              <div className="bar-row">
                {week.map((v, i) => {
                  const d = new Date()
                  d.setDate(d.getDate() - (6 - i))
                  const wd = WEEKDAYS[d.getDay()]
                  const h = v > 0 ? Math.max((v / maxBar) * 100, 6) : 0
                  return (
                    <div className="bar-col" key={i}>
                      <div className="bar" style={{ ['--h' as string]: `${h}%` }} />
                      <span className="bar-label">{wd}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* 预计读完 */}
            <div className="section-head">
              <span>阅读预测</span>
            </div>
            <div className="card estimate-card">
              <span className="stat-ic">
                <IconTrendingUp size={20} stroke={1.5} />
              </span>
              <div className="estimate-main">
                {estDays === null ? (
                  <span>开始阅读以生成预测</span>
                ) : (
                  <span>
                    预计 <b>{estDays}</b> 天后读完《{estBook}》
                  </span>
                )}
              </div>
              <div className="estimate-sub">
                本周日均 {fmtDuration(avgDaily)} · 按 8 分钟/章估算
              </div>
            </div>

            {/* 阅读热力（近 35 天） */}
            <div className="section-head">
              <span>阅读热力</span>
            </div>
            <div className="card heat-calendar">
              <div className="heat-grid" style={{ gridTemplateColumns: 'repeat(7, 1fr)' }}>
                {heat.map((h) => (
                  <span
                    key={h.date}
                    className="heat-cell"
                    title={`${h.date} · ${h.level > 0 ? '已读' : '未读'}`}
                    style={{ background: `var(--heat-${h.level})` }}
                  />
                ))}
              </div>
              <div className="heat-legend">
                <span>少</span>
                {[0, 1, 2, 3, 4].map((l) => (
                  <span
                    key={l}
                    className="heat-cell"
                    style={{ background: `var(--heat-${l})`, width: 12, height: 12 }}
                  />
                ))}
                <span>多</span>
              </div>
            </div>

            {/* 在读进度 */}
            <div className="section-head">
              <span>在读进度（{inProgress.length}）</span>
            </div>
            {inProgress.length === 0 ? (
              <StateView type="empty" compact text="暂无在读书籍" />
            ) : (
              <div className="progress-list">
                {inProgress.map((b) => {
                  const pct = Math.min(
                    100,
                    Math.round(((b.lastReadChapter + 1) / b.totalChapters!) * 100),
                  )
                  return (
                    <button
                      key={b.id}
                      className="card pl-item tap"
                      onClick={() => navigate(`/read/${b.id}`)}
                    >
                      <div className="pl-head">
                        <IconBook size={18} stroke={1.5} />
                        <span className="pl-title">{b.title}</span>
                        <span className="pl-pct">{pct}%</span>
                      </div>
                      <div className="progress">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="pl-sub">
                        第 {b.lastReadChapter + 1} / {b.totalChapters} 章
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
