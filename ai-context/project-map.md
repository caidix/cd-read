# project-map.md — CD-Read 目录地图

> 供 AI 快速建立项目空间认知。先读这张图再动手。
>
> **本文件的收录标准**：只写 **agent 无法从代码直接读出的**信息。
> 目录清单、技术栈、模块名这类能自己 `ls` 出来的东西不要写。
> 判据：**「读一遍代码就能知道」→ 不写；「读十遍代码也不一定知道，且猜错会出事」→ 必须写。**

## 仓库位置

- 单仓库，项目根即工作区根 `c:/Work/2_hnari_work/cd-read`；无 monorepo。
- 安卓原生壳在 `android/`（Capacitor 生成，不手动大改）；iOS 预留未启用。

## 关键目录

| 路径 | 作用 |
|------|------|
| `src/pages/` | 页面级组件（Bookshelf/Reader/Search/SourceManage/Settings…） |
| `src/components/` | 跨页面复用 UI 组件（BookCard/BottomTab/AppBar/Skeleton…） |
| `src/App.tsx` | **手写路由表注册点** + Shell 布局 + 主题 effect |
| `src/lib/` | 解析与工具（epub/parser/legadoRule/localBook/storage/fetcher） |
| `src/services/` | 业务服务（bookService/legadoBookService/sourceCodec） |
| `src/store/` | Zustand 状态，按域拆分（8 个 use*Store） |
| `src/types/` | 全局 TS 类型（book/reader/source/legado） |
| `src/styles/` | 全局 CSS + token 真源 `theme.css` |
| `src/config/sources/` | 书源示例配置（配置化，不写死解析） |
| `src/__tests__/` | Vitest 单测（仅服务/解析层） |
| `public/sources/` | 书源配置运行时加载目录 |
| `scripts/` | 本地脚本（sop-check.mjs 与 test-*.ts） |

## 归属决策表（什么东西放什么位置）★

| 我要放的东西 | 放哪 | 不要放哪 | 判定依据 |
|-------------|------|---------|---------|
| 页面级组件 | `src/pages/` | `src/components/`（公共目录只放跨页复用） | 只被一个路由使用 |
| 跨页面复用组件 | `src/components/` | `src/pages/` | ≥2 个页面引用 |
| 基础 UI 原子（Button/Switch/Skeleton） | `src/components/` | `src/pages/`、业务目录 | 无业务语义、纯展示 |
| 业务组件（带书/源语义） | `src/components/` 内以业务命名 | 塞进 `src/pages/Reader.tsx`（57KB 已过大） | 带业务语义但可复用 |
| 数据请求 / 接口封装 | `src/services/` | 组件内、`src/lib/` | 有网络副作用、业务编排 |
| 纯解析规则（CSS/XPath/JSON 求值） | `src/lib/` | `src/services/` | 无 React / 网络依赖的纯函数 |
| 全局状态 | `src/store/` | 组件内 useState | 跨路由共享或需持久化 |
| 类型定义 | `src/types/` | 各业务目录内重复定义 | 被 ≥2 处引用 |
| 纯函数工具 | `src/lib/utils.ts` | 组件内 | 无 React 依赖 |
| 常量 / 枚举 | `src/types/` 或就近 config | 散落各处 | 全局唯一 |
| 样式 / 设计 token | `src/styles/`（`theme.css` 为真源） | 组件内硬编码色值 | 见 `design-tokens.md` |
| 书源规则 | `public/sources/*.json` 或 `src/config/sources/` | 写死在解析代码里 | 配置化铁律 |

### 允许导入关系（越界表）

| 层 | 允许 import |
|----|------------|
| `src/pages/` | components / services / store / lib / types / styles |
| `src/components/` | components / store / lib / types / styles（**不 import pages**） |
| `src/services/` | lib / types / config（**不 import pages / components / store**） |
| `src/lib/` | types / lib 内部（**不 import services / store / components**） |
| `src/store/` | lib / types / services（**不 import pages / components**） |
| `src/types/` | 仅类型依赖，不 import 运行时模块 |

> 本项目尚未接入 ESLint / dependency-cruiser 机器强制层（见 AGENTS.md 裁剪声明），本表为文档约束。

## 路由机制（核心理解）

**手写路由表**，非 file-based：所有路由在 `src/App.tsx:63-90` 的 `BrowserRouter > Routes > Route` 中定义（`Shell` 为布局包裹，约 18 条 path，含 `/`、`/search`、`/book/:id`、`/read/:id`、`/import/*`、`/data`、`/marks`、`*` 兜底）。
**新增页面不会自动注册**——文件放进 `src/pages/` 后必须同步改 `src/App.tsx`。`Shell` 根据 `pathname.startsWith('/read/')` 隐藏底部 Tab。

## 构建 / 开发命令速查

| 命令 | 作用 |
|------|------|
| `npm run dev` | 本地 H5 开发服务器 |
| `npm run build` | 生产构建（含 `tsc --noEmit`）→ `dist/`（Capacitor webDir） |
| `npm test` | Vitest 单测（当前 49 用例） |
| `npx cap sync` | 同步到原生工程（详见 `BUILD-ANDROID.md`） |

## 常用约定速记

- 路径别名 `@/` → `src/`（`vite.config.ts` / `tsconfig.json`）。
- 组件：named export + `export function Xxx({...}: XxxProps)`，Props 用同文件 `interface XxxProps`。
- 状态：`useXStore((s) => s.field)` 原子 selector；命令式读取用 `useXStore.getState()`。
- 主题：`data-theme` 切换全局，`data-reader-theme` 切换阅读页，变量名以 `src/styles/theme.css` 为准。

## 写不下来的东西（项目地雷）★

- 现象：新增页面不生效 | 根因：路由需手写在 `src/App.tsx`，文件放好不会自动注册 | 正确做法：同步改 `src/App.tsx` 路由表。
- 现象：热力色在 sepia/dark 主题变成浅灰 | 根因：CSS 自定义属性里的 `var()` 在声明元素（`:root`）即完成替换，主题块未重声明会冻结 light 值 | 正确做法：sepia/dark 主题块各自重声明 `--heat-0`（`theme.css` 已有注释说明）。
- 现象：iOS 输入框聚焦页面自动放大 | 根因：字号 <16px 触发 Safari 缩放 | 正确做法：输入框用 `--fs-input`（16px），不要并入 `--fs-body`。
- 现象：主题切换闪白 | 根因：给主题切换加 transition 或首屏未读 localStorage | 正确做法：主题切换瞬时换肤（无 transition），首屏脚本在 `index.html` 读 `cdread-theme`。
- 现象：书源解析行为与线上不一致 | 根因：书源是配置驱动，改解析代码不影响已配置源 | 正确做法：先查 `public/sources/*.json` 与 `src/lib/legadoRule.ts` 的规则分支。
