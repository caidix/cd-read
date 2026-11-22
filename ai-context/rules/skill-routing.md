# rules/skill-routing.md — 技能调度规则（AI PM 决策层）

> 澄清之后、实现之前必须读取。告诉 AI：当前任务类型 → 激活哪些 Skill。

## 已安装技能状态（用户级，~/.agents/skills，symlink 到 CodeBuddy）
- ✅ `interface-design`（Dammyjay93）— 仪表盘/工具类 UI 设计
- ✅ `impeccable`（pbakaus）— 像素级设计还原
- ✅ `ui-ux-pro-max`（nextlevelbuilder）— UI/UX 设计智能库
- ✅ `taste-skill` 系列（Leonxlnx）— `design-taste-frontend` / `design-taste-frontend-v1` 等审美规范
- ⬜ Vercel `react-best-practices` / `web-design-guidelines` / `composition-patterns`（未安装，降级用 `rules/react.md`）

> 安装命令：`npx skills add <repo> -g -y`（如 `npx skills add pbakaus/impeccable -g -y`）

## 调度流程
```
澄清完成 → 复杂度判定（L0-L3）
  L0/L1 → 直接执行/实现（跳过本文件）
  L2/L3 → 读本文件 → 任务分类 → 激活 Skill → 实现
  L3 → 额外进入 planning.md 四阶段
```

## 一、任务分类矩阵（CD-Read 定制）

| 任务类型 | 特征信号 | 激活 Skills | 起始阶段 |
|---------|---------|------------|---------|
| 复杂需求规划 ★ | "复杂"/"重构"/"设计方案"/L3 | planning.md 四阶段 → 按结果激活 | 规划 |
| 新页面开发 | "新增页面"/"新模块" | interface-design → impeccable + react-best-practices | 设计 |
| UI 大改版 | "改版"/"redesign" | interface-design → impeccable → taste-skill | 设计→Review |
| 设计稿还原 | Figma/截图/"按设计稿" | impeccable（强制）→ taste-skill | 实现→Review |
| 标准 UX 组件 | "搜索"/"筛选"/"表单"/"列表"/"分页" | ui-ux-pro-max + react-best-practices | 设计/实现 |
| 组件库开发 | "封装组件"/"公共组件" | ui-ux-pro-max + composition-patterns | 实现 |
| 纯逻辑/状态 | "状态管理"/"hooks"/"解析"/"utils" | react-best-practices（不激活 UI Skill） | 实现 |
| 书源解析 | "书源"/"源规则"/"解析" | react-best-practices（fetch/cheerio 模式） | 实现 |
| 性能优化 | "卡顿"/"慢"/"优化" | react-best-practices + react.md | 实现/Review |
| Bug 修复 | "bug"/"修复"/"报错" | 不激活额外 Skill | 实现 |
| API/书源对接 | "接口"/"联调"/"源" | react-best-practices（fetch 模式） | 实现 |
| 工程化/配置 | "vite"/"构建"/"capacitor" | 不激活额外 Skill | 实现 |
| UI 审查 | "检查 UI"/"审查界面" | web-design-guidelines / taste-skill | Review |

## 二、Skill 激活规则

### 2.1 来源分级
| 级别 | Skill | 说明 |
|------|-------|------|
| 项目 Rules | `rules/react.md`/`frontend.md`/`platform.md`/`design.md` | SOP 生成，最高优先级 |
| Vercel 官方 | react-best-practices / web-design-guidelines / composition-patterns | `npx skills add vercel-labs/agent-skills` |
| 用户级 UI | interface-design / ui-ux-pro-max / impeccable / taste-skill | 用户级安装 |

> 冲突原则：项目 Rules > Vercel 官方 > 用户级 UI。

### 2.2 UI Skill 接力（设计→实现→Review）
```
interface-design → impeccable → taste-skill
ui-ux-pro-max → ui-ux-pro-max
                              web-design-guidelines（Review 系统化审计）
```

### 2.3 降级策略（未安装时）
- Vercel react-best-practices 缺失 → 用 `rules/react.md` + 通用性能原则，不阻塞。
- interface-design/impeccable 缺失 → AI 用 `design-tokens.md` 给布局建议 + 人工确认。
- taste-skill 缺失 → 依赖 review.md「UI 状态完整度」清单。

## 三、框架激活表
| 检测框架 | Skill 链 | 项目 Rules |
|---------|---------|-----------|
| React（本项目） | react-best-practices + composition-patterns | react.md + frontend.md + design.md |
| Capacitor 跨端 | + platform.md 多端约束 | platform.md |

## 四、阶段触发对照
| 阶段 | 级别 | 读本文件？ | 后续 |
|------|------|-----------|------|
| 复杂度预检 | L0-L3 | 否 | AGENTS 判定 |
| 澄清 | L1-L3 | 否 | 确认范围 |
| 任务分类 | L2-L3 | 是（首读） | 匹配类型→激活 |
| 规划 ★ | L3 | 否 | planning.md |
| UI 设计 | L2(UI) | 否 | interface-design |
| 实现 | L1-L3 | 否 | 框架 Skill 生效 |
| Review | L1-L3 | 是（次读） | UI 变更→taste/web-design |
| 复盘 | L1-L3 | 否 | 盲点留存 |
