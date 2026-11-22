# rules/platform.md — 多端部署与验证

## 部署矩阵

| 产物 | 构建命令 | 运行场景 | 验证优先级 |
|------|----------|----------|------------|
| H5（dev） | `npm run dev` | 浏览器开发/预览 | 高（日常） |
| H5（build） | `npm run build` | 静态产物 → Capacitor webDir | 高 |
| Android | `npm run build` → `npx cap sync android` | 安卓原生壳（Android Studio） | 中（发布前） |
| iOS（预留） | `npm run build` → `npx cap sync ios` | iOS 原生壳（预留） | 低（未启用） |

## 平台特定文件
- 原生壳在 `android/`（Capacitor 生成，不手动大改）。
- 配置集中在 `capacitor.config.ts`：权限最小化（仅网络 + 本地存储），无推送/开屏。
- 主题防闪烁内联脚本在 `index.html` `<head>`。

## 环境变量
- 无后端，无 `.env` 敏感配置。书源配置走 `public/sources/*.json` 运行时加载。
- 主题持久化 key：`cdread-theme`（localStorage，经 Zustand persist）。

## 验证流程
1. **每次提交**：`npx tsc --noEmit` + `npm run build` 必须通过。
2. **UI 变更**：H5 浏览器验证加载/空/错/边界态；Capacitor 特性（状态栏/主题）至少在 Android 跑一次。
3. **阅读核心改动**：必须在真实长文下验证翻页/进度记忆/主题切换无闪烁。

## 多平台注意事项
- 移动端手势：阅读页点击隐藏控件、翻页区判定，避免与系统返回手势冲突。
- iOS 安全区：`env(safe-area-inset-*)` 适配挖孔/全面屏（design-tokens 预留）。
- 禁止依赖任何浏览器-only API 而不做 Capacitor 守卫（如 `window` 直接访问先判空）。
