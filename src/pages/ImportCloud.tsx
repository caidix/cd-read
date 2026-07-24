import { useNavigate } from 'react-router-dom'
import { IconChevronLeft, IconCloud, IconChevronRight } from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { toast } from '@/components/Toast'

const CLOUDS = [
  { name: '百度网盘', used: '已用 12.4 GB / 2055 GB' },
  { name: '阿里云盘', used: '已用 86 GB / 6 TB' },
  { name: 'OneDrive', used: '已用 3.1 GB / 5 GB' },
]

export function ImportCloud() {
  const navigate = useNavigate()
  return (
    <div className="page">
      <AppBar
        title="云盘"
        left={
          <button className="tap icon-btn" aria-label="返回" onClick={() => navigate(-1)}>
            <IconChevronLeft size={22} stroke={1.5} />
          </button>
        }
      />

      <div className="page-body no-scrollbar">
        <div className="search-box">
          <input placeholder="搜索云盘文件" />
        </div>
        <div className="section-head">
          <span>我的云盘</span>
        </div>

        <div className="cloud-list">
          {CLOUDS.map((c) => (
            <div key={c.name} className="list-item card cloud-item" style={{ marginTop: 10 }}>
              <span className="li-icon">
                <IconCloud size={20} stroke={1.5} />
              </span>
              <span className="li-main">
                <span className="li-title">{c.name}</span>
                <span className="li-sub">{c.used}</span>
              </span>
              <button
                className="btn btn-secondary tap"
                style={{ borderRadius: 999, padding: '6px 12px', fontSize: 13 }}
                onClick={() => toast('云盘授权需在 App 设置中绑定（开发态暂未接入）')}
              >
                选择
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
