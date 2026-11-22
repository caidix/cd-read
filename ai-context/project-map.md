# project-map.md — CD-Read 项目地图

## 技术栈

| 维度 | 选型 | 说明 |
|------|------|------|
| 语言 | TypeScript | 严格模式（`tsconfig.json` strict） |
| 框架 | React 18 | 函数组件 + Hooks |
| 构建 | Vite 5 | `npm run dev` / `npm run build` |
| 跨端 | Capacitor 5 | 安卓/iOS 原生壳，`webDir: dist` |
| 路由 | react-router-dom@6 | 底部 Tab 路由 |
| 状态 | Zustand + persist | 全局状态持久化 |
| 持久化 | localForage | 大容量离线缓存（章节/进度/源配置） |
| 解析 | cheerio + axios | 前端爬虫、多书源规则化解析 |
| 图标 | @tabler/icons-react | 全局唯一图标源，线性 1.5px |
| 工具 | dayjs / lodash / js-yaml / json5 | 时间/节流/源配置解析 |

## 目录结构

```
cd-read/
├── src/
│   ├── components/   复用 UI 组件（BookCard、阅读控件等）
│   ├── pages/        页面（Bookshelf/Reader/Search/SourceManage/Settings）
│   ├── lib/          解析与工具（epub.ts/parser.ts/localBook.ts/utils.ts）
│   ├── services/     业务服务（bookService/sourceCodec）
│   ├── store/        Zustand（useBookStore/useReaderStore/useSettingStore）
│   ├── types/        全局 TS 类型（book/reader/source）
│   ├── styles/       全局 CSS（components.css/reader.css）
│   └── assets/       静态资源
├── public/sources/   书源配置文件（example.json）
├── scripts/          脚本（test-epub.ts 等）
├── android/          Capacitor 安卓工程
├── design-tokens.md  设计令牌（唯一视觉规范来源）
├── readme.md         产品定位与架构约束（AI 生成约束）
└── capacitor.config.ts  Capacitor 配置
```

## 构建 / 验证命令

| 命令 | 作用 |
|------|------|
| `npm run dev` | 本地开发服务器（H5） |
| `npm run build` | 生产构建 → `dist/`（Capacitor webDir） |
| `npx tsc --noEmit` | 类型检查 |
| `npm run build:android` / `npx cap sync` | 同步到原生工程（按 BUILD-ANDROID.md） |

## 关键约定

- **书源配置化**：`public/sources/*.json` 描述搜索/目录/正文/广告剔除规则，运行时加载；新增源不改动解析代码。
- **书籍主键**：`id = hash(sourceId + bookUrl)`，换源稳定。
- **主题**：`data-theme` 切换 light/frost/sepia/dark，CSS 变量驱动，Zustand persist 保存。
- **禁止**：硬编码色值、混用图标库、webview 嵌站、广告/统计 SDK、依赖后端。

## 平台矩阵（详见 `rules/platform.md`）

- H5（开发/预览）
- Android（Capacitor）
- iOS（Capacitor，预留）
