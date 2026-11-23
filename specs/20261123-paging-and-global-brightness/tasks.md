# spec: 20261123-paging-and-global-brightness — tasks

状态：已交付

## 3. tasks.md（任务拆解）

### Commit 1: 翻页只滑动 + 裁剪（L2）

- [ ] T1 `src/pages/Reader.tsx`：删除 `.reader-page` 的 onClick 翻页与 swipeHandledRef 相关代码；确认 swipe 保留
- [ ] T2 `src/pages/Reader.tsx`：`.reader-page` 行内 style 加 `--page-padding: ${padding}px`
- [ ] T3 `src/styles/reader.css`：`.reader-page` 加 `clip-path: inset(0 var(--page-padding, 0px))`
- [ ] T4 验证：tsc/test/build；确认点击只 toggle 控件、swipe 翻页、不露出相邻页

### Commit 2: 全局亮度 + 首屏防闪（L2）

- [ ] T5 `src/store/useReaderStore.ts`：update 中检测 brightness 变化时镜像写 localStorage['cdread-brightness']
- [ ] T6 `src/App.tsx`：Shell 内读 brightness 并渲染全局遮罩 `<div className="app-brightness-overlay" .../>`
- [ ] T7 `src/styles/global.css`：新增 .app-brightness-overlay 样式（fixed/z-index 30/pointer-events none）
- [ ] T8 `src/pages/Reader.tsx`：删局部 .reader-dim 与 brightness 解构
- [ ] T9 `src/styles/reader.css`：删 .reader-dim 样式
- [ ] T10 `index.html`：加首屏防闪脚本（读 cdread-brightness 设 boot-dim opacity，React 挂载后移除）
- [ ] T11 验证：tsc/test/build；确认设置页拖 slider 全 APP 实时变暗、刷新首屏不闪

### 收尾

- [ ] T12 填 acceptance.md
- [ ] T13 提交文档 commit
