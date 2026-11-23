# spec: 20261123-reader-split — acceptance

状态：已交付

## 4. acceptance.md（验收）

### 验证记录

| 命令 | 结果 | 时间 |
|------|------|------|
| `npx tsc --noEmit` | 0 错误 | 2026-11-23 |
| `npm test` | 6 文件 / 64 用例全过 | 2026-11-23 |
| `npm run build` | 成功（index 350.24 KB / gzip 114.83 KB） | 2026-11-23 |
| `node scripts/sop-check.mjs` | 0 失败 / 1 警告（Reader.tsx 876 > 500） | 2026-11-23 |
| Reader.tsx 行数 | 1650 → 876（减 47%） | 2026-11-23 |

### 五轴 Review 自检

- [x] 正确性：行为无变化，纯函数/UI/hook 搬家后逻辑一致（tsc + 64 单测 + build 通过）
- [x] 可读性：新文件命名清晰、Props 有 interface
- [x] 架构：纯函数在 lib、hook 在 hooks、UI 在 components/reader
- [x] 安全：无新增危险 API
- [x] 性能：无新增不必要渲染

### 多端 / 多环境验证

| 平台/环境 | 构建结果 | 行为确认 |
|-----------|----------|----------|
| H5（build） | 成功 | 类型/单测/构建通过；阅读页交互需人工回归 |
| Android | 未执行（纯重构无原生能力变化） | — |

### 验证边界声明

无 Reader 组件测试，拆分正确性靠类型检查 + 纯函数单测 + 代码审查 + build 保证；阅读页交互（翻章/进度/TTS/搜索/主题）需人工回归。

### 复盘（合入后填）

- **用户决定**：不强行保证文件长度。Reader.tsx 876 行保留 1 个超长 WARN，不调阈值、不掩盖。
- **风险事件**：两次用字符串范围替换抽 renderBlock 均误删文件（PowerShell 匹配到错误 `return (`），已 git checkout 回滚；结论：后续此类拆分改用逐段 replace_in_file，不用大范围字符串截取。
- **拆分模式沉淀**：纯函数先抽并配单测 → 低耦合 UI 子组件 → 大 UI 块 → state/handlers 按域抽 hook（useTts / useSelection / useAutoReadSleep）；镜像 ref 作为参数传入 hook。
