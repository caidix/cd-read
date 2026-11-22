# Legado POST/JSON 书源全链路支持 — 交付概览

## TL;DR
cd-read 的 Legado 书源引擎现已支持 **POST/JSON 语法**的书源（搜索 / 目录 / 正文全链路），「新笔趣」一类源不再在搜索阶段被跳过。

## 交付状态
- 状态：✅ 已交付并通过 QA 独立验证
- 测试：**49 passed / 0 failed**（vitest，主理人亲自复跑确认）
- 构建：`tsc --noEmit` 0 错误 + `vite build` 成功（6439 模块）
- 已知问题：0

## SOP 流程与成员
| 阶段 | 成员 | 关键产出 |
|------|------|----------|
| 增量 PRD | 许清楚 | `prd_legado_post_json_search.md` |
| 架构设计 | 高见远 | `docs/system_design.md` §0–§10 + `class-diagram.mermaid` / `sequence-diagram.mermaid` |
| 代码实现 | 寇豆码 | 6 处源文件改动（无新增依赖） |
| QA 验证 | 严过关 | 3 个测试文件 / 49 用例 |

## 关键改动文件
- `src/lib/legadoRule.ts` — JSON 求值引擎：`@json` 双轨上下文（json/jsonNode vs scope/$）、手写 JSONPath 子集（evalJsonPath）、`jsonValueToText`、`parseLegadoPostSearch`、`buildPostSearchData`
- `src/services/legadoBookService.ts` — 新增 `legadoFetch` 通用抓取封装（POST/GET 自动桥接）+ 搜索/目录/正文全链路桥接 `@json`
- `src/lib/fetcher.ts` — `FetchOptions.data` 放宽 `Record<string,unknown> | string`（网络层零改动，仅透传）
- `src/lib/legadoCodec.ts` — `hasUnsupported` 放宽至全链路（仅 `@xpath` 与 `ruleBookInfo` 的 `@json` 仍标记）+ re-export `isLegadoPostSearch`
- `src/types/legado.ts` — 新增 `PostSearchConfig`
- `src/pages/SourceManage.tsx` — 源卡片「POST·JSON」类型徽标
- 测试基建：`vitest.config.ts` + `src/__tests__/{legadoRule,legadoCodec,legadoBookService}.test.ts`

## QA 闭环记录
- **第 1 轮**：15 failed / 34 passed → 源码 Bug（`jsonValueToText` 未 export、re-export 缺失、evalJsonPath 边界）
- **工程师返修** → **第 2 轮回归**：49 passed / 0 failed ✅

## 已知限制
- Web / H5 端直连外部 POST 源受浏览器 CORS 限制；原生 APP（CapacitorHttp）无碍。按用户拍板，本次**不启用代理、不加 UI 提示**。

## 用户下一步建议
1. `npm run dev` 起本地服务，导入一个 POST/JSON 源（`searchUrl` 形如 `https://x/s,{"method":"POST","body":"{\"kw\":\"@key\"}"}`，`ruleSearch.bookList=@json:$.data`）验证搜索出结果。
2. 源管理页确认 POST/JSON 源显示「POST·JSON」徽标、且不含「部分规则暂不支持」。
3. 安卓端：`npm run build` → `npx cap sync android` → Android Studio 运行，验证桌面端 CORS 拦掉的源在原生端可用。
4. 书详情（`ruleBookInfo`）的 `@json:` / `@xpath` 源仍标记「暂不支持」，如需支持属下个迭代。
