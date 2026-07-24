import { useNavigate } from 'react-router-dom'
import {
  IconChevronLeft,
  IconChevronRight,
  IconFolder,
  IconWifi,
  IconCloud,
  IconLink,
  IconWorld,
  IconReplace,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'

interface Channel {
  key: string
  title: string
  sub: string
  Icon: typeof IconFolder
  path: string
  primary?: boolean
}

const CHANNELS: Channel[] = [
  { key: 'local', title: '本地文件', sub: '从设备选择 txt / epub', Icon: IconFolder, path: '/import/local', primary: true },
  { key: 'wifi', title: 'WiFi 传书', sub: '同网扫码极速传书', Icon: IconWifi, path: '/import/wifi' },
  { key: 'cloud', title: '云盘', sub: '百度网盘 / 阿里云盘', Icon: IconCloud, path: '/import/cloud' },
  { key: 'link', title: '粘贴链接', sub: '直接粘贴书籍地址', Icon: IconLink, path: '/import/link' },
  { key: 'source', title: '在线书源', sub: '全网书源一键搜索', Icon: IconWorld, path: '/import/source' },
  { key: 'fix', title: '通用解析纠错', sub: '乱码修复 / 编码切换', Icon: IconReplace, path: '/import/fix' },
]

export function ImportCenter() {
  const navigate = useNavigate()
  return (
    <div className="page">
      <AppBar title="导入中心" />

      <div className="page-body no-scrollbar">
        {/* 主入口：导入本地书籍 */}
        <button className="import-entry tap" onClick={() => navigate('/import/local')}>
          <span className="import-entry-icon">
            <IconFolder size={26} stroke={1.5} />
          </span>
          <span className="import-entry-text">
            <span className="import-entry-title">导入本地书籍</span>
            <span className="import-entry-sub">支持 txt / epub / PDF，本地优先不上传</span>
          </span>
          <IconChevronRight className="import-entry-arrow" size={20} stroke={1.5} />
        </button>

        <div className="section-head">
          <span>更多导入方式</span>
        </div>

        <div className="channel-grid">
          {CHANNELS.filter((c) => c.key !== 'local').map((c) => (
            <button
              key={c.key}
              className="card channel-card tap"
              onClick={() => navigate(c.path)}
            >
              <span className="channel-ic">
                <c.Icon size={24} stroke={1.5} />
              </span>
              <span className="channel-main">
                <span className="channel-title">{c.title}</span>
                <span className="channel-sub">{c.sub}</span>
              </span>
              <IconChevronRight className="import-entry-arrow" size={18} stroke={1.5} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
