# spec: 20261123-race-fix-and-js-sandbox — design

状态：已交付

## 2. design.md（方案）

### 关键文件

| 文件 | 改动类型 | 说明 |
|------|----------|------|
| `src/lib/jsRule.ts` | 修改 | 加全局遮蔽参数（window/document/fetch/XMLHttpRequest/localStorage 等），覆盖 `new Function` 的全局作用域访问 |
| `src/lib/legadoRule.ts` | 修改 | 移除注入的 `document` 参数（最小权限）；更新注释为如实的安全边界 |
| `src/pages/Search.tsx` | 修改 | debounce 搜索加 requestId 序号校验 + effect cleanup 取消在途请求 |
| `src/pages/Reader.tsx` | 修改 | 目录/正文/全书搜索三方加取消标志与 requestId；修复 findHi 定位 effect、TTS 双启动；移除可安全移除的 hooks disable |
| `ai-context/rules/react.md` | 修改 | 已知陷阱追加竞态模式与 @js 沙箱边界结论 |

### 数据流 / 接口

**竞态修复统一模式**（借鉴 `BookDetail.tsx:75-90` 的 `cancelled` 范例）：

1. **目录加载 effect**（Reader.tsx:323-332）：加 `let cancelled = false`，then/catch 内 `if (cancelled) return`，cleanup `cancelled = true`。依赖补 `book?.bookUrl`（换源时 URL 变化触发重新拉取）。
2. **loadChapter**（Reader.tsx:334-370）：模块级 `chapterReqRef = useRef(0)`，每次调用 `const req = ++chapterReqRef.current`，`.then` 内 `if (req !== chapterReqRef.current) return`。解决自动翻章/换源时旧正文覆盖。
3. **全书搜索**（Reader.tsx:902-956）：`searchTokenRef` 递增，串行 await 循环中 `if (token !== searchTokenRef.current) return`；`closeSearch` 递增 token 使在途搜索失效。
4. **搜索页**（Search.tsx:33-57）：`searchSeqRef` 递增；`debounce` 函数加 `.cancel()` 方法（在 utils.ts 的 debounce 返回函数上挂 cancel），effect cleanup 调用取消。

**@js 最小权限**（jsRule.ts）：
- `new Function` 参数列表前置全局遮蔽名（`window`/`document`/`fetch`/`XMLHttpRequest`/`localStorage`/`sessionStorage`/`globalThis`/`self`/`eval`/`Function`），传 `undefined` 占位 → 规则代码内这些标识符为 `undefined`，无法访问宿主环境。
- 从 `ALLOWED_PARAMS` 移除 `document`；`legadoRule.ts:runJs` 不再注入真实 DOM（用户确认"多数书源 @js 规则会受限"）。
- 注释改为如实描述：这是"参数遮蔽 + 最小权限"，非真隔离；用户仍需信任导入的书源。

**hooks disable 处理**：
- Reader.tsx:319/375：可安全移除（补稳定 store action 到依赖）。
- Reader.tsx:464（findHi 漏依赖）：把 `findHi` 加入依赖数组 → 同章第二条结果可定位。
- Reader.tsx:581（TTS 双启动）：`startTts` 不再手动 `speakSentence(0)`，统一由 effect 启动；移除重复 cleanup（保留卸载处一个）。
- Reader.tsx:331/368/415/492：保留 disable（补依赖会引发循环或语义变化），加注释说明原因。

### 多端 / 多环境处理

H5 与 Capacitor Android 共用 `dist/`，修复逻辑无平台差异。TTS `speechSynthesis` 在原生 WebView 可能不可用，代码已有守卫，本轮不改。

### 风险与缓解

- **@js 兼容性风险**：移除 `document` 注入会让依赖 DOM 的书源 @js 规则失效 → 已在问卷中向用户说明并获确认；缓解：保留 `java`/`base64`/`json`/`key`/`page` 等常用参数，覆盖多数 URL 生成类规则。
- **竞态修复引入新循环**：loadChapter 的 useCallback 依赖含 `book` 对象，补依赖会循环 → 保留 disable 并用 ref 读取最新值（项目既有模式）。
- **searchToken 遗漏导致搜索结果不更新**：所有搜索退出路径（空关键词、closeSearch、换书）都必须递增 token。
