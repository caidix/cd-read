import { useNavigate } from 'react-router-dom'
import { IconChevronLeft, IconInfoCircle } from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'

// 纯 CSS 二维码占位（确定性伪随机格阵，仅作演示）
const CELLS = Array.from({ length: 21 * 21 }, (_, i) => {
  const v = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453)
  return v - Math.floor(v) > 0.5
})

export function ImportWifi() {
  const navigate = useNavigate()
  return (
    <div className="page">
      <AppBar
        title="WiFi 传书"
        left={
          <button className="tap icon-btn" aria-label="返回" onClick={() => navigate(-1)}>
            <IconChevronLeft size={22} stroke={1.5} />
          </button>
        }
      />

      <div className="page-body no-scrollbar wifi-page">
        <div className="card">
          <div className="section-head">
            <span>WiFi 传书</span>
          </div>
          <p className="muted" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            在同一 WiFi 下访问下方地址，或扫码上传。
          </p>
          <div className="wifi-addr">192.168.1.100:8080</div>
          <div className="qr">
            {CELLS.map((on, i) => (
              <i key={i} style={{ opacity: on ? 1 : 0 }} />
            ))}
          </div>
          <div className="wifi-hint">
            <IconInfoCircle size={16} stroke={1.5} />
            <span>确保手机与电脑处于同一局域网。传输不经过公网，安全私密。</span>
          </div>
        </div>

        <div className="section-head">
          <span>传输列表</span>
        </div>
        <div className="wifi-xfer">
          <div className="card">
            <div className="li-title">三体.txt</div>
            <div className="progress" style={{ marginTop: 8 }}>
              <i style={{ width: '62%' }} />
            </div>
            <div className="li-sub" style={{ marginTop: 4 }}>
              传输中 · 62%
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
