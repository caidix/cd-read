# spec: 20261123-race-fix-and-js-sandbox — acceptance

状态：已交付

## 4. acceptance.md（验收）

### 验证记录

| 命令 | 结果 | 时间 |
|------|------|------|
| `npx tsc --noEmit` | 0 错误 | 2026-11-23 |
| `npm test` | 3 文件 / 49 用例全过 | 2026-11-23 |
| `npm run build` | 成功（index 347.15 KB / gzip 113.61 KB） | 2026-11-23 |
| `node scripts/sop-check.mjs` | 0 失败 / 1 警告（Reader.tsx 超长，L3 独立任务） | 2026-11-23 |

### 五轴 Review 自检（对照 rules/review.md）

- [x] 正确性：竞态校验覆盖所有退出路径；@js 遮蔽参数非空注入
- [x] 可读性：命名自解释（req/token/seq），保留的 disable 有注释说明
- [x] 架构：未新增文件；修复局限在既有模块
- [x] 安全：@js 全局标识符遮蔽生效，无 `window/fetch/localStorage` 访问
- [x] 性能：无新增请求或重渲染

### 多端 / 多环境验证

| 平台/环境 | 构建结果 | 行为确认 |
|-----------|----------|----------|
| H5（build） | 成功 | 类型/构建/单测通过；竞态逻辑经代码审查，未做浏览器手动交互验证 |
| Android | 未执行（本轮无原生能力改动） | — |

### 风险回顾

- 待验证：@js 参数遮蔽后，含 DOM 操作的书源规则会失效（已在问卷确认接受）
- 已闭环：—
- 既有：Reader.tsx 1635 行超长（L3 独立任务，不在本 spec 范围）

### 验证边界声明

本轮未做 Android 真机验证（无原生能力改动）；@js 兼容性影响为已知接受项。

### 复盘（合入后填）

Review 发现并在 `8236205` 修复两处：
1. findHi 入依赖后触发位置还原 effect，page 模式 `setPageIndex(0)` 重置页码 → 拆成两个独立 effect。
2. `src` 普通对象可经 `constructor.constructor` 逃逸 → 改无原型对象；新增 5 个沙箱测试。

后续轮次（本 spec 范围外，按用户"继续修复其他问题"要求）：
- `4dfa93b` 合并两引擎重复富文本/实体解码逻辑。
- `7c4df47` 样式色值 token 化，恢复硬编码门禁。
