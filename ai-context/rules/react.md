# rules/react.md — React 项目规则（CD-Read）

## 组件
- 全部函数组件 + Hooks；不使用 class 组件。
- 组件职责单一：页面组件负责组装与数据编排，展示型组件只收 props。
- Props 用 `interface XxxProps` 显式声明，必填/可选清晰。

## Hooks 纪律
- `useEffect` 依赖数组完整，副作用必须 cleanup（见 frontend.md）。
- 派生数据用 `useMemo`，事件回调用 `useCallback`，避免无谓重渲染。
- 自定义 Hook 以 `use` 开头，放 `src/store/` 或 `src/lib/` 内聚逻辑。

## 性能
- 阅读页长文用虚拟滚动（react-virtualized）；章节列表大时分页/虚拟。
- 避免阅读页整页重渲染：状态就近（阅读状态用 `useReaderStore`，不挂在书架 store）。
- 图片（封面）懒加载，失败有占位。

## 路由
- react-router-dom@6；底部 Tab 路由：书架/影视/源管理/我的。
- 页面跳转保持轻量转场（见 design-tokens 动效令牌）。

## 状态隔离
- 阅读进度/位置/设置用 `useSettingStore`(persist) + `useReaderStore`；
  书架数据用 `useBookStore`。跨 store 不互相直接 mutate。

## 多端注意
- 移动端优先布局；Capacitor 下注意状态栏/全面屏适配（见 platform.md）。
- 不使用浏览器专属 API 时先判 Capimator 环境（`Capacitor.isNativePlatform()`）。
