# AGENTS.md — CD-Read 协作入口

> 本文件是 AI 助手在本仓库工作的**第一入口**。每次新会话、新任务开始，先读它。
> 详细规则在 `ai-context/rules/` 下，按任务类型激活。

## 项目一句话

**CD-Read（纯净阅读）**：纯本地、无广告、多源聚合的 React 跨端阅读 APP。当前核心为小说阅读，预留视频播放架构。React 18 + Vite + Capacitor 打包安卓/iOS。

## 复杂度分级（每次任务第一步）

AI 收到任务后**自动判定级别并告知用户**，用户可随时纠正。

| 级别 | 判定 | 流程 |
|------|------|------|
| **L0 极简** | 改文案/改样式/单文件小修 | 直接执行，不加载 rules 后续流程 |
| **L1 简单** | 单文件新增逻辑、单组件、明确 bug | 跳过分类/UI 设计，直接实现 |
| **L2 常规** | 跨 2-5 文件的新功能/改版 | 澄清 → 分类 → 实现 → Review → 提交 → 复盘 |
| **L3 复杂** | 新模块/架构变更/重构/跨模块 >5 文件 | L2 全流程 + **规划模式**（`rules/planning.md`，先出 `specs/` 四件套再写码） |

## 技术栈（速查，详见 `ai-context/project-map.md`）

- **框架**：React 18 + TypeScript + Vite
- **跨端**：Capacitor 5（安卓/iOS），webDir=`dist`
- **路由**：react-router-dom@6（底部 Tab：书架/影视/源管理/我的）
- **状态**：Zustand（+ persist）
- **持久化**：localForage（大容量缓存）+ 内存（SQLite 预留）
- **解析**：cheerio + axios（前端爬虫/多源解析）
- **图标**：@tabler/icons-react（全局唯一图标源，线性 1.5px）
- **样式**：CSS 变量 + 设计令牌（`design-tokens.md`），四套主题（light/frost/sepia/dark）

## 铁律（动手前必读）

1. **纯本地、零广告**：禁止任何广告/统计/推送/埋点 SDK；禁止 webview 嵌套外站网页；禁止依赖后端。
2. **多源配置化**：新增书源只需加配置文件，不写死解析逻辑。
3. **设计令牌统一**：颜色/间距/圆角/动效一律走 `design-tokens.md` 的 CSS 变量，禁止硬编码色值；图标只用 Tabler。
4. **类型完整**：所有业务数据用 `src/types/` 下 TS 接口约束，禁止 `any` 裸奔。
5. **验证优先**：每次提交前 `tsc --noEmit` + `npm run build` 必须过（见 `rules/testing.md`）。

## 目录速览

```
src/
  components/   UI 组件（BookCard 等）
  pages/        页面级（Bookshelf/Reader/Search/SourceManage...）
  lib/          解析/工具（epub/parser/localBook）
  services/     业务服务（bookService/sourceCodec）
  store/        Zustand 状态（useBookStore/useReaderStore/useSettingStore）
  types/        全局 TS 类型
  styles/       全局 CSS（components.css/reader.css）
  assets/       静态资源
```

## 工作流入口

接到任务 → 判定 L0-L3 → 读 `ai-context/rules/workflow.md` 走对应流程 → 复杂任务走 `rules/planning.md` 出 `specs/`。
UI 任务先做设计确认（见 `rules/skill-routing.md`）。
提交前按 `rules/review.md` 五轴自查。
