# spec: 20261123-paging-and-global-brightness — design

状态：已交付

## 2. design.md（方案）

### 关键文件

| 文件 | 改动类型 | 说明 |
|------|----------|------|
| `src/pages/Reader.tsx` | 修改 | 删 page 模式的 onClick 翻页 + swipeHandledRef；包一层裁剪 wrapper；删局部 .reader-dim |
| `src/styles/reader.css` | 修改 | 新增 .reader-page-clip（overflow:hidden，左右对齐 padding 边界）；删 .reader-dim |
| `src/App.tsx` | 修改 | Shell 内加全局亮度遮罩（fixed inset:0, z-index:30, pointer-events:none） |
| `src/store/useReaderStore.ts` | 修改 | update 中检测 brightness 变化时镜像写 localStorage['cdread-brightness'] |
| `src/styles/global.css` | 修改 | 新增 .app-brightness-overlay 样式 |
| `index.html` | 修改 | 首屏脚本读 cdread-brightness，设置静态遮罩 opacity |

### 数据流 / 接口

**翻页修复**：
- 删除 `.reader-page` 的 `onClick`（按 clientX 翻页）与 `swipeHandledRef` 相关代码；保留 `onTouchStart/onTouchEnd` 的 swipe 翻页（>50px 且横向为主）。
- 点击行为回归 `useSelection.onReaderPointerUp`：短点击（≤8px/300ms）toggle `uiVisible`，即"点击只显隐控件"。
- 裁剪层：在 `.reader-page` 内、`pageInnerRef` 外新增 `<div className="reader-page-clip">`，CSS `overflow:hidden; height:100%; margin:0 -padding; padding:0 padding`——让裁剪边界落在 padding 外沿（content box 区域），相邻列被裁掉。实际实现需确保 `pageInnerRef.clientWidth` 测量值不变（wrapper 不改变 inner 宽度）。
  - 更简方案：给 `.reader-page` 加 `clip-path: inset(0 var(--reader-padding) 0 var(--reader-padding))`，直接裁剪到 content box，不改 DOM 结构、不影响测量。选此为首选。
- CSS：`reader.css` 的 `.reader-page` 加 `clip-path: inset(0 var(--page-padding, 0px))`，Reader 行内 style 设置 `--page-padding: ${padding}px`。

**亮度上提**：
- `useReaderStore.update`：若 patch 含 brightness，镜像写 `localStorage['cdread-brightness']`（string 值），参考 setTheme 的 try/catch 模式。
- `App.tsx` Shell：从 useReaderStore 读 brightness，渲染 `<div className="app-brightness-overlay" style={{ opacity: 1 - brightness }} />`（brightness < 1 时）。
- `global.css`：`.app-brightness-overlay { position:fixed; inset:0; background:var(--dim-overlay); z-index:30; pointer-events:none; }`。
- `Reader.tsx`：删除局部 `{brightness < 1 && <div className="reader-dim".../>}` 与 brightness 解构（若无其他用途）。
- `index.html`：首屏脚本读 `localStorage['cdread-brightness']`，给一个 `<div id="boot-brightness">` 设初始 opacity；React 挂载后全局 overlay 接管，boot div 可隐藏（或同名复用）。
  - 简化：直接在 body 内放 `<div id="boot-dim" style="position:fixed;inset:0;background:#000;pointer-events:none;z-index:9999">`，脚本按亮度设 opacity，React 挂载后 App 的 effect 将其移除。

### 多端 / 多环境处理

- 翻页：touch swipe 在 h5/Android WebView 均可用；点击只 toggle 控件。
- 亮度：遮罩 fixed 覆盖整个视口，h5/Android 共用；原生状态栏 zone 不受遮罩影响（z-index 在 webview 内）。
- 首屏防闪：localStorage 同步读取，无平台差异。

### 风险与缓解

- **clip-path 影响点击区**：clip-path 裁剪后，padding 区域的点击是否还响应？clip-path 会同时裁剪命中测试——padding 区点击不再翻页（本来就没 onClick 了），控件 toggle 在根节点不受影响。
- **亮度遮罩 z-index 30 与阅读页控件 z-index 20**：遮罩会压暗阅读控件（原 reader-dim z-index 30 也如此），保持一致；弹窗 40+ / Toast 1000 不被压暗。
- **localStorage 镜像与 store 异步恢复**：first paint 用 localStorage 值，React 挂载后 store 从 localForage 恢复可能值不同（若两个存储不一致）——以 store 为准覆盖遮罩，差异仅首帧。
