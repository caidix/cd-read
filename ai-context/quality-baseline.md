# quality-baseline.md — 质量基线快照

> 记录项目当前的**可量化质量水位**，作为后续改动的对照基准（移植自 harness-engineering 的 "measure before / after"）。
> 更新时机：SOP 初始化时采一次基线；每个迭代里程碑、或性能/体积专项后重采。
> 基线不是目标值——它只是「当前水位」，用来回答"这次改动让东西变好了还是变差了"。

## 采集命令速查

| 指标 | 命令 | 采集点 |
|------|------|--------|
| 类型检查 | `npx tsc --noEmit` | 每次提交 |
| 构建产物体积 | `npm run build`（含 tsc）+ 产物 gzip 统计 | 里程碑 |
| 单测覆盖率 | 未配置（`npm test` 跑 49 个用例，无 `--coverage` 插件） | 里程碑 |
| Lint | 未配置（项目无 ESLint） | — |

## 当前基线（最近一次采集）

| 指标 | 数值 | 采集日期 | 备注 |
|------|------|----------|------|
| 主 bundle 体积 (gzip) | 113.43 KB（index chunk 346.96 KB raw）；首屏 JS gzip 合计约 175 KB（index 113.43 + react 53.50 + icons 4.01 + web 2.01） | 2026-11-23 | `npm run build` 输出，CSS gzip 10.43 KB |
| 单测覆盖率 (%) | 不适用（未装 coverage 插件；49 个用例通过） | 2026-11-23 | `npm test`：3 文件 / 49 用例通过 |
| tsc 错误数 | 0 | 2026-11-23 | `npx tsc --noEmit` 通过 |
| Lint 警告数 | 不适用（项目未接入 ESLint） | 2026-11-23 | 代码熵检查由 `scripts/sop-check.mjs` 承担 |

## 回归红线

红线有两层，**机器层优先**：

**① 机器红线（推荐）**：阈值写在 `sop.config.json` 的 `regressionGuards`，发版/里程碑时用一条命令采集并比对，违规即退出码 1（CI 可阻断）：

```bash
node scripts/sop-check.mjs --metric bundleSizeKb=347 --metric coveragePct=0 --note "v1.0 发版"
```

- `bundleSizeKb`：基线 347（raw KB），`maxDeltaPct: 10` → 上界 ≈ 382 KB
- `coveragePct`：未设下限（null），只记录趋势；装 coverage 插件后建议设 `min`
- `tscErrors`：`max: 0`——出现任何类型错误即失败
- `lintWarnings`：未设（null）
- 未设阈值（null）的指标只记录趋势，不比对。快照与历史存 `ai-context/quality-metrics.json`（最近 20 条，随仓库提交，团队共享趋势）。

**② 文档红线（人工对照）**：
- 首屏 JS gzip 合计 ≤ 180 KB（当前约 175 KB，余量 5 KB）——**建议值，非机器红线**
- 阅读页长文滚动：10,000 段以上不卡顿（人工验证，见 `rules/testing.md`）

## 变更记录

| 日期 | 变化 | 原因 |
|------|------|------|
| 2026-11-23 | 初始基线 | SOP 初始化（v4.5） |
