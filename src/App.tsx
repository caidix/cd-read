import { useEffect } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Outlet,
  useLocation,
} from 'react-router-dom'
import { BottomTab } from '@/components/BottomTab'
import { ToastHost } from '@/components/Toast'
import { useSettingStore } from '@/store/useSettingStore'
import { Bookshelf } from '@/pages/Bookshelf'
import { Search } from '@/pages/Search'
import { BookDetail } from '@/pages/BookDetail'
import { Reader } from '@/pages/Reader'
import { Video } from '@/pages/Video'
import { SourceManage } from '@/pages/SourceManage'
import { Settings } from '@/pages/Settings'
import { Mine } from '@/pages/Mine'

/** 应用外壳：应用主题、底部 Tab、Toast 容器 */
function Shell() {
  const location = useLocation()
  const theme = useSettingStore((s) => s.theme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  // 阅读页为沉浸式全屏，隐藏底部 Tab
  const hideTab = location.pathname.startsWith('/read/')

  return (
    <div className="app-shell">
      <main className="page-area">
        <Outlet />
      </main>
      {!hideTab && <BottomTab />}
      <ToastHost />
    </div>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Bookshelf />} />
          <Route path="/search" element={<Search />} />
          <Route path="/book/:id" element={<BookDetail />} />
          <Route path="/read/:id" element={<Reader />} />
          <Route path="/video" element={<Video />} />
          <Route path="/sources" element={<SourceManage />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/mine" element={<Mine />} />
          <Route path="*" element={<Bookshelf />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
