# spec: 20261123-paging-and-global-brightness

状态：已交付
创建日期：2026-11-23

## 1. proposal.md（范围）

### 背景与目标

用户报告两个体验问题：

1. **翻页露出相邻页 + 点击就翻页**：CSS 多列 + transform 方案下，`.reader-page` 的 `overflow:hidden` 裁剪到 padding box，而列区域对齐 content box（扣 padding），左右 padding 条带露出相邻列文字；同时 `.reader-page` 的 onClick 让"单击界面"就翻页，用户希望**只有滑动才翻页，点击只切换控件**。
2. **亮度只在阅读页生效**：`brightness` 存 useReaderStore，遮罩 `.reader-dim` 只在 Reader 组件内渲染；设置页拖 slider 时只有已打开的阅读页变暗，其他页面不变。用户希望**全 APP 统一亮度，设置页调整时实时看到效果**。

用户已确认方案：裁剪对齐 content box（不重写单页渲染）；亮度保留 useReaderStore 但遮罩上提 Shell；需要首屏防闪。

### 类型

- [x] 修改（交互调整 + UI 结构重构）
- 落点：`src/pages/Reader.tsx`、`src/styles/reader.css`、`src/App.tsx`、`src/store/useReaderStore.ts`、`src/pages/ReaderSettings.tsx`、`index.html`
- 影响平台：h5 / android（共用 webDir）
- 影响范围：阅读页翻页、全局亮度

### 不在范围内

- 重写为单页渲染（用户选择裁剪方案）
- brightness 迁入 useSettingStore（用户选择保留 useReaderStore）
- 弹窗/Toast 的层级调整（保持现有 z-index：遮罩 30，弹窗 40+，Toast 1000）

### 交付结论

翻页只响应滑动且不露出相邻页；亮度全 APP 生效、设置页实时预览、首屏不闪烁；tsc/test/build/sop-check 全绿。
