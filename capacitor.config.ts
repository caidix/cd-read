import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Capacitor 原生封装配置
 * - 权限最小化：仅网络 + 本地存储
 * - 无开屏广告、无推送、无后台自启
 * webDir 指向 Vite 构建产物 dist，执行 `npm run build` 后 `npx cap sync` 同步到原生工程。
 */
const config: CapacitorConfig = {
  appId: 'com.purereader.app',
  appName: '纯净阅读',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    StatusBar: {
      style: 'default',
      backgroundColor: '#FFFFFF',
      // 阅读页沉浸式：状态栏覆盖在 WebView 上，配合 JS hide/show 与 env(safe-area-inset-top)
      overlaysWebView: true,
    },
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: true,
    },
  },
}

export default config
