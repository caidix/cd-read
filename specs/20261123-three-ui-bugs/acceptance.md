# spec: 20261123-three-ui-bugs — acceptance

状态：已交付

## 4. acceptance.md（验收）

### 验证记录

| 命令 | 结果 | 时间 |
|------|------|------|
| `npx tsc --noEmit` | 0 错误 | 2026-11-23 |
| `npm test` | 7 文件 / 68 用例全过 | 2026-11-23 |
| `npm run build` | 成功（index 351.56 KB / gzip 115.47 KB） | 2026-11-23 |
| `node scripts/sop-check.mjs` | 0 失败 / 1 警告（Reader.tsx 905 行超长，用户已决定保留） | 2026-11-23 |

### 五轴 Review 自检

- [x] 正确性：三 BUG 修复符合用户确认方案
- [x] 可读性：主题统一后无双 store 残留；翻页/状态栏逻辑有注释
- [x] 架构：主题单一真源 useSettingStore；swipe 逻辑内联 Reader
- [x] 安全：StatusBar 调用有 .catch + 平台守卫
- [x] 性能：无新增不必要渲染

### 多端 / 多环境验证

| 平台/环境 | 构建结果 | 行为确认 |
|-----------|----------|----------|
| H5（build） | 成功 | 类型/单测/构建通过；主题统一/翻页交互需人工回归 |
| Android | 未执行（无真机） | 状态栏沉浸式需真机验证 |

### 验证边界声明

本轮无 Android 真机，状态栏行为仅代码审查 + h5 降级验证；翻页交互需人工回归（点击/滑动/跨章/控件显隐）。

### 复盘（合入后填）

- 旧 reader-store 持久化的 theme 字段被自然忽略（Zustand persist 按当前 state 合并），无需数据迁移。
- StatusBar 异步 API 用 `.catch()` 而非 try/catch（Promise rejection 抓不到）。
- 翻页点击区从 56px 边条改 50% 半区后，需人工确认不与文字选择冲突（tap-zone 在 useSelection 排除列表中）。
- Android 真机未验证，状态栏 hide/show 需真机回归。
- **Review 后回归修复**（同日）：全屏 tap-zone 覆盖层导致 page 模式文字选择/批注失效 + uiVisible 无法 toggle（P1）→ 删除覆盖层，改内容容器 onClick 按 clientX 判断左右半区，有选区时不翻页；swipe 加 click 抑制标记防双翻。状态栏 ref 时序（hide 异步期间 uiVisible 变化丢失）→ then 里用 uiVisibleRef 补同步。resize 未 clamp pageIndex → 已补。Capacitor core/status-bar 从 devDeps 移入 dependencies 并同步 lock。
