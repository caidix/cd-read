# rules/frontend.md — 前端通用代码风格

## 第 0 节：本项目的代码风格（最高优先级）

> 下列约定从 `src/` 现有代码提炼，新代码**必须沿用**，不引入新范式。

### 语言与类型
- TypeScript strict 模式；业务数据类型全部进 `src/types/`，禁止裸 `any`。
- 接口命名：`XxxItem` / `XxxConfig`；组件 props 用 `interface`，命名 `XxxProps`。
- 文件顶部用 `/** 注释 */` 说明模块职责（见 `src/types/book.ts` 风格）。

### 文件组织
- 页面：`src/pages/<Name>.tsx`；复用组件：`src/components/<Name>.tsx`；
  业务逻辑：`src/lib/`、服务：`src/services/`、状态：`src/store/`、类型：`src/types/`。
- 样式：全局 CSS 放 `src/styles/`，组件内用 className 引用设计令牌变量，**不写内联样式色值**。

### 命名
- 组件/类型：PascalCase；函数/变量：camelCase；常量/枚举值：camelCase 或 UPPER。
- 文件：PascalCase（组件页）或 camelCase（lib/store）；与导出名一致。

### 状态管理
- 全局状态用 Zustand（`create` + `persist`）；页面局部状态用 `useState`/`useReducer`。
- Store 按域拆分：`useBookStore` / `useReaderStore` / `useSettingStore`。

### 数据获取与副作用
- 副作用统一在 `useEffect` 内，且必须清理（定时器/监听/订阅）。
- 异步用 `async/await`；错误用 try/catch 兜底，给用户错误态而非崩。

### 注释
- 模块级注释说明职责；复杂逻辑（解析规则、状态机）写意图注释。
- 禁止保留注释掉的死代码。

## 全局通用纪律
- 无控制台遗留：`console.log/debug` 提交前清除。
- 不用 `dangerouslySetInnerHTML` / `eval`（解析 HTML 用 cheerio，已转义）。
- 列表渲染必须 `key` 稳定（书籍用 `id`）。
- 长列表（>50）考虑虚拟滚动（react-virtualized 已规划）。
