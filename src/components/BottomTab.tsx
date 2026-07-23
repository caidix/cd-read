import { NavLink } from 'react-router-dom'
import { IconBooks, IconDeviceTv, IconAdjustmentsHorizontal, IconUser } from '@tabler/icons-react'
import { cx } from '@/lib/utils'

const TABS = [
  { to: '/', label: '书架', Icon: IconBooks, end: true },
  { to: '/video', label: '影视', Icon: IconDeviceTv, end: false },
  { to: '/sources', label: '源管理', Icon: IconAdjustmentsHorizontal, end: false },
  { to: '/mine', label: '我的', Icon: IconUser, end: false },
]

/** 底部 Tab 导航：书架 / 影视 / 源管理 / 我的（影视预留空页面） */
export function BottomTab() {
  return (
    <nav className="bottom-tab safe-bottom" aria-label="主导航">
      {TABS.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => cx('tab-item', 'tap', isActive && 'tab-active')}
        >
          <Icon size={22} stroke={1.5} />
          <span className="tab-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
