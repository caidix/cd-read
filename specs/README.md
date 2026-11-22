# specs 归档

## 何时建 spec
满足任一即建 `specs/<slug>/`：
- L3 复杂任务（新模块/架构变更/重构/跨 5+ 文件）
- 涉及阅读核心体验（翻页/进度/主题）重写
- 改动书源解析引擎
- 持久化结构变更（localForage / Zustand persist schema）

## 命名规则
`specs/<YYYYMMDD>-<slug>/`

## 四件套（从 TEMPLATE.md 复制）
1. `proposal.md` — 范围与不在范围
2. `design.md` — 技术方案
3. `tasks.md` — 拆分可验证任务
4. `acceptance.md` — 验证记录与证据

## 存档
`tasks.md` 全勾选且 `acceptance.md` 完整后可归档。不删除，供追溯。
