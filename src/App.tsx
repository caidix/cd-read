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
import { useReaderStore } from '@/store/useReaderStore'
import { useSourceStore } from '@/store/useSourceStore'
import { Bookshelf } from '@/pages/Bookshelf'
import { Search } from '@/pages/Search'
import { BookDetail } from '@/pages/BookDetail'
import { Reader } from '@/pages/Reader'
import { Video } from '@/pages/Video'
import { SourceManage } from '@/pages/SourceManage'
import { Settings } from '@/pages/Settings'
import { Mine } from '@/pages/Mine'
import { ImportCenter } from '@/pages/ImportCenter'
import { ImportLocal } from '@/pages/ImportLocal'
import { ImportWifi } from '@/pages/ImportWifi'
import { ImportCloud } from '@/pages/ImportCloud'
import { ImportLink } from '@/pages/ImportLink'
import { ImportSource } from '@/pages/ImportSource'
import { ImportFix } from '@/pages/ImportFix'
import { ReadingData } from '@/pages/ReadingData'
import { ReaderSettings } from '@/pages/ReaderSettings'
import { Marks } from '@/pages/Marks'

/** 应用外壳：应用主题、底部 Tab、Toast 容器 */
function Shell() {
  const location = useLocation()
  const theme = useSettingStore((s) => s.theme)
  const brightness = useReaderStore((s) => s.brightness)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  // React 接管后移除首屏防闪遮罩，改由下方全局 overlay 维持亮度
  useEffect(() => {
    document.getElementById('boot-dim')?.remove()
  }, [])

  // 启动后自动刷新书源订阅（仅在有订阅时触发；原生端走 CapacitorHttp 绕过 CORS）
  useEffect(() => {
    const subs = useSourceStore.getState().subscriptions
    if (subs.length) {
      useSourceStore.getState().refreshSubscriptions()
    }
  }, [])

  // 阅读页为沉浸式全屏，隐藏底部 Tab
  const hideTab = location.pathname.startsWith('/read/')

  return (
    <div className="app-shell">
      <main className="page-area">
        <Outlet />
      </main>
      {!hideTab && <BottomTab />}
      <ToastHost />
      {/* 全局亮度遮罩：覆盖整个 APP，设置页调节时实时生效；不拦截点击，低于弹窗/Toast */}
      {brightness < 1 && (
        <div className="app-brightness-overlay" style={{ opacity: 1 - brightness }} />
      )}
    </div>
  )
}

export function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Bookshelf />} />
          <Route path="/search" element={<Search />} />
          <Route path="/book/:id" element={<BookDetail />} />
          <Route path="/read/:id" element={<Reader />} />
          <Route path="/video" element={<Video />} />
          <Route path="/sources" element={<SourceManage />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/reader-settings" element={<ReaderSettings />} />
          <Route path="/mine" element={<Mine />} />
          <Route path="/import" element={<ImportCenter />} />
          <Route path="/import/local" element={<ImportLocal />} />
          <Route path="/import/wifi" element={<ImportWifi />} />
          <Route path="/import/cloud" element={<ImportCloud />} />
          <Route path="/import/link" element={<ImportLink />} />
          <Route path="/import/source" element={<ImportSource />} />
          <Route path="/import/fix" element={<ImportFix />} />
          <Route path="/data" element={<ReadingData />} />
          <Route path="/marks" element={<Marks />} />
          <Route path="*" element={<Bookshelf />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
