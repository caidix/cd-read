# spec: 20261123-reader-split

状态：已交付
创建日期：2026-11-23

## 1. proposal.md（范围）

### 背景与目标

`sop-check` 唯一剩余警告是 `src/pages/Reader.tsx` 1650 行（阈值 500）。该文件集中了 80 个 hook + 12 个 JSX 大块，是重构高风险区。目标：**渐进保守拆分**，把低耦合逻辑/UI 抽成独立模块，不引入行为变化；行数目标为尽力而为，不为达标而冒险重构核心耦合逻辑。

### 类型

- [x] 修改（重构，无功能变化）
- 落点：`src/lib/readerUtils.ts`（新）、`src/hooks/useTts.ts`（新）、`src/components/reader/*`（新）、`src/pages/Reader.tsx`
- 影响平台：h5 / android（共用 webDir）
- 影响范围：仅阅读页

### 不在范围内

- 核心章节加载逻辑（loadChapter / 位置还原 / 进度保存）的 effect 依赖重构——上轮 spec 已明确这些 disable 不能动
- 全书搜索逻辑与定位 effect 的抽离（跨主组件 DOM ref，风险高）
- 正文段落渲染（renderBlock）的抽离——两次字符串范围替换均误删文件，已回滚；若继续宜逐段 replace_in_file
- 任何功能变化、样式变化、UI 变化

### 交付结论

Reader.tsx 1650→876 行（减 47%），拆出 10 个模块（readerUtils/Highlighted/TtsBar/SelectionToolbar/NoteBubble/SearchOverlay/MoreMenu/ReaderDrawer/ReaderBottomBar + useTts/useSelection/useAutoReadSleep 三个 hook）。tsc/test/build 全绿，64 单测通过。sop-check 剩 1 个超长 WARN（876 > 500），按用户决定不强行达标、不调阈值、保留 WARN 作为持续提醒。
