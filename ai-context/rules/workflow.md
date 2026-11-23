# rules/workflow.md — 开发流程纪律

> **职责**：流程纪律（澄清门槛、任务分类、实现→Review→提交→复盘）与各级流程差异。按 `##` 标题定位，命中章节才读（见 `AGENTS.md` §二）。

## 铁律 1：记忆隔离 + 实践入库

- 每位开发者的 AI 本地记忆（WorkBuddy `.workbuddy/memory/`；CodeBuddy `.codebuddy/memery/`）互不干扰、不进 git。
- 验证过的好实践 → 写进 `ai-context/rules/` 对应文件的「已知陷阱」节，随仓库提交（项目启用 `demo/` 时也可放示例）。

## 铁律 2：平台现实

本项目是 **React + Capacitor 跨端 APP**：日常在 H5 开发，发布验证走 Android 原生壳（iOS 预留）。改动若触及状态栏/主题/手势，必须平台守卫 + 至少一端真机验证。

## 铁律 3：代码风格

新代码沿用 **named export 函数组件 + TypeScript strict + Zustand + 设计令牌 CSS 变量 + Tabler 图标**（见 `frontend.md` / `react.md`）。

## 复杂度预检（每次任务第一步）★

判级三步法与加载表见 `AGENTS.md` §一（本文件不重复）。本节只管判级之后流程怎么走：

| 级别 | 流程 | 产出 |
|------|------|------|
| **L0 极简** | 直接执行，不走本文件后续流程 | 改动 + 一句说明 |
| **L1 简单** | 澄清 → 实现 → 自测 → 提交（跳过分类 / UI 设计 / 规划 / 复盘） | 改动 + 验证证据 |
| **L2 常规** | 澄清 → 分类 → 实现 → Review → 提交 → 复盘 | 普通任务不建 spec；较大任务走 `specs/` |
| **L3 复杂** | 澄清 → 分类 → 规划四阶段 → 实现 → Review → 提交 → 复盘 | `specs/<slug>/` 四件套 |

- AI 自行判级并告知用户；用户可随时纠正（「很简单」→ 降级，「仔细规划」→ 升 L3）。
- 不确定时选更高级别——漏约束的代价高于多读几段规则。

> 为什么分级：全部 rules 常驻会占大量上下文，且规则越长关键约束越容易被稀释。

---

## 铁律 4：先澄清再开发（硬门槛）

接到任何开发任务，动手前必须向用户确认：
1. **新增还是修改？**
2. **是什么功能？**（一句话说清业务目标）
3. （若新增）**归属哪个业务域？**（书架 / 搜索 / 阅读 / 源管理 / 设置）

确认后：**L2 / L3** 进入任务分类阶段（读 `rules/skill-routing.md`）；**L0 / L1** 不分类直接实现。

### 任务分类（硬门槛之后，实现之前）

- **UI 密集任务**（新页面 / 改版 / 设计稿还原）→ 激活 UI Skill 调度（见 `skill-routing.md`）
- **逻辑密集任务**（状态管理 / Hooks / 书源解析 / 工具）→ 仅激活框架 Skill
- **Bug 修复 / 书源对接** → 不激活额外 Skill

分类结果必须告知用户，获得确认后再进入下一阶段。

### 复杂任务规划（L3 任务强制）★

L3 任务跳过 UI/UX 设计阶段，直接进入 `rules/planning.md` 四阶段规划：

```
理解需求（Socratic 提问）→ 方案设计（2-3 方案对比）→ 任务拆解（bite-sized）
  → 自审（placeholder 扫描 + 一致性检查）→ 用户终审 → 写入 specs/<slug>/ → 开始实现
```

**硬门槛**：方案被用户确认前，不得写任何实现代码。

### UI/UX 设计（UI 任务强制）

- 有设计稿 → 激活 `impeccable` skill（如已安装）
- 无设计稿 → AI 依据 `design-tokens.md` 给布局/交互建议，用户确认后实现
- 设计结果必须先确认，**不得跳过确认直接实现**

### 落点决策树

| 任务 | 落点 |
|------|------|
| 新页面 | `src/pages/<Name>.tsx` + **同步注册 `src/App.tsx` 路由** |
| 复用 UI 组件 | `src/components/<Name>.tsx`（named export） |
| 解析/工具逻辑 | `src/lib/` |
| 业务服务 | `src/services/` |
| 全局状态 | `src/store/`（按域拆分） |
| 类型定义 | `src/types/` |
| 书源规则 | `public/sources/*.json` 或 `src/config/sources/`（配置化，不写码） |
| 样式 / token | `src/styles/`（token 真源 `theme.css`） |

## 大型 / 高风险任务 → 走规划模式 或 specs

**L3 复杂任务** → `rules/planning.md` 四阶段，产物写入 `specs/<slug>/`。

**L2 常规但较大的任务**（满足任一即开 `specs/` 四件套）：
- 跨 5+ 文件
- 涉及阅读核心体验（翻页 / 进度 / 主题）
- 改动书源解析引擎（legadoRule / parser）
- 持久化结构变更（localForage / Zustand persist schema）
- 构建配置 / 依赖大版本升级 / 全局状态或路由机制改动

## 任务闭环：从实现到交付

### 阶段 A：实现
1. 按 `frontend.md` + `react.md` 写代码，视觉走 `design.md` 令牌
2. 每完成一个 task，自测通过后再勾选（见 `testing.md`）
3. 实现完成后跑 `node scripts/sop-check.mjs` 做 SOP 健康检查

### 阶段 B：Review（提交前必检）
1. 对照 `rules/review.md` 五轴清单逐项自查
2. UI 变更 → 跑 UI 状态完整度检查 + 设计令牌合规
3. 走 specs 的任务 → 补填 `acceptance.md` 验证记录

### 阶段 C：提交
- Commit 格式：`type(scope): description`（Conventional Commits）
  - type：`feat` / `fix` / `refactor` / `style` / `chore`
  - scope：模块（bookshelf / reader / search / source / setting）
  - description：中文，动词开头
- PR 描述含：做了什么、验证方式、受影响平台/模块。
- 人工 review 不替代 AI 自查：AI 负责把 PR 预备好（自查过、证据齐、diff 干净）。

### 阶段 D：交付后复盘

任务合入主干后 AI 主动问一次：「合入了——过程中有没有值得记录的坑？要不要记到 `rules/` 或做成 skill？」

有坑 → 追加到对应 `rules/xxx.md`「已知陷阱」节；好写法 → 写 `demo/` 示例或对应 rules 的「推荐写法」。

**累积一致性 ★**：坑不能只写成散文，要沉淀为可执行检查——能用命令检测的加进 `scripts/sop-check.mjs` 或 `review.md` 的 checkbox。

---

## 发布 / 回滚（可触发分支，默认不启用）★

- **默认边界**：本 SOP 闭环到「合入主干 + 验证证据」为止。部署、发布、回滚由项目已有流水线承接，SOP 不接管。
- **按需触发**：用户意图是执行发布 / 上线 / 回滚流程时：
  - 项目未生成 `ai-context/release.md`（当前状态）→ 提示一次「要建立发布预案吗？」用户不需要则尊重，不再询问（已在 AGENTS.md 裁剪区声明）。

---

## 任务闭环速查

| 阶段 | 适用级别 | 动作 | 产出 |
|------|---------|------|------|
| 复杂度预检 ★ | L0-L3 | 判定级别并告知用户 | 级别标签 |
| 澄清 | L1-L3 | 确认新增/修改 + 功能 + 落点 | 任务描述 |
| 任务分类 | L2-L3 | 读 `skill-routing.md` → 激活 Skill | Skill 激活计划 |
| 规划 ★ | L3 | 四阶段：理解→设计→拆解→自审 | `specs/<slug>/` 四件套 |
| UI 设计 | L2（UI 任务） | impeccable / ui-ux-pro-max（如安装） | 布局方案 |
| A 实现 | L1-L3 | frontend.md + react.md + 框架 Skill | 可运行功能 |
| B Review | L1-L3 | 五轴检查 + UI 审查 + 验证记录 | review 全打勾 |
| C 提交 | L1-L3 | conventional commit + PR 证据 | 干净 git history |
| D 复盘 | L2-L3 | 问一句「有坑吗」 | 更新 rules 已知陷阱 |
