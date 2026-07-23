import { useNavigate } from 'react-router-dom'
import {
  IconBooks,
  IconDeviceTv,
  IconAdjustmentsHorizontal,
  IconSettings,
  IconShieldCheck,
  IconChevronRight,
} from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { ListRow } from '@/components/ListRow'

export function Mine() {
  const navigate = useNavigate()

  const items = [
    { icon: IconBooks, label: '我的书架', to: '/' },
    { icon: IconDeviceTv, label: '影视（预留）', to: '/video' },
    { icon: IconAdjustmentsHorizontal, label: '源管理', to: '/sources' },
    { icon: IconSettings, label: '设置', to: '/settings' },
  ]

  return (
    <div className="page">
      <AppBar title="我的" />
      <div className="page-body no-scrollbar">
        <div className="mine-hero">
          <div className="mine-logo">
            <IconShieldCheck size={28} stroke={1.5} />
          </div>
          <div className="mine-title">纯净阅读</div>
          <div className="mine-sub">纯本地 · 无广告 · 多源聚合</div>
        </div>

        <div className="list-group">
          {items.map(({ icon: Icon, label, to }) => (
            <ListRow
              key={to}
              title={
                <span className="mine-row-title">
                  <Icon size={20} stroke={1.5} />
                  {label}
                </span>
              }
              onClick={() => navigate(to)}
              trailing={<IconChevronRight size={18} stroke={1.5} />}
            />
          ))}
        </div>

        <div className="empty-hint" style={{ padding: '24px' }}>
          所有数据均保存在本机，离线可用，永久属于你。
        </div>
      </div>
    </div>
  )
}
