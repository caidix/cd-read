# rules/frontend.md — 代码风格

> **职责**：代码风格、设计决策卡、NFR 预算。按 `##` 标题定位，命中章节才读（见 `AGENTS.md` §二）。
> 风格来源：项目 `src/` 下 11+ 个组件文件扫描（named export + 函数声明主流写法，出现率 100%）。
> 新代码须与此风格一致。

## 组件规范

- **导出**：清一色 **named export**，`export function Xxx({...}: XxxProps)` 函数声明；`src/` 内 `export default` 命中 0 处。禁止新增默认导出。
- **Props**：同文件 `interface XxxProps`，解构参数内标注类型；不用 `type` 声明 props。
- **样式**：无 CSS Modules / styled-components，className 引用 `src/styles/*.css` 全局 CSS。
- **文件组织**：组件 + Props + 局部常量同文件，一文件一组件；跨文件共享类型从 `@/types` 导入。

## TypeScript 规范

- `tsconfig.json` strict 模式；业务数据类型全部进 `src/types/`。
- 禁止裸 `any`；万能桩用精确类型别名（见 `src/lib/legadoRule.ts` 的 `AnyStub`）而非 `any`。
- **console 统一出口**：业务代码禁止直接 `console.*`，有意降级日志走 `src/lib/logger.ts` 的 `warn/info`；调试性 `console.info` 直接移除。
- **危险 API 统一出口**：书源 `@js` 规则执行必须走 `src/lib/jsRule.ts` 的 `runJsRule`（白名单参数 + try/catch），禁止在业务代码直接 `new Function` / `eval`。这两个集中出口已在 `sop.config.json` 的 `ignore` 登记豁免。
- 接口命名 `XxxItem` / `XxxConfig`；组件 props 用 `interface XxxProps`。
- 文件顶部用 `/** 注释 */` 说明模块职责（见 `src/types/book.ts`）。

## 样式规范

- 全局 CSS 放 `src/styles/`；组件内通过 className 引用，颜色/间距/圆角/字号/阴影/动效一律走 CSS 变量。
- **token 真源**：`src/styles/theme.css`（清单与三分类判定见 `ai-context/design-tokens.md`，本节不重复清单）。
- 主题切换：全局 `data-theme`、阅读页 `data-reader-theme`，**切换不加 transition**（防闪烁）。
- 图标：全局唯一 `@tabler/icons-react`，stroke 1.5 线性，禁止混用其他图标库。

### 硬编码值判定 ★

> 「禁止硬编码」是一句无法执行的口号——不同性质的硬编码，正确处理方式完全相反。
> 判定依据是**这个值表达的是什么**，不是**它出现在哪种语法里**。三分类明细见 `ai-context/design-tokens.md`。

- **颜色字面量**（CSS 裸 hex / rgba、JS inline style 色值字符串）→ **禁止**，改用 `var(--token)`。同值出现 ≥2 次必须提升为 token。
- **Token 引用**（`var(--token)`）→ **允许**。这是本项目唯一合规写法。
- **几何 / 变体任意值**（`env(safe-area-inset-*)`、`calc()`、`color-mix()`）→ **允许**。

### 工具类映射要求

本项目不使用 Tailwind / UnoCSS，无工具类映射层——CSS 变量是 token 的唯一消费形态，`var(--token)` 即合规写法。若未来引入 Tailwind，新增 token 必须同步补 theme.extend 映射。

## 状态管理规范

- 全局状态用 Zustand，按域拆分 8 个 store（`src/store/`）；统一 `create<T>()(persist(...))`（`Toast.tsx` 的纯内存 store 是无 persist 例外）。
- Selector 原子选择：`useXStore((s) => s.field)`；命令式读取用 `useXStore.getState()`。
- 页面局部状态用 `useState` / `useReducer`；跨 store 不互相直接 mutate。

## 设计决策卡（写代码前的四问）★

### 1. 状态放哪儿（就近原则）

组件内部交互态（展开/折叠、输入）→ `useState`；跨 2+ 层级共享或跨页面 → `src/store/` 对应域 store；需持久化（进度/设置/书架）→ store + persist/localForage；瞬时值（timer、滚动位置快照）→ `useRef`。

### 2. 组件怎么拆

`src/pages/Reader.tsx` 已达 57KB，是拆分信号：超过 300 行或含独立数据请求的逻辑拆到 `src/lib/` 或 `src/components/`。纯展示优先 props 驱动；复用 ≥2 处才进公共目录。

### 3. 副作用的边界

副作用统一在 `useEffect` 内，定时器/监听/订阅必须写 cleanup；异步用 `async/await` + try/catch 兜底，给用户错误态而非崩。数据解析统一走 `src/lib/`，不在渲染里做重解析。

### 4. 请求竞态与取消

书源搜索/目录请求用 axios，切页/卸载时取消或丢弃旧响应；章节缓存写入 localForage 用幂等键（`id = hash(sourceId + bookUrl)`）。分页保留最新一页结果。

## Import 顺序

第三方包（react / react-router-dom / axios / @tabler）→ 内部包（`@/types`、`@/store`、`@/lib`、`@/components`）→ 相对路径 → 样式（`src/styles/*.css`，通常在 `main.tsx` 统一引入）。

## 命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 文件名 | 组件/页面 PascalCase；lib/store/types camelCase | `BookCard.tsx` / `useBookStore.ts` |
| 组件名 | PascalCase，named export | `export function BookCard({...}: BookCardProps)` |
| 事件处理函数 | `handleXxx` / `onXxx` | `handlePageTurn` |
| 常量 | camelCase 或 UPPER_SNAKE | `DEFAULT_SOURCE` |

## Hooks 使用规范

`useState`/`useEffect`/`useMemo`/`useCallback`/`useRef` 常规使用；派生数据用 `useMemo`（见 `CatalogList.tsx:71/81`）；自定义 Hook 以 `use` 开头；命令式读 store 用 `useXStore.getState()`（`App.tsx:43`）。`useEffect` 依赖数组完整，避免 eslint-disable。

## 依赖优先级

优先用已有依赖（cheerio 解析 / axios 请求 / lodash 工具 / dayjs 时间 / localForage 缓存 / @tabler 图标）；新增依赖必须有明确理由，禁止引入广告/统计/推送 SDK，禁止重复能力的库。

## 多端 / 多环境守卫

`Capacitor.isNativePlatform()` 判断原生环境（`react.md` 有示例）；浏览器专属 API（`window` 直接访问）先判空；iOS 安全区用 `env(safe-area-inset-*)`；状态栏/主题见 `rules/platform.md`。

## 非功能需求（NFR）★

### 性能预算

首屏 JS gzip ≤ 180 KB（当前约 175 KB，见 `quality-baseline.md`）；主 bundle raw ≤ 382 KB（红线 baseline 347 +10%）。长列表 >50 条用 `react-window` 虚拟滚动。封面图懒加载 + 失败占位。

### 安全基线

纯本地无后端；用户输入（搜索词/书源配置）必须校验转义；解析外部 HTML 只用 cheerio，**禁止** `dangerouslySetInnerHTML` / `eval` / `new Function`；无敏感信息（token/隐私）明文进日志或 localStorage。书源配置来自用户，禁止执行任意 JS（@js 规则在 node 环境返回空）。

### 可访问性

交互元素有可访问 label / role；颜色对比度 ≥ 4.5:1（阅读页弱文字用 `--reader-text-weak`）；不只靠颜色传达信息；键盘导航可用（Tab 顺序、焦点管理）。

### 浏览器 / 端兼容

移动端优先；H5（现代浏览器，无 IE）；Capacitor 6 安卓原生壳；iOS 预留未启用。输入框字号 ≥16px 防 iOS 缩放（用 `--fs-input`）。

### 国际化

项目为中文阅读 APP，暂无 i18n 需求；日期用 dayjs 本地化；禁止为未来不确定的多语言过度设计。

## 已知陷阱

- **HTML 实体数值越界**：书源可能含 `&#99999999;` / `&#xD800;`（孤立代理区），`String.fromCodePoint` 会抛 `RangeError` 中断解析。`decodeEntities`（utils.ts）已加码点范围校验，非法值原样保留。
- **replace 回调参数**：`str.replace(re, (raw, p1) => ...)` 的第一个参数是**完整匹配**，不是第一个捕获组——曾误写为 `(_, h, raw)` 导致 raw 为 undefined。
- 其余 React/竞态/TTS 相关陷阱见 `rules/react.md`「已知陷阱」。

## 用户声明的代码约束

- [x] 纯本地、零广告：禁止广告/统计/推送/埋点 SDK，禁止 webview 嵌套外站网页，禁止依赖后端（项目铁律）
- [x] 多源配置化：新增书源只加配置，不写死解析逻辑（项目铁律）
- [x] 设计令牌统一：颜色/间距/圆角/动效走 CSS 变量，图标只用 Tabler（项目铁律）
- [x] 类型完整：业务数据用 `src/types/` 下 TS 接口，禁止裸 `any`（项目铁律）
