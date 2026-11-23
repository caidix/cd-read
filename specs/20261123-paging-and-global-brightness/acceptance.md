# spec: 20261123-paging-and-global-brightness — acceptance

状态：已交付

## 4. acceptance.md（验收）

### 验证记录

| 命令 | 结果 | 时间 |
|------|------|------|
| `npx tsc --noEmit` | 0 错误 | 2026-11-23 |
| `npm test` | 7 文件 / 68 用例全过 | 2026-11-23 |
| `npm run build` | 成功（index 351.76 KB / gzip 115.56 KB） | 2026-11-23 |
| `node scripts/sop-check.mjs` | 0 失败 / 1 警告（Reader.tsx 900 行超长，用户已决定保留） | 2026-11-23 |

### 五轴 Review 自检

- [x] 正确性：翻页只滑动不点击；亮度全 APP 生效且设置页实时
- [x] 可读性：裁剪/遮罩逻辑有注释
- [x] 架构：brightness 仍单一真源 useReaderStore；遮罩在 Shell 顶层
- [x] 安全：localStorage 写入有 try/catch
- [x] 性能：无新增不必要渲染

### 多端 / 多环境验证

| 平台/环境 | 构建结果 | 行为确认 |
|-----------|----------|----------|
| H5（build） | 成功 | 类型/单测/构建通过；翻页手感/亮度实时性/首屏防闪需人工回归 |
| Android | 未执行（无真机） | 亮度遮罩覆盖 webview 全屏需真机确认 |

### 验证边界声明

无组件测试，翻页手感与亮度实时性需人工回归；首屏防闪需刷新页面目视确认。

### 复盘（合入后填）

- `clip-path: inset(0 padding)` 只裁剪视觉/hit-test，不改变 DOM 测量——`pageInnerRef.clientWidth` 仍为 content 宽度，分页公式不受影响。
- 点击翻页删除后，`useSelection` 的短点击 toggle 成为唯一控件显隐入口，符合"点击只切控件"。
- 亮度首屏防闪采用 boot-dim（z-index 9999）+ React 挂载后移除的方案，与 theme 的 FOUC 脚本同模式；注意 localStorage 镜像值需在 update/reset 两处都写。
- 全局遮罩 z-index 30：压暗阅读控件（20）但弹窗（40+）/Toast（1000）保持明亮，与原 reader-dim 一致。
