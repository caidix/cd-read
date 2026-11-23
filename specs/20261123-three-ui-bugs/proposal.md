# spec: 20261123-three-ui-bugs

状态：已交付
创建日期：2026-11-23

## 1. proposal.md（范围）

### 背景与目标

用户报告初始版本三个 BUG：

1. **主题双配置**：书架设置（useSettingStore.theme，写 data-theme）与阅读设置（useReaderStore.theme，写 data-reader-theme）各配各的，改一处另一处不变。
2. **翻页模式无法正常翻页**：`goPage` 逻辑正确，但点击区仅左右各 56px、中间不响应；页数用 `scrollWidth / innerWidth` 计算易得 1 页导致 clamp 到 0；位移用 `100vw` 与实际列宽（扣 padding）不符。
3. **状态栏不跟随阅读页**：装了 @capacitor/status-bar 但源码零调用，进入/退出阅读页、点击显示控件时状态栏无变化。

目标：修复三个 BUG，用户已确认方案：主题以书架为准统一；翻页全屏点击+左右滑动；状态栏仅阅读页沉浸式。

### 类型

- [x] 修改（BUG 修复 + 小范围重构）
- 落点：`src/store/`、`src/types/`、`src/pages/`、`src/styles/`、`src/hooks/`、`capacitor.config.ts`
- 影响平台：h5 / android（状态栏仅原生生效，web 降级）
- 影响范围：书架设置、阅读设置、阅读页、全局主题

### 不在范围内

- CSS 两套主题块深度合并（保留 `[data-theme]` 与 `[data-reader-theme]`，统一数据源即可）
- 其他 store 的持久化迁移（旧 reader-store 里残留的 theme 字段忽略即可）
- 全 APP 沉浸式状态栏（用户选仅阅读页）

### 交付结论

三个 BUG 修复；tsc/test/build/sop-check 全绿；三端验证（h5 必过，Android 状态栏真机未验证需声明）。
