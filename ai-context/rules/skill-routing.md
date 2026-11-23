# rules/skill-routing.md — 技能调度规则（AI PM 决策层）

> **职责**：任务分类 → Skill 激活与降级策略。仅 L2/L3 且需激活 Skill 时读（见 `AGENTS.md` §二）。
> 本文件在「澄清」之后、动手实现之前读取，告诉 AI 当前任务属于什么类型、应激活哪些 Skill。

## 调度流程

```
澄清完成 → 复杂度判定（L0-L3）
  ├─ L0 / L1 → 跳过本文件，直接实现
  ├─ L2 → 读本文件 → 任务分类
  └─ L3 → 读本文件 → 任务分类 → 进入规划模式（planning.md）
  → 匹配 Skill 集 → 激活（未安装则降级）→ 进入实现
```

---

## 一、任务分类矩阵

| 任务类型 | 特征信号 | 激活的 Skills | 起始阶段 |
|---------|---------|--------------|---------|
| **复杂需求规划** ★ | "复杂"/"需要规划"/L3 + 新功能/架构变更 | **planning.md 四阶段**（不激活 UI Skill） | 规划阶段 |
| **新页面开发** | "新增页面"/"新模块" | interface-design → impeccable（如有） | 设计阶段 |
| **UI 大改版** | "重构 UI"/"改版"/"redesign" | interface-design → impeccable → taste-skill / web-design-guidelines | 设计 → Review |
| **设计稿还原** | Figma/截图/"按设计稿"/"像素级" | impeccable（强制，如有） | 实现 → Review |
| **标准 UX 组件** | "表格"/"搜索"/"筛选"/"表单"/"分页" | ui-ux-pro-max（如有） | 设计/实现 |
| **组件库开发** | "封装组件"/"通用组件" | ui-ux-pro-max + composition-patterns（如有） | 实现 |
| **动画/动效** | "动画"/"过渡"/"transition" | ui-ux-pro-max（如有） | 实现 |
| **纯逻辑/状态** | "状态管理"/"hooks"/"书源解析"/"utils" | 不激活 UI Skill，仅框架 rules | 实现 |
| **性能优化** | "优化性能"/"卡顿"/"lighthouse" | react-best-practices（如有）+ `react.md` | 实现/Review |
| **Bug 修复** | "bug"/"修复"/"异常" | 不激活额外 Skill | 实现 |
| **书源对接** | "书源"/"规则"/"legado" | 不激活额外 Skill（配置化，改 JSON） | 实现 |
| **API 对接** | "接口"/"联调" | 通用 fetch 模式检查 | 实现 |
| **工程化/配置** | "vite"/"eslint"/"构建" | 不激活额外 Skill | 实现 |
| **UI 审查** | "检查 UI"/"审查界面" | web-design-guidelines / taste-skill（如有） | Review |

---

## 二、Skill 激活规则

### 2.1 Skill 来源分级

| 级别 | Skill | 安装方式 | 本项目状态 |
|------|-------|---------|-----------|
| **项目 Rules** | `rules/react.md` / `rules/frontend.md` | SOP 初始化生成 | **已生效，最高优先级** |
| **Vercel 官方** | react-best-practices / web-design-guidelines / composition-patterns | `npx skills add vercel-labs/agent-skills` | **未安装** → 降级 |
| **用户级 UI** | interface-design / ui-ux-pro-max / impeccable / taste-skill | 用户自行安装到 `~/.workbuddy/skills/` | **impeccable 已装**（workbuddy 下）；taste-skill 近似命名（`taste-skill__skillhub`）；interface-design / ui-ux-pro-max 未装 → 降级 |
| **调度器** | ui-skill-router | 随 SOP 安装到用户级 | **已装**（`~/.workbuddy/skills/` 与 `~/.codebuddy/skills/` 均有） |

> **冲突处理**：项目 Rules > Vercel 官方 Skill > 用户级 UI Skill。

### 2.2 UI Skill 接力链

```
[设计] interface-design（未装→通用布局建议）→ [实现] impeccable（已装）→ [Review] taste-skill（近似名→可用则激活）
                    ui-ux-pro-max（未装→组件库文档标准用法）
                                                          web-design-guidelines（未装→review.md UI 清单）
```

### 2.3 组合约束

| 可以同时激活 | 禁止同时激活 |
|------------|------------|
| interface-design + ui-ux-pro-max | interface-design + impeccable（设计未确认不进实现） |
| impeccable + react-best-practices | taste-skill 在实现阶段（仅 Review） |
| — | web-design-guidelines 在实现阶段（仅 Review） |

---

## 三、降级策略（Skill 未安装时）★

| 缺失 Skill | 降级行为 |
|-----------|---------|
| react-best-practices | AI 使用 `rules/react.md` + 通用性能原则，不阻塞开发 |
| web-design-guidelines | 依赖 review.md「UI 状态完整度」清单做检查 |
| composition-patterns | AI 使用通用组件设计原则，无模式检查 |
| interface-design | AI 用通用设计原则 + `design-tokens.md` 给布局建议，人工确认 |
| ui-ux-pro-max | AI 从已有组件（BookCard/BottomTab 等）提取标准用法 |
| impeccable（若将来缺失） | AI 对照设计稿（如有）手动还原 |
| taste-skill（若不可用） | 依赖 review.md「UI 状态完整度」清单做人工检查 |

> 本项目**未安装 Vercel 官方包**；如需完整性能/UI 规则，可执行 `npx skills add vercel-labs/agent-skills`，但**非必须**，降级路径已覆盖核心需求。

---

## 四、框架 Skill 激活表

| 检测到的框架 | Skill 链 | 项目 Rules |
|------------|---------|-----------|
| **React 18（本项目）** | react-best-practices + composition-patterns（均未装 → 降级） | `rules/react.md` + `rules/frontend.md` |
| Taro（React） | react-best-practices + 多端约束 | `rules/react.md` + `rules/platform.md` |
| 其他前端框架 | 社区 Skill（如有）｜否则通用原则 | `rules/framework-generic.md` + `rules/frontend.md` |
| 后端 / 非前端 | 社区 Skill（如有）｜否则通用工程原则 | `rules/framework-generic.md`（跳过 frontend.md） |

> 项目 `rules/react.md` 第 0 节提取的项目代码风格**始终优先**于任何外部 Skill。

---

## 五、阶段触发对照表

| 生命周期阶段 | 适用级别 | 读本文件？ | 后续动作 |
|------------|---------|-----------|---------|
| 复杂度预检 | L0-L3 | 否 | `AGENTS.md` §一判级 |
| 澄清 | L1-L3 | 否 | 确认任务范围 |
| **任务分类** | L2-L3 | **是（首次）** | 匹配类型 → 激活 Skill |
| **规划** ★ | L3 | 否 | `planning.md` 四阶段 |
| UI 设计 | L2（UI 任务） | 否 | interface-design / impeccable 生效 |
| 实现 | L1-L3 | 否 | impeccable + 框架 rules 并行 |
| 自测 | L1-L3 | 否 | `testing.md` |
| Review | L1-L3 | 是（二次） | taste-skill / web-design-guidelines（如有 UI 变更） |
| 复盘 | L2-L3 | 否 | 盲点留存 |

---

## 六、`ui-skill-router` 项目 Skill

本 SOP 自带 `ui-skill-router` 调度器（用户级已安装），作用于：
1. 任务分类阶段读取本文件，决定激活哪些 Skill（含降级）
2. Skill 未安装时执行降级策略
3. 阶段切换时确保 Skill 按生命周期接力
4. Review 阶段决定用 web-design-guidelines 系统化审计还是 taste-skill 审美审查
