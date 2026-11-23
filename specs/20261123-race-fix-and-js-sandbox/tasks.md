# spec: 20261123-race-fix-and-js-sandbox — tasks

状态：已交付

## 3. tasks.md（任务拆分）

### Commit 1: P0 @js 最小权限加固（L2）

- [x] T1 修改 `src/lib/jsRule.ts`：
  - 移除 `document` 从 `ALLOWED_PARAMS`
  - `new Function` 参数列表前置遮蔽名数组 `['window','document','fetch','XMLHttpRequest','localStorage','sessionStorage','globalThis','self','eval','Function']`，调用时传 `undefined` 占位
  - 更新文件头注释：如实描述"参数遮蔽 + 最小权限，非真隔离"
  - 验证：`npx tsc --noEmit`

- [x] T2 修改 `src/lib/legadoRule.ts:runJs`：
  - 不再注入 `document: doc`
  - 保留 `baseUrl/src/java/base64/json/result/url` 参数
  - 验证：`npm test`（legadoRule 40 用例通过，@js 在 node 环境仍返回空）

- [x] T3 验证并提交：`npx tsc --noEmit` + `npm test` + `node scripts/sop-check.mjs`
  - commit: `fix: 收紧书源 @js 执行权限（全局标识符遮蔽）`

### Commit 2: P1 搜索页竞态（L2）

- [x] T4 确认 lodash `debounce` 自带 `.cancel()`（utils.ts 直接 re-export），无需修改 —— 改为在 Search.tsx 调用 `runSearch.cancel()`

- [x] T5 修改 `src/pages/Search.tsx`：
  - 加 `searchSeqRef = useRef(0)`，runSearch 内 `const seq = ++searchSeqRef.current`，await 后 `if (seq !== searchSeqRef.current) return`
  - effect cleanup 调用 `runSearch.cancel()` 并 `searchSeqRef.current++`
  - 验证：`npm run build`

### Commit 3: P1 阅读页竞态 + hooks bug（L3）

- [x] T6 修改 `src/pages/Reader.tsx` 目录加载 effect（323-332）：加 `cancelled` 标志 + cleanup，依赖补 `book?.bookUrl`
  - 验证：类型检查

- [x] T7 修改 `loadChapter`（334-370）：加 `chapterReqRef`，`.then/.catch` 校验 requestId
  - 验证：类型检查

- [x] T8 修改全书搜索（902-956）：加 `searchTokenRef`，串行循环校验 token；`closeSearch` 递增 token
  - 验证：类型检查

- [x] T9 修复定位 effect（419-465）：依赖补 `findHi`（同章第二条结果可跳转）；保留 disable 但加注释说明依赖 `content` 已覆盖定位时机
  - 验证：类型检查

- [x] T10 修复 TTS 双启动（524-582）：`startTts` 移除手动 `speakSentence(0)`；effect 保留为唯一启动入口；移除 585-591 重复 cleanup effect
  - 验证：类型检查

- [x] T11 移除 375 的 disable（补 `clearUpdate`）；319 因 `book` 引用变化会循环而保留并加说明；其余 loadChapter/目录/章节 effect 的 disable 均补保留原因注释
  - 验证：`npx tsc --noEmit` + `npm test` + `npm run build` + `node scripts/sop-check.mjs`
  - commit: `fix: 修复阅读页异步竞态与 hooks 依赖 bug`

### 收尾

- [x] T12 更新 `ai-context/rules/react.md`「已知陷阱」：追加竞态三模式（cancelled / requestId / token）与 @js 边界结论
- [x] T13 填 `acceptance.md` 验证记录
- [x] T14 提交 spec 文档 + 规则更新：`docs: 记录竞态修复与 @js 权限收紧方案`
