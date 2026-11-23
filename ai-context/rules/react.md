# rules/react.md — React 框架专属规则

> **职责**：React 代码「宪法」（项目风格 / 状态管理 / 陷阱）。按 `##` 标题定位，命中章节才读（见 `AGENTS.md` §二）。
> **本文件的定位**：以项目特有的代码风格、状态管理约定、已知陷阱**为准**；Vercel 官方 Skill 未安装，性能规则降级为通用原则（见 `skill-routing.md`）。

---
style_source: 项目 `src/` 下 11+ 个组件文件扫描（named export + 函数声明 100%，无 default export）
---

## 0. 项目 React 代码风格（从真实代码提取，本文件最高优先级）

> 以下规则**不是教科书**，而是从本项目已存在的代码中**扫描提取**的实际做法。新代码必须与以下风格一致。
> 样本充足（≥ 3 个组件文件，代码量 > 50 行），无例外文件。

### 0.1 组件声明方式

- 全部 `export function Xxx({...}: XxxProps)` **具名函数组件**；无箭头函数组件、无 class 组件。
- Props 用同文件 `interface XxxProps` 显式声明，解构参数内标注类型；不使用 `React.FC`。
- 来源：`src/components/AppBar.tsx:16`、`BookCard.tsx:11`、`BottomTab.tsx:13`、`src/pages/ImportCenter.tsx:32`、`Video.tsx:10`、`Settings.tsx:24`。

### 0.2 文件组织方式

- 组件文件平铺在 `src/components/` / `src/pages/`，无逐组件子目录、无逐组件 CSS 文件。
- 组件 + Props + 局部常量同文件；一文件一组件。
- 样式集中在 `src/styles/*.css` 全局 CSS，通过 className 引用。
- 来源：全 `src/` 目录扫描。

### 0.3 导出与导入约定

- 组件、store、工具函数清一色 **named export**（`src/` 内 `export default` 命中 0 处）。
- 路径别名 `@/` → `src/`（`vite.config.ts` 配置）。
- 事件处理函数命名 `handleXxx` / `onXxx`。

### 0.4 类型标注偏好

- `tsconfig.json` strict；state 类型由初始值推断或显式泛型 `useState<Type>()`。
- DOM ref 用 `useRef<HTMLDivElement>(null)`；children 若需要显式标注用 `React.ReactNode`。
- 禁止裸 `any`；唯一例外 `src/lib/legadoRule.ts:35` 带 `eslint-disable-next-line @typescript-eslint/no-explicit-any` 注释（历史兼容）。

### 0.5 扫描自检（初始化时 AI 必须做）

初始化已执行：采样 11 个组件文件，确认主流写法（named export / 函数声明 100%），无例外文件。

### 0.6 用户声明的额外约束

- [x] 禁止在组件内新增 `export default`，必须用 named export（项目铁律，来源：全量扫描）
- [x] 禁止裸 `any`，业务类型进 `src/types/`（项目铁律）
- [x] 阅读状态用 `useReaderStore`，不挂到书架 store（状态隔离约定）

---

## 1. Hooks 铁律（违反即 Bug）

### 1.1 调用位置
- [ ] Hooks 只能在函数组件顶部调用，不得在条件、循环、嵌套函数中调用
- [ ] 自定义 Hook 必须以 `use` 开头

### 1.2 依赖数组
- [ ] `useEffect` / `useMemo` / `useCallback` 依赖数组必须完整，不得有意省略
- [ ] 不得为「只执行一次」给空依赖数组但内部用了外部变量（`Reader.tsx` 有 8 处 `eslint-disable react-hooks/exhaustive-deps`，属待清理技术债，不新增）

### 1.3 Effect 清理
- [ ] 订阅、定时器、事件监听必须有 cleanup 函数；cleanup 不引用已卸载组件的 setState

### 1.4 自定义 Hook 规范
- [ ] 单一职责；返回值优先对象解构；Hook 内部不直接操作 DOM（除非命名为 `useClickOutside` 等）

---

## 2. 组件渲染优化

### 2.1 优化触发条件（先有证据再优化）
- [ ] 不得对所有组件无脑套 `React.memo`；触发条件为 Profiler 确认的不必要重渲染
- [ ] 纯展示组件可用 `React.memo`

### 2.2 memo / useMemo / useCallback

| 手段 | 何时用 | 何时不用 |
|------|-------|---------|
| `React.memo` | 接收复杂 props 且父组件频繁渲染 | 组件本身很简单 |
| `useMemo` | 计算开销大（filter/map + 组合） | 简单计算 |
| `useCallback` | 传给用 `React.memo` 的子组件 | 普通事件处理 |

### 2.3 渲染次数硬约束
- [ ] 单个交互触发的渲染次数 ≤ 3
- [ ] 列表 key 用稳定 `id`（书籍 `id = hash(sourceId + bookUrl)`），禁止用 `index`

---

## 3. 状态管理深层约定

### 3.1 状态分层原则

| 层级 | 存放位置 | 示例 |
|------|---------|------|
| 全局共享 | Zustand store（`src/store/`） | 书架、阅读进度、设置、书源 |
| 页面级 | 页面组件 state | 搜索输入、目录展开态 |
| 组件级 | `useState` | 抽屉开关、Toast |
| 瞬时态 | `useRef` | 防抖 timer、滚动位置快照 |

### 3.2 Store 组织（Zustand）

- 8 个 store 按域拆分：`useAnnotationStore` / `useBookmarkStore` / `useBookStore` / `useLocalBookStore` / `useReaderStore` / `useReadingDataStore` / `useSettingStore` / `useSourceStore`。
- 统一 `create<T>()(persist(...))`（8/8），存储多传 `localForageStorage`；`src/components/Toast.tsx:11` 的 `useToastStore = create<ToastState>(...)` 是纯内存无 persist 例外。
- Selector 原子选择 `useXStore((s) => s.field)`（`App.tsx:35`、`Bookshelf.tsx:34-38`）；派生 selector 允许 `useBookStore((s) => s.books.find(...))`（`BookDetail.tsx:35`）。
- 命令式读取用 `useXStore.getState()`（`App.tsx:43`、`BookDetail.tsx:83`）。

### 3.3 不可变更新
- [ ] Store 中的对象/数组必须不可变更新；使用 Immer 时在 `produce` 回调内修改

---

## 4. Error Boundary

- [ ] 应用根组件设全局兜底 Error Boundary；关键流程按需设流程级 Boundary
- [ ] Fallback 显示错误简述 + 重试按钮，不暴露敏感信息与堆栈（生产环境）

---

## 5. Suspense 与懒加载

- [ ] 路由级页面默认 `React.lazy()` 懒加载（当前 `src/App.tsx` 直接 import，属待优化项，新增页面建议用 lazy）
- [ ] 懒加载必须有 Suspense fallback（骨架屏，见 `src/components/Skeleton.tsx`）

---

## 6. Ref 使用规范

- [ ] 触发 UI 更新用 `useState`；DOM 引用 / 跨渲染瞬时值用 `useRef`
- [ ] `forwardRef` / `useImperativeHandle` 仅在封装底层组件时用，暴露方法显式声明类型

---

## 7. Context 使用边界

- [ ] 适合：全局主题、认证用户信息、跨层透传配置；不适合：高频变化状态、大对象、仅一两个组件使用的数据
- [ ] Provider 值用 `useMemo` 包裹，避免每次渲染创建新对象

---

## 8. StrictMode 下的行为

- [ ] 开发模式双重调用 render/effect 是预期行为，不试图绕过；cleanup 必须幂等

---

## 9. 性能反模式（禁止）

- [ ] 禁止渲染中创建内联函数/对象传给 memo 子组件
- [ ] 禁止 `useEffect` 中修改 state 但不加依赖导致无限循环
- [ ] 禁止列表用 `index` 作 key
- [ ] 禁止组件内定义另一个组件
- [ ] 禁止条件语句中调用 Hook

---

## 10. React 版本特定约束

React 18.3（`package.json`）：自动批处理、Concurrent 特性可用；项目实际使用 `createRoot`（react-dom/client）+ `StrictMode` + Suspense。未使用 Server Components / Actions（React 19 特性），不引入。

---

## 11. 与外部 Skill 的关系

| 层级 | 来源 | 优先级 |
|------|------|--------|
| **本文件** | SOP 初始化生成 + 项目开发累积 | **最高** |
| Vercel react-best-practices | `npx skills add vercel-labs/agent-skills`（**未安装**，降级为通用性能原则） | 第二 |
| Vercel composition-patterns | 同上（**未安装**，降级为通用组件设计原则） | 第三 |

冲突时本文件优先；Skill 未安装不阻塞开发。

---

## 12. 已知陷阱（随着项目开发追加）

- **主题变量冻结**：CSS 自定义属性里的 `var()` 在声明所在元素（`:root`）即完成替换，热力令牌 `--heat-*` 在 sepia/dark 必须各自重声明，否则会把 light 值带进其他主题（`src/styles/theme.css:88-99` 注释）。
- **Reader.tsx 体积过大**（57KB）：新增阅读功能优先拆到 `src/lib/` 或 `src/components/`，不要继续堆进该文件。
- **`eslint-disable react-hooks/exhaustive-deps` 残留**：`Reader.tsx` 8 处、`BookDetail.tsx` 2 处，属技术债；新代码不得新增，存量逐步清理。
- **`Reader.tsx` 876 行**（已从 1650 拆出 10 模块 + 3 hook，见 `specs/20261123-reader-split/`）：用户决定不强行保证文件长度，`sop-check` 超长 WARN 保留、不调阈值；新增阅读功能优先放 `src/hooks/` 或 `src/components/reader/`，勿再堆回主文件。
- **章节请求序号必须覆盖所有分支**（2026-11-23 review 修复）：`loadChapter` 的 `++chapterReqRef` 若只在在线分支执行，本地/无 source 分支不会使旧在线响应失效，慢响应回填覆盖新内容。递增必须在任何 return 之前。
- **自动阅读空 ref 假运行**：`startAutoRead` 在 `scrollRef.current` 为 null 时若已 `setAutoRead(true)` 再 return，会留下无滚动的假运行状态。先校验 ref 再置状态。
- **异步竞态三模式**（2026-11-23 修复，见 `specs/20261123-race-fix-and-js-sandbox/`）：
  - 单次加载（目录）→ `let cancelled = false` + cleanup 置 true，then/catch 内检查。
  - 可重复触发（切章/搜索）→ `useRef(0)` 序号，触发时 `++ref`，响应回来比对 `req === ref.current` 才写入。
  - 串行循环（全书搜索）→ token ref，每次新搜索 `++token`，循环每次 await 前后校验，关闭时递增使在途失效。
  - 正确范例：`BookDetail.tsx:75-90` 的 `cancelled` + `getState()` 模式；错误范例：直接 `.then(setState)` 无校验。
- **搜索定位 effect 漏依赖**：高亮位置 `findHi` 变化时若 `content` 不变（同一章内切结果），effect 不触发 → 无法跳转。定位类 effect 必须把位置 state 纳入依赖。
- **TTS 双启动**：`startTts` 手动 `speakSentence(0)` + effect 因 `ttsOpen` 又启动 = 双重朗读。启动逻辑只保留一个入口（effect），点击只设状态。卸载 cleanup 也只留一处。
- **全屏点击层吞噬文字选择**（2026-11-23 review 修复）：把翻页点击区做成 `z-index:5` + 50%×2 的覆盖层后，正文的 mousedown 被 tap-zone 拦截，划线/批注/"听此段"全废，且 `useSelection` 排除列表含 tap-zone 导致 uiVisible 无法 toggle。正确做法：**不用覆盖层**，在内容容器自身 `onClick` 按 `clientX` 相对容器宽度判断左右半区，并检测 `window.getSelection().isCollapsed`——有选区时不翻页。
- **swipe 与合成 click 双翻页**：touch swipe 翻页后浏览器仍可能派发 click，需 `swipeHandledRef` 标记在紧随的 onClick 中吞掉一次。
- **异步 API 完成后 ref 变化不触发 effect**：`StatusBar.hide().then(() => ref=true)` 中 ref 变 true 不会重新执行 `[uiVisible]` effect，hide 期间的状态变化会丢失。修法：then 里用 `uiVisibleRef.current` 主动补同步一次。
- **resize 后页码越界**：onResize 只更新 pages/columnWidth 不 clamp pageIndex，窗口变宽列数减少时 translateX 平移到内容外。必须 `setPageIndex(prev => Math.min(prev, total-1))`。
- **选区朗读被整章 effect 覆盖**（2026-11-23 review 修复）：`speakText` 设 `ttsOpen=true` 会触发 `[content,ttsOpen,loading]` effect 重播整章。修复用 `skipNextAutoStartRef` 标记跳过一次；且只在 `ttsOpen` 从 false→true 时标记（否则标记残留误伤后续换章续读）。
- **切语速当前句用旧速率**：`ttsRateRef.current` 由独立 effect 异步同步，`changeRate` 内调 `speakSentence` 前必须先同步 ref，否则重播仍用旧值。
- **书源 @js 不是真沙箱**：`new Function` 即便遮蔽 `window/fetch/document`，仍可通过注入对象的原型链逃逸（如 `java.constructor.constructor`）。当前策略是"参数遮蔽 + 无原型 json + 严格模式"的最小权限，依赖 DOM 的 @js 规则已失效；真隔离需 Worker/iframe，代价是书源规则改写。
