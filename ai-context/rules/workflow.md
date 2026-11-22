# rules/workflow.md — 开发流程纪律

## 铁律 1：记忆隔离 + 实践入库
- 每位开发者的 AI 本地记忆（`.codebuddy/memory/`）**互不干扰、不进 git**（`.gitignore` 已忽略）。
- 验证过的好实践 → 写成 `demo/` 示例，**随仓库提交**，供团队复用。

## 铁律 2：平台现实
- 本项目是 **React + Capacitor 跨端 APP**：日常在 H5 开发，发布验证走 Android 原生壳。改动若触及状态栏/主题/手势，必须平台守卫 + 至少一端真机验证。

## 铁律 3：代码风格
- 新代码沿用 **TypeScript strict + Zustand + 设计令牌 CSS 变量 + Tabler 图标**（见 `frontend.md` / `react.md` / `design.md`）。

## 复杂度预检（每次任务第一步）★
参见 `AGENTS.md`「复杂度分级」表。AI 收到任务后**自动判定 L0-L3 级别**并告知用户。
- **L0 极简**：直接执行，不加载本文件后续流程
- **L1 简单**：跳过任务分类/UI 设计/planning 阶段，直接进入实现
- **L2 常规**：走完整流程（澄清 → 分类 → 实现 → Review → 提交 → 复盘）
- **L3 复杂**：走完整流程 + **规划模式**（澄清 → 分类 → **规划四阶段** → 实现 → Review → 提交 → 复盘）

> 用户可随时纠正 AI 的判定级别。

---

## 铁律 4：先澄清再开发（硬门槛）
接到任何开发任务，**动手前必须向用户确认**：
1. **新增还是修改？**
2. **是什么功能？**（一句话说清业务目标）
3. （若新增）**归属哪个业务域？**（书架/搜索/阅读/源管理/设置）

确认后进入**任务分类阶段**（读取 `rules/skill-routing.md`），决定后续激活的 Skill 集。

### 任务分类（硬门槛之后，实现之前）
AI 必须在此阶段判定任务类型并激活对应 Skill：
- **UI 密集任务**（新页面/改版/设计稿还原）→ 激活 UI Skill 调度（见 `skill-routing.md`）
- **逻辑密集任务**（状态管理/Hooks/解析/工具）→ 仅激活框架 Skill
- **Bug 修复 / 书源对接** → 不激活额外 Skill

分类结果必须**告知用户**，获得确认后再进入下一阶段。

### 复杂任务规划（L3 任务强制）★
当任务被判定为 L3 复杂级别时，跳过 UI/UX 设计阶段，直接进入 `rules/planning.md` 四阶段规划。

### UI/UX 设计（UI 任务强制）
UI 密集任务进入实现前必须走 UI 设计阶段：
- 有设计稿 → 激活 `impeccable` skill（如已装）
- 无设计稿 → AI 依据 `design-tokens.md` 给布局/交互建议，用户确认后实现
- 设计结果必须先确认，**不得跳过确认直接实现**

### 落点决策树
| 任务 | 落点 |
|------|------|
| 新页面 | `src/pages/<Name>.tsx` + 注册路由 |
| 复用 UI 组件 | `src/components/<Name>.tsx` |
| 解析/工具逻辑 | `src/lib/` |
| 业务服务 | `src/services/` |
| 全局状态 | `src/store/`（按域拆分） |
| 类型定义 | `src/types/` |
| 书源规则 | `public/sources/*.json`（配置化，不写码） |

## 大型 / 高风险任务 → 走规划模式 或 specs
**L3 复杂任务** → 走 `rules/planning.md` 四阶段，产物写入 `specs/<slug>/`。
**L2 常规较大任务**（满足任一即开 `specs/` 四件套）：
- 跨 5+ 文件
- 涉及阅读核心体验（翻页/进度/主题）
- 改动书源解析引擎
- 涉及持久化结构变更（localForage/Zustand persist schema）

## 任务闭环：从实现到交付
### 阶段 A：实现
1. 按 `frontend.md` + `react.md` 写代码，视觉走 `design.md` 令牌
2. 每完成一个 task，自测通过后再勾选（见 `testing.md`）

### 阶段 B：Review（提交前必检）
1. 对照 `rules/review.md` 五轴清单逐项自查
2. UI 变更 → 跑 UI 状态完整度检查
3. 走 specs 的任务 → 补填 `acceptance.md` 验证记录

### 阶段 C：提交
- **Commit 格式**：`type(scope): description`（Conventional Commits）
  - type：`feat`/`fix`/`refactor`/`style`/`chore`
  - scope：模块（bookshelf/reader/search/source/setting）
  - description：中文，动词开头
- PR 描述含：做了什么、验证方式、受影响平台/模块。

### 阶段 D：交付后复盘
任务合入后 AI 主动问："合入了——过程中有坑吗？要不要记到 `rules/` 或做 skill？"
坑 → 追加到对应 `rules/xxx.md`「已知陷阱」；好写法 → 写 `demo/` 示例。

**累积一致性 ★**：坑要沉淀为可执行检查（加进 `scripts/sop-check.mjs` 或 review.md checkbox）。
