# spec: 20261123-three-ui-bugs — tasks

状态：已交付

## 3. tasks.md（任务拆解）

### Commit 1: Bug 1 主题统一（L3 小重构）

- [ ] T1 `src/types/reader.ts`：从 `ReaderSettings` 删除 `theme` 字段；`ReaderTheme` 类型保留但标注废弃（避免其他文件 import 报错）
- [ ] T2 `src/store/useReaderStore.ts`：DEFAULT_SETTINGS 删除 theme
- [ ] T3 `src/pages/ReaderSettings.tsx`：主题选择器 import useSettingStore，改 `theme = useSettingStore(s=>s.theme)` + `setTheme(key)`；保留 4 个色块 UI 不变
- [ ] T4 `src/pages/Reader.tsx`：删除死代码 READER_THEMES（51-57）；根节点 `data-reader-theme={globalTheme}`（从 useSettingStore 取）
- [ ] T5 验证：`npx tsc --noEmit` + `npm test` + `npm run build`，确认书架改主题后阅读页跟随

### Commit 2: Bug 2 翻页改造（L3 核心交互）

- [ ] T6 `src/styles/reader.css`：`.reader-tap-zone { width: 50% }`；`.reader-page-inner { column-width: var(--reader-column-width, 100vw) }`
- [ ] T7 `src/pages/Reader.tsx`：加 `columnWidth` ref/state（= pageInnerRef.clientWidth）；页数计算与位移基准统一用 columnWidth（`translateX(-${pageIndex * columnWidth}px)`）
- [ ] T8 全屏点击区：现有两个 tap-zone 各 50% 宽即可覆盖；确认点击不被 useSelection 排除列表拦截（已在列表）
- [ ] T9 滑动翻页：在 `.reader-page` 加 onTouchStart/onTouchEnd，水平位移 > 50px 触发 goPage(±1)
- [ ] T10 验证：tsc/test/build；h5 浏览器手动确认点击/滑动翻页（需用户或后续真机）

### Commit 3: Bug 3 状态栏沉浸式（L3 原生）

- [ ] T11 `capacitor.config.ts`：StatusBar 加 `overlaysWebView: true`
- [ ] T12 `src/pages/Reader.tsx`：import StatusBar/Capacitor；mount hide / uiVisible 变化 show/hide / unmount show；全部 try/catch + `Capacitor.isNativePlatform()` 守卫
- [ ] T13 验证：tsc/test/build；Android 真机验证（本轮无设备，声明未验证）

### 收尾

- [ ] T14 填 acceptance.md；更新 AGENTS.md/design-tokens.md/rules 里的"两套主题"描述为"已统一"
- [ ] T15 提交文档 commit
