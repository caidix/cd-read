# spec: 20261123-three-ui-bugs — design

状态：已交付

## 2. design.md（方案）

### 关键文件

| 文件 | 改动类型 | 说明 |
|------|----------|------|
| `src/types/reader.ts` | 修改 | 从 `ReaderSettings` 删除 `theme` 字段；`ReaderTheme` 保留为 `AppTheme` 别名或删除 |
| `src/store/useReaderStore.ts` | 修改 | `DEFAULT_SETTINGS` 删 theme；旧 persist 数据里的 theme 自然忽略 |
| `src/pages/ReaderSettings.tsx` | 修改 | 主题选择器改读写 `useSettingStore.theme/setTheme`；删 ReaderTheme import 改用 AppTheme |
| `src/pages/Reader.tsx` | 修改 | 删死代码 READER_THEMES；`data-reader-theme={theme}` 改为 `useSettingStore.theme`；翻页点击/滑动改造；状态栏 effect |
| `src/styles/reader.css` | 修改 | tap-zone 改全屏左右半区；column-width 用 CSS 变量与实际宽度一致 |
| `src/hooks/` | 新增（可选） | swipe 手势逻辑可内联 Reader 或抽 useSwipe |
| `capacitor.config.ts` | 修改 | StatusBar 加 `overlaysWebView: true` |
| `src/App.tsx` | 检查 | 非阅读页确保 StatusBar.show()（Reader unmount 时已 show 则无需） |

### 数据流 / 接口

**Bug 1 主题统一**：
- 唯一真源：`useSettingStore.theme`（已有 `setTheme` 同步 localStorage `cdread-theme` 供 FOUC）。
- `ReaderSettings.tsx`：主题块 `const theme = useSettingStore(s => s.theme)` / `onClick={() => setTheme(key)}`。
- `Reader.tsx`：删死代码 `READER_THEMES`（51-57），根节点 `data-reader-theme={globalTheme}`（来自 useSettingStore）；`[data-reader-theme]` CSS 块仍生效，取值随全局主题。
- `useReaderStore` 与 `ReaderSettings` 类型删 theme 字段——旧 persist 数据含 theme 不影响（Zustand persist 按当前 state 合并，多余字段忽略）。

**Bug 2 翻页**：
- 点击区：`.reader-tap-layer` 内两个 `.reader-tap-zone` 各占 50% 宽（`width: 50%`），中间不再有"无响应区"；点左半 `goPage(-1)`、右半 `goPage(1)`。
- 滑动手势：在 `.reader-page` 上加 `onTouchStart/onTouchEnd`（或 Pointer events），水平位移 > 50px 且小于阈值时间时翻页；竖向滚动意图不拦截。抽 `useSwipe` hook 或内联。
- 页数计算：用 `pageInnerRef.current.clientWidth` 作为列宽（与 CSS `column-width` 一致），`total = Math.max(1, Math.round(scrollWidth / columnWidth))`。
- 位移基准：`transform: translateX(-${pageIndex * 100}%)` 改为基于 `columnWidth` 的 px（`translateX(-${pageIndex * columnWidth}px)`），columnWidth 存在 state/ref 中。
- 跨章边界：上一章落到末页（需先知道上一章页数，复杂）——本次**简化为落到首页**，已在原代码如此，不作为本次修复目标。

**Bug 3 状态栏**：
- `capacitor.config.ts`: `StatusBar: { overlaysWebView: true, style: 'default', backgroundColor: '#FFFFFF' }`。
- `Reader.tsx`:
  - `import { StatusBar } from '@capacitor/status-bar'` + `import { Capacitor } from '@capacitor/core'`。
  - mount effect：`if (Capacitor.isNativePlatform()) StatusBar.hide()`（进入阅读页隐藏）。
  - `useEffect([uiVisible])`：`uiVisible ? StatusBar.show() : StatusBar.hide()`（点击显示控件时一起显示）。
  - unmount effect：`StatusBar.show()`（离开恢复）。
  - 所有调用 try/catch 包裹（web 环境降级）。
- h5 无原生状态栏，以上调用在 web 下不执行。

### 多端 / 多环境处理

- 主题：h5/Android 共用同一 CSS 变量与 store，无差异。
- 翻页：h5 用 mouse/touch，Android WebView 用 touch——两套事件都覆盖。
- 状态栏：仅 Capacitor 原生平台生效，h5 try/catch 降级无操作。

### 风险与缓解

- **主题统一影响老用户**：旧 reader-store 持久化的 theme 被忽略，阅读页主题回到书架主题——符合用户预期（统一）。
- **全屏点击区与文字选择冲突**：`.reader-tap-zone` 覆盖在上层会拦截 selection。缓解：tap-zone 放在底层（`z-index` 低于正文），或只在 `mode==='page'` 且非选择态时启用；点击仍可翻页（onMouseUp 选择结束后判断）。
- **滑动与 uiVisible toggle 冲突**：`useSelection.onReaderPointerUp` 会把水平滑动当短点击（<8px 才 toggle，>50px 不 toggle）——现有阈值已能区分，swipe 阈值设 50px。
- **StatusBar.hide 在 Android 需 overlaysWebView**：已配置；iOS 预留未启用。
