# 增量 PRD：Legado 书源引擎支持 POST/JSON 搜索语法

> 这是增量 PRD，基于现有 legado 引擎三件套（`src/lib/legadoRule.ts` 规则求值引擎 / `src/services/legadoBookService.ts` 执行层 / `src/lib/fetcher.ts` 网络层）扩展。
>
> **默认假设（范围边界）**：本次需求范围只到「搜索阶段跑通」。目录(toc)与正文(content)的 POST/JSON 支持默认不纳入，除非在「待确认问题」中被确认扩展（列为 P1 可选项）。

---

## 1. 产品目标

让 cd-read 的 Legado 书源引擎支持 **POST/JSON 搜索语法**的书源，把当前在搜索阶段被直接「已跳过」的源（如「新笔趣」类）真正跑通，使搜索结果能覆盖更多书源，同时不影响现有的 GET/HTML 源行为。

---

## 2. 用户故事

| # | 角色 | 故事 | 价值 |
|---|------|------|------|
| US-1 | 普通用户 | 作为用户，我希望搜索时能用到 POST/JSON 类型的书源，这样我可以搜到更多书（如「新笔趣」类源）。 | 扩大可搜书源覆盖面 |
| US-2 | 普通用户 | 作为用户，我不希望某个不支持/失败的源拖垮整体搜索，其他正常源的结果照常返回。 | 搜索鲁棒性、体验稳定 |
| US-3 | 高级用户/源维护者 | 作为书源维护者，我希望在源管理页能识别哪些是 POST/JSON 源，便于管理与调试。 | 可维护性（P2 徽标） |
| US-4 | 普通用户 | 作为用户，当某书源因类型不支持或网络（CORS）失败时，我希望看到明确提示，而非被静默跳过。 | 可解释性（P1 提示） |

---

## 3. 需求池（P0 / P1 / P2）

### P0（必须，本次核心交付）
| ID | 需求 | 说明 / 验收要点 |
|----|------|----------------|
| P0-1 | 解析 searchUrl 的 `,{...}` POST 配置 | 从形如 `真实地址,{"method":"POST","body":"keyword=@key","charset":"UTF-8"}` 中抠出 `method`/`body`/`charset`/`content-type`，与真实地址分离。 |
| P0-2 | 占位符替换 + 拼成 POST body | body 模板中的 `@key` 替换为关键词；按 fetcher `FetchOptions.data` 形态拼成 POST 请求体（表单串或 JSON 串，取决于源声明）。 |
| P0-3 | 桥接 fetcher 发带 body 的 POST | 复用 `fetcher.ts` 已有的 POST 能力（`method`/`data` 已就绪），无需新增网络层；Web 走 axios、原生走 CapacitorHttp。 |
| P0-4 | 改写 `isLegadoPostSearch` 拦截逻辑 | `legadoSearchBooks` 与 `legadoFindAltSources` 不再对 POST/JSON 搜索源直接 `return []`；改为进入正常解析流程。 |
| P0-5 | 新增 `@json:` 规则求值 | 把响应解析为 JSON 树，支持 JSONPath 风格路径（默认 `$.xxx`）抽取字段；改写 `evalRule` 中 `startsWith('@json:')` 直接 `console.warn + 返回空` 的分支。 |
| P0-6 | 扩展 `RuleCtx` 支持 JSON 树 | 在保留现有 cheerio DOM 向（`$`/`html`/`scope`/`doc`）的同时，新增 JSON 树上下文（如 `json`），供 `@json:` 取值；解决「没有 JSON 树」的缺口。 |
| P0-7 | 支持列表级 `@json:` 容器 | 改写 `evalList` 中列表级 `@json:`（及 `@js`/`@xpath`）直接 `return []` 的分支，使其能从 JSON 数组取 `ruleSearch.bookList`。 |
| P0-8 | 映射为搜索结果 | 用 `@json:` 抽取结果经 `rowToSearchItem` 映射成 `BookSearchItem`（name/author/bookUrl/coverUrl/intro/lastChapter/kind），与现有流程对齐。 |

### P1（应当，可扩展性 + 体验）
| ID | 需求 | 说明 |
|----|------|------|
| P1-1 | toc/content 的 POST/JSON 支持（可选扩展） | 若确认扩展，复用同一套 `@json:` 求值与 POST 桥接；目录/正文阶段一并跑通。默认不在范围内。 |
| P1-2 | 友好失败提示 | 把「已跳过」语义改为「不支持的源类型」或「源解析失败」，且仅影响该源，不阻断其他源结果返回。 |
| P1-3 | Web 端 CORS 实测与说明策略 | 明确桌面/H5 直连外部 POST 源可能被浏览器 CORS 拦截；原生 APP 无碍。制定提示/降级策略（是否依赖 `WEB_CORS_PROXY`）。 |

### P2（可选，可维护性）
| ID | 需求 | 说明 |
|----|------|------|
| P2-1 | 源类型徽标 | 源管理页给 POST/JSON 源一个类型标识/徽标（如「POST」「JSON」），便于用户识别。 |
| P2-2 | 文档 / 示例 | 提供如何编写 POST/JSON 书源的 `searchUrl` 与 `ruleSearch`（含 `@json:` 写法）的示例。 |

---

## 4. UI 设计稿

本次**基本无新页面**，搜索结果列表行为保持不变（照常出结果）。变化点如下：

**4.1 搜索结果列表（无变化，仅行为修复）**
```
[搜索框]
  └─ 触发多源并发搜索
       ├─ GET/HTML 源 A  → 结果 × N   （不变）
       ├─ POST/JSON 源 B → 结果 × M   （本次修复：从「跳过」变为「正常出结果」）
       └─ POST/JSON 源 C → 结果 × K   （本次修复）
```
- 列表项字段（书名/作者/封面/简介/最新章/分类）与现有 `BookSearchItem` 一致，无需改版。

**4.2 源管理页（仅 P2 变化）**
```
源列表
  ┌─────────────────────────────┐
  │ 新笔趣        [POST·JSON]  ✓ │   ← P2 徽标，标识源类型
  │ 笔趣阁        [GET·HTML]   ✓ │
  │ 某 JSON 源    [POST·JSON]  ✓ │
  └─────────────────────────────┘
```
- 在现有源列表的每项右侧增加一个小徽标，区分「GET·HTML」与「POST·JSON」源；不影响现有筛选/启用逻辑。

**4.3 失败提示（P1，可选）**
- 若某源解析失败，结果列表不出现该源结果，其他源照常；可在搜索区顶部以轻量 toast/提示说明「N 个源暂不支持/失败」，不影响主流程。

---

## 5. 待确认问题（需架构师 / 工程师 / 用户拍板）

1. **`@json:` 路径语法选型**：用标准 JSONPath（`$.data.list[0].name`）还是简化点号路径（`data.list.0.name`）？建议对齐 Legado 官方约定（Legado 用 `@json:` 后接 `$.xxx` 风格），以保证用户书源写法兼容。
2. **body 占位符范围**：body 模板里除 `@key`（关键词）外，是否还需支持 `@page` / `@author` / `@name`？搜索分页场景是否需要 `@page`？
3. **是否扩展到 toc/content**：本次默认只做搜索阶段；是否一并覆盖目录/正文（P1-1）？需用户确认范围。
4. **Web 端 CORS 实测影响**：原生 APP 走 CapacitorHttp 无碍；桌面/H5 直连外部 POST 源可能被浏览器 CORS 拦截。是否依赖 `WEB_CORS_PROXY`？如何向用户说明该限制？
5. **POST 请求默认参数**：当 searchUrl 未显式声明时，`charset` 默认 UTF-8；`content-type` 默认 `application/x-www-form-urlencoded` 还是 `application/json`？body 是表单串（`keyword=@key`）还是 JSON 串，由源声明决定。
6. **`@json:` 与 `@js` 共存/回退**：现有 `@js` 需 WebView DOM，而 JSON 场景无 DOM；列表级容器在 `@json:` 与 `@js` 同时存在时的优先级与回退逻辑如何约定？

---

## 附：与现状的对应关系（便于架构师快速定位改动点）
- 改动入口：`legadoBookService.ts` 的 `buildSearchUrl`、`legadoSearchBooks`、`legadoFindAltSources` 及 `isLegadoPostSearch` 拦截。
- 求值改动：`legadoRule.ts` 的 `evalRule`（`@json:` 分支）、`evalList`（列表级 `@json:`/`@js`/`@xpath` 容器）、`RuleCtx`（新增 JSON 树）。
- 网络层：`fetcher.ts` 已有 POST 能力，仅需「从 searchUrl 抠出 POST 配置并拼成 `data`」的桥接，无新增网络实现。
