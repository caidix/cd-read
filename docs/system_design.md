# cd-read · Legado POST/JSON 搜索源支持 — 增量架构设计 + 任务分解

> **声明：本文档为「增量设计」**，基于现有 legado 引擎三件套（`src/lib/legadoRule.ts`、`src/services/legadoBookService.ts`、`src/lib/fetcher.ts`）做最小侵入改造，**不重做引擎**，不影响现有 GET/HTML 源。设计语言：简体中文。

---

## 0. 已核实引擎事实（设计依据）

| 位置 | 现状 | 本次改造动作 |
|------|------|------|
| `legadoRule.ts` `RuleCtx` (L14-23) | 仅 `$`/`html`/`baseUrl`/`url`/`scope`/`doc`，无 JSON 树 | 新增 `json?` / `jsonNode?` |
| `legadoRule.ts` `evalRule` (L73-76) | `@json:`/`@xpath:` 分支 `console.warn + return ''` | 改写支持 `@json:` |
| `legadoRule.ts` `evalList` (L138-141) | 列表级 `@js/@json/@xpath` 直接 `return []` | 改写支持列表级 `@json:` |
| `legadoRule.ts` `makeCtx` (L169-171) | 只构造 cheerio 上下文 | 新增 `makeJsonCtx` |
| `legadoRule.ts` `isLegadoPostSearch` (L178-180) | 正则 `/,\s*\{/` 检测，上层据此跳过 | 仅作为「是否需解析 POST 配置」的判断，不再驱动「跳过」 |
| `legadoBookService.ts` `buildSearchUrl` (L31-48) | 只处理 `{{key}}`/`{{page}}`/`{{author}}`/`{{name}}` 与 `@js:`，**不解析 `,{...}`** | 新增：分离真实地址 + 占位符；POST body 占位符另由 `buildPostSearchData` 处理 |
| `legadoBookService.ts` `legadoSearchBooks` (L80-83) | `isLegadoPostSearch` → `return []` | 改为进入 POST + JSON 解析分支 |
| `legadoBookService.ts` `legadoFindAltSources` (L215-218) | 同上拦截 | 同上 |
| `legadoBookService.ts` `rowToSearchItem` (L51-67) | `Record<string,string>` → `BookSearchItem` | 不变 |
| `fetcher.ts` `FetchOptions` (L17-25) | 已有 `method?` / `data?: Record<string,unknown>` | `data` 放宽 `Record<string,unknown> \| string` |
| `fetcher.ts` `fetchHtml` (L113-151) | Web axios `config.data` 已透传(L87)；原生 `method==='POST'` 带 `data`(L142) | **无新增网络层**，仅透传 |
| `legadoCodec.ts` (L97-99) | `hasUnsupported` 只要含 `@json:`/`@xpath:` 即判真 | 细化：`ruleSearch` 中的 `@json:` 不再判不支持 |
| `SourceManage.tsx` (L198-209) | `hasUnsupported` → "部分规则暂不支持" 徽标 | P2 可选：增加 POST/JSON 类型徽标 |

---

## 1. 实现方案 + 框架选型

### 1.1 核心难点
1. 从 `真实地址,{"method":"POST","body":"..."}` 抠出 POST 配置并与真实地址分离（P0-1）。
2. body 模板占位符替换并拼成 fetcher 期望的 `data` 形态（表单串 / JSON 串）（P0-2）。
3. 复用 `fetcher.ts` 既有 POST 能力，不新增网络层（P0-3）。
4. 把 `@json:` 响应解析为 JSON 树并做 JSONPath 风格取值，同时保留 cheerio DOM 分支（P0-5/6/7）。
5. 列表级 `@json:` 容器从 JSON 数组抽取 `bookList`（P0-7），映射为 `BookSearchItem`（P0-8）。

### 1.2 框架 / 库选型（关键取舍）
- **不引入新依赖**。JSONPath 采用**手写子集解析**（支持 `$.a.b[0].c`、`$.a.b[0]["c"]`），不支持 filter/slice/`..`/通配。理由：
  - 搜索场景的 `@json:` 路径绝大多数为「取叶子字段」，子集已覆盖 99% 的书源规则；
  - 避免把 `jsonpath`（s3u/JSONPath，约 30KB+）打进 Web/H5 包，契合「无新增网络层 / 最小侵入」目标；
  - 子集解析是 20 行纯函数，可单测、零运行时风险。
  - *可选兜底*：若后续 toc/content 需要完整 JSONPath（filter/脚本），再引入 `jsonpath` npm 包（见 §6）。
- **网络层零改动**：`fetcher.ts` 已具备 `method` + `data` 透传能力（Web axios / 原生 CapacitorHttp 均支持）。本次只需把 `data` 形态按源声明拼好 + 设置 `Content-Type` 头，fetcher 透传即可。
- **架构模式（保持既有三层）**：
  - 规则求值层 `legadoRule.ts`：纯函数，负责解析与求值（含新增 JSON 分支）；
  - 执行层 `legadoBookService.ts`：编排「解析配置 → 发请求 → 构造上下文 → 求值 → 映射」；
  - 网络层 `fetcher.ts`：仅透传 `method/data/headers`。

---

## 2. 文件列表（受影响文件 + 是否新增）

| 文件 | 动作 | 说明 |
|------|------|------|
| `src/lib/legadoRule.ts` | **改**（核心） | `RuleCtx` 增 `json`/`jsonNode`；新增 `makeJsonCtx`；`evalRule`/`evalList` 支持 `@json:`；新增 `evalJsonPath` 子集解析；新增 `parseLegadoPostSearch` / `buildPostSearchData`；更新文件头注释 |
| `src/lib/fetcher.ts` | **改**（极小） | `FetchOptions.data` 由 `Record<string,unknown>` 放宽 `Record<string,unknown> \| string`（向后兼容，调用方仍多传 Record） |
| `src/types/legado.ts` | **改**（可选） | 导出 `PostSearchConfig` 类型（解析结果结构），与 `LegadoSource` 同模块 |
| `src/services/legadoBookService.ts` | **改**（核心） | `buildSearchUrl` 支持分离 `,{...}` 后真实地址；`legadoSearchBooks` / `legadoFindAltSources` 改写「不再跳过 POST 源」并走 POST + `makeJsonCtx` 分支；`rowToSearchItem` 不变 |
| `src/services/bookService.ts` | **核（不动，需验证）** | 仅做路由，`legadoSearchBooks` 签名不变，无需改动；任务中需回归验证 |
| `src/lib/legadoCodec.ts` | **改**（P1 伴侣） | `hasUnsupported` 检测细化：`ruleSearch` 中的 `@json:` 不再判不支持；仅 `@xpath:` 与 toc/content 中的 `@json:` 仍标记 |
| `src/pages/SourceManage.tsx` | **改**（P2 可选） | 源管理页 POST/JSON 类型徽标（依赖 codec 细化结果） |
| `docs/system_design.md` | **新增** | 本设计文档 |
| `docs/class-diagram.mermaid` / `docs/sequence-diagram.mermaid` | **新增** | 类图 / 时序图 |

---

## 3. 数据结构和接口（Mermaid classDiagram）

```mermaid
classDiagram
    class RuleCtx {
        +CheerioAPI $
        +string html
        +string baseUrl
        +string url
        +Cheerio~Element~|null scope
        +Document|null doc
        +unknown json
        +unknown jsonNode
    }
    class PostSearchConfig {
        +string url
        +'POST' method
        +string body
        +string charset
        +string contentType
        +Record~string,string~ headers
    }
    class LegadoSource {
        +string searchUrl
        +Record~string,string~ ruleSearch
        +boolean hasUnsupported
        +boolean hasJs
    }
    class BookSearchItem {
        +string sourceId
        +string sourceName
        +string bookUrl
        +string title
        +string author
        +string cover
        +string intro
        +string latest
        +string status
    }
    class legadoRule {
        +RuleCtx makeCtx(html, url, baseUrl, doc)
        +RuleCtx makeJsonCtx(json, url, baseUrl)
        +string evalRule(v, ctx)
        +Record~string,string~[] evalList(sel, fields, ctx)
        +PostSearchConfig|null parseLegadoPostSearch(searchUrl)
        +buildPostSearchData(cfg, keyword, page) data/charset/contentType
        -unknown evalJsonPath(path, root)
        +boolean isLegadoPostSearch(searchUrl)
    }
    legadoRule ..> RuleCtx : creates / extends
    legadoRule ..> PostSearchConfig : produces
    legadoBookService ..> legadoRule : 调用 parse/eval/makeJsonCtx
    legadoBookService ..> BookSearchItem : rowToSearchItem 映射
    LegadoSource <.. legadoBookService : 读取 searchUrl / ruleSearch
```

**`PostSearchConfig`（建议放置于 `src/types/legado.ts` 导出）**
```ts
export interface PostSearchConfig {
  url: string                                  // 真实地址（去掉 ",{...}" 之后的部分）
  method: 'POST'                               // 该语法恒为 POST
  body: string                                 // 原始 body 模板（可能含 @key/@page）
  charset?: string                             // 来自 "charset"，缺省 'utf-8'
  contentType?: string                         // 显式 content-type（如有）
  headers?: Record<string, string>             // 显式附加请求头（如有）
}
```

**`RuleCtx` 扩展（最小侵入）**
- `json?: unknown` —— JSON 响应树根（响应 `JSON.parse` 后的对象）。
- `jsonNode?: unknown` —— 列表迭代时的「当前 JSON 节点」，类比 DOM 分支的 `scope`。
- DOM 分支仍走 `scope`/`$`，与 JSON 分支相互独立、互不干扰。

---

## 4. 程序调用流程（Mermaid sequenceDiagram）

```mermaid
sequenceDiagram
    autonumber
    participant S as legadoSearchBooks
    participant P as parseLegadoPostSearch (legadoRule)
    participant B as buildSearchUrl / buildPostSearchData
    participant F as fetchHtml (fetcher)
    participant J as makeJsonCtx (legadoRule)
    participant E as evalList / evalRule (legadoRule)
    participant R as rowToSearchItem
    S->>P: parseLegadoPostSearch(lg.searchUrl)
    P-->>S: PostSearchConfig { url, body, charset, contentType? }
    S->>B: buildSearchUrl(realUrl, keyword, 1)
    S->>B: buildPostSearchData(cfg, keyword, 1)
    B-->>S: { data, contentType, charset }
    S->>F: fetchHtml(realUrl, { method:'POST', data, charset, headers:{Content-Type} })
    F-->>S: responseText (JSON)
    S->>J: makeJsonCtx(JSON.parse(responseText), url, baseUrl)
    J-->>S: RuleCtx { json, $, html:'' }
    S->>E: evalList("@json:$.data.list", ruleSearch, ctx)
    loop 每个 JSON 数组元素
        E->>E: childCtx = { ...ctx, jsonNode: item, scope: null }
        E->>E: evalRule("@json:$.name", childCtx) 等
        E-->>S: Record~string,string~ row
    end
    S->>R: rowToSearchItem(row, src, url)
    R-->>S: BookSearchItem
    Note over S: 单源失败 catch→[]，仅影响该源
```

---

## 5. 技术决策拍板（明确选择 + 理由，对齐 Legado 官方习惯）

**D1 · `@json:` 路径语法** → **采用 Legado 官方 `$.xxx` JSONPath 风格子集**：支持 `$.a.b[0].c` 与 `$.a.b[0]["c"]`（根 `$`、点属性、数字下标、引号键）。**不支持** filter `[@.x==1]`、slice `[1:2]`、递归 `..`、通配 `*`。理由：覆盖搜索书源 99% 的取值路径；手写零依赖、可单测、不打进 bundle。

**D2 · body 占位符范围** → **必填 `@key`（关键词）**；**可选 `@page`（分页，当前搜索恒为 1）**；`@author`/`@name` 在 body 中同样映射为关键词（与 `buildSearchUrl` 的 `{{author}}`/`{{name}}` 一致，便于直接复用 Legado 原样 body）。理由：搜索阶段 cd-read 当前只发第 1 页（见 `legadoSearchBooks` 调用 `page=1`），`@page` 预留但值恒为 1，待搜索 UI 支持翻页后再生效，不影响本次。

**D3 · POST body 形态判定** → 未显式声明 `content-type` 时：**body 以 `{` 或 `[` 开头 → 判定为 `application/json`**（data 为 `JSON.parse(resolvedBody)` 得到的对象）；**否则 → `application/x-www-form-urlencoded`**（data 为替换占位符后的原始字符串，如 `keyword=xxx`）。显式 `content-type` 字段优先。理由：与 Legado 原生行为一致（body 为 JSON 字面量即 JSON，否则表单串）；`content-type` 随判定默认设置，调用方通过 `headers` 传入，fetcher 透传。

**D4 · `@json:` 与 `@js` 优先级/回退** → 列表级容器字符串以单一前缀开头，二者**互斥、容器前缀权威**：以 `@json:` 开头即走 JSON 分支（DOM 不存在）。**JSON 上下文内的字段若用 `@js:`**，因无 `document`/`scope` 会优雅降级为 `''`（`runJs` 已有空值守卫），不会抛错。理由：JSON 场景无 DOM，`@js` 本就无法执行，自然降级即可，无需复杂回退。

**D5 · RuleCtx JSON 树注入方式** → **最小侵入：`makeCtx` 保持不变，新增 `makeJsonCtx(json, url, baseUrl)`**，返回 `{ $: load(''), html: '', baseUrl, url, scope: null, doc: null, json }`。`$` 用空 cheerio 占位以满足既有类型（不传假 DOM）。理由：不破坏任何既有调用方；JSON 与 DOM 上下文通过 `json`/`scope` 双轨并存。

---

## 6. 任务列表（有序、含依赖、按实现顺序；粒度到可独立提交）

> 说明：本项目为**增量改造且无新增依赖**，故「首个任务=项目基础设施」的脚手架惯例不适用（无 package.json/vite.config 改动）。任务按模块分组、按依赖排序，共 5 个，其中 T03/T04/T05 为低优先级伴侣/可选。

### T01 — P0 核心：规则引擎 JSON 扩展 + POST 配置解析
- **源文件**：`src/lib/legadoRule.ts`、`src/lib/fetcher.ts`、`src/types/legado.ts`
- **改动要点**：
  1. `RuleCtx` 增加 `json?` / `jsonNode?` 字段；
  2. 新增 `makeJsonCtx(json, url, baseUrl)`；
  3. `evalRule` 改写 `@json:` 分支 → `evalJsonPath(path, ctx.jsonNode ?? ctx.json)` 返回 `String(val)`（未命中返回 `''`）；`@xpath:` 维持 `return ''`；`@js:` 在 JSON 上下文自然降级；
  4. `evalList` 改写列表级 `@json:` 分支 → 从 `ctx.json` 取数组，逐项 `childCtx={...ctx, jsonNode:item, scope:null}` 再迭代字段规则（跳过与列表选择器同值的字段键，避免重复导航）；`@js/@xpath` 列表级维持 `return []`；
  5. 新增 `evalJsonPath`（子集正则分词：`.key` / `[n]` / `["k"]` / `['k']`）；
  6. 新增 `parseLegadoPostSearch(searchUrl): PostSearchConfig | null`（抠出真实地址 + 解析 `,{...}` JSON：`method`/`body`/`charset`/`content-type`/`headers`）；
  7. 新增 `buildPostSearchData(cfg, keyword, page): { data, charset, contentType }`（按 D2/D3 替换占位符、定形态/类型）；
  8. `fetcher.ts` 的 `FetchOptions.data` 放宽 `Record<string,unknown> | string`；
  9. 更新 `legadoRule.ts` 文件头注释（移除「暂不支持 @json」表述）。
- **依赖**：无
- **优先级**：P0

### T02 — P0 执行层：legadoBookService 搜索流程改写（桥接 fetcher）
- **源文件**：`src/services/legadoBookService.ts`、`src/services/bookService.ts`（仅回归验证，不改）
- **改动要点**：
  1. `buildSearchUrl` 仅负责真实地址部分的 `{{key}}`/`{{page}}`/`{{author}}`/`{{name}}` 替换（POST 配置段已被 T01 的 `parseLegadoPostSearch` 剥离，不再误替换）；
  2. `legadoSearchBooks`：移除 `isLegadoPostSearch → return []` 的跳过逻辑；改为：`if (isLegadoPostSearch)` 走 T01 的 `parseLegadoPostSearch` + `buildPostSearchData` + `fetchHtml(POST)` + `makeJsonCtx` + `evalList(@json:)`；否则维持既有 GET/HTML 分支；
  3. `legadoFindAltSources`：同上改写；
  4. `rowToSearchItem` 不变；
  5. 验证 `bookService.ts` 路由（`legadoSearchBooks` 签名不变，单源失败 `catch→[]` 隔离机制保持）。
- **依赖**：T01
- **优先级**：P0

### T03 — P1 伴侣：legadoCodec `hasUnsupported` 检测细化（防误标"暂不支持"）
- **源文件**：`src/lib/legadoCodec.ts`
- **改动要点**：`allRules` 收集时区分阶段——`ruleSearch` 中的 `@json:` **不**再计入 `hasUnsupported`；仅 `@xpath:` 以及 `ruleBookInfo`/`ruleToc`/`ruleContent`/`ruleNextContentUrl` 中的 `@json:` 仍标记；`isLegadoPostSearch(searchUrl)` 为真不再影响 `hasUnsupported` 判定（POST 搜索属已支持）。
- **依赖**：T01（理解 `@json:` 已被搜索支持）
- **优先级**：P1（建议与 T01/T02 同 PR 合入，避免 JSON 搜索源仍显示"暂不支持"）

### T04 — P2 可选：源管理页 POST/JSON 类型徽标
- **源文件**：`src/pages/SourceManage.tsx`
- **改动要点**：基于 `isLegadoPostSearch(src.legado?.searchUrl)`（或 codec 产出的新标志位）在源卡片增加「POST/JSON」类型标识；与既有 `hasUnsupported` 徽标并存。
- **依赖**：T03
- **优先级**：P2

### T05 — P1/P2 可选：CORS 与失败语义策略（依赖待明确事项）
- **源文件**：`src/services/legadoBookService.ts`（日志/提示文案）、`src/pages/*`（如需要 UI 提示）
- **改动要点**：把"已跳过"语义改为"不支持的源类型 / 源解析失败"的友好日志（影响单源）；Web 端 POST 外部源被 CORS 拦截时给出提示/降级策略。
- **依赖**：T02 + 待明确事项 §8.2 决策
- **优先级**：P1（待产品确认策略后实施）

### 任务依赖图
```mermaid
graph TD
    T01[T01 P0 规则引擎JSON+POST解析] --> T02[T02 P0 执行层桥接]
    T01 --> T03[T03 P1 hasUnsupported细化]
    T03 --> T04[T04 P2 UI徽标]
    T02 --> T05[T05 P1 CORS/失败语义]
```

---

## 7. 依赖包列表

- **本次无新增第三方依赖**。JSONPath 子集为手写纯函数。
- *可选兜底（非本次）*：若后续 toc/content 需完整 JSONPath（filter/脚本），可引入 `jsonpath`（npm：`jsonpath@^1.1.1`）。引入前需评估 Web/H5 包体。

---

## 8. 共享知识（跨文件约定，供工程师直接消费）

1. **POST 配置解析函数归属**：`parseLegadoPostSearch` 与 `buildPostSearchData` 一律放在 `src/lib/legadoRule.ts`，与 `isLegadoPostSearch` 同模块（纯函数、可单测）。
2. **`@json:` 路径子集**：根 `$`；支持 `.key`、`[n]`、`["k"]`、`['k']`；**不支持** filter/slice/`..`/`*`。未命中路径 → 返回 `''`（不抛错）。
3. **`@json:` 与 `@js` 边界**：容器前缀唯一且权威；JSON 上下文无 DOM，字段级 `@js:` 优雅降级为 `''`。
4. **`content-type` 判定规则（D3）**：显式 `content-type` 优先；否则 body 以 `{`/`[` 开头 → `application/json`（data 为对象），否则 `application/x-www-form-urlencoded`（data 为已替换占位符的表单串）。
5. **占位符规范**：
   - URL 模板：`{{key}}`/`{{page}}`/`{{author}}`/`{{name}}`（既有，`buildSearchUrl`）；
   - POST body 模板：`@key`/`@page`（必填/可选），`@author`/`@name` 映射为关键词；
   - 搜索阶段 `page` 恒为 1。
6. **`FetchOptions.data` 形态约定**：JSON → `Record<string,unknown>`（对象）；表单 → `string`；`Content-Type` 由调用方通过 `headers` 传入，`fetcher` 透传（Web 端 `Content-Type` 不在禁止头名单，会生效）。
7. **`RuleCtx` 双轨**：DOM 用 `scope`/`$`；JSON 用 `json`/`jsonNode`；两轨独立。
8. **错误隔离（天然满足 P1-2）**：单源请求/解析失败 `catch → return []`，仅影响该源，其他源结果正常合并。
9. **向后兼容**：`makeCtx` / 既有 GET/HTML 搜索 / `evalRule` 的 CSS/正则/`@js` 分支均不动；`FetchOptions.data` 放宽类型对既有调用方无影响。

---

## 9. 待明确事项（需用户 / 主理人拍板，**不替用户决定**）

1. **范围（P1-1）**：本次是否一并覆盖 **toc/content 的 POST/JSON**？PRD 默认**只做搜索阶段跑通**。~~请主理人征求用户确认~~ **【已拍板：全链路】** 用户确认本次覆盖 `ruleSearch`/`ruleToc`/`ruleContent`/`ruleNextTocUrl`/`ruleNextContentUrl` 的 `@json:` 与 POST 桥接（见 §10）。`ruleBookInfo` 仍按暂不支持处理。
2. **CORS 策略（P1-3）**：Web/H5 端直连外部 POST 源可能被浏览器 CORS 拦截（原生 APP 经 CapacitorHttp 无碍）。~~是否依赖 WEB_CORS_PROXY / 是否 UI 提示~~ **【已拍板：仅保证原生 APP 可用】** 桌面/H5 受 CORS 限制不额外处理、不增加 UI 提示、不启用 `WEB_CORS_PROXY`。原 T05 降级为「可选日志措辞改动」（见 §10.5 / T05）。
3. **content-type 字段名对齐**：Legado 实际样本里 `content-type` 是写在 `,{...}` 顶层（带连字符）还是内联在 `headers` 对象？建议两种都兼容解析；若用户能提供具体样本可据此校准。→ 已在 T01 `parseLegadoPostSearch` 中按「顶层 `content-type` + `headers` 对象」双兼容解析，此条已闭合。
4. **搜索分页**：是否需在本次支持 POST body 中 `@page` 翻页？当前搜索 UI 只发第 1 页，建议本次仅 `@key` 必填、`@page` 预留（值恒 1），翻页待搜索 UI支持后扩展。

---

## 10. 全链路扩展修订（基于用户两项拍板：范围=全链路 / CORS=仅原生 APP）

> 本节省略推翻前文；前文 §0–§9 仍有效。本节仅把「URL 可能携带 `,{...}` POST 配置」「响应可能是 JSON」两点**泛化**到目录(toc)与正文(content)抓取链路，复用 §5 T01 已定的原语：`parseLegadoPostSearch` / `buildPostSearchData` / `makeJsonCtx` / `evalJsonPath` / `evalList(@json:)`。

### 10.1 通用抓取封装 `legadoFetch`（消除三处重复）

在 `src/services/legadoBookService.ts` 新增内部 helper，统一替换现有的 `fetchHtml(url, fetchOpts(src))` 直调：

```ts
interface LegadoFetchResult {
  text: string        // 原始响应文本
  isJson: boolean     // 响应是否可解析为 JSON
  json?: unknown      // 解析后的 JSON 树（isJson 为真时存在）
}

async function legadoFetch(rawUrl: string, source: SourceConfig, keyword = '', page = 1): Promise<LegadoFetchResult> {
  const post = isLegadoPostSearch(rawUrl) ? parseLegadoPostSearch(rawUrl) : null
  const url = buildSearchUrl(post ? post.url : rawUrl, keyword, page)  // 顺带处理 {{key}}/{{page}}/@js:
  const baseOpts = fetchOpts(source)
  const opts = post
    ? (() => {
        const { data, contentType, charset } = buildPostSearchData(post, keyword, page)
        return {
          ...baseOpts,
          method: 'POST' as const,
          data,
          charset: charset ?? baseOpts.charset,
          headers: { ...baseOpts.headers, ...(contentType ? { 'Content-Type': contentType } : {}) },
        }
      })()
    : baseOpts
  const text = await fetchHtml(url, opts)
  let json: unknown | undefined
  let isJson = false
  try { json = JSON.parse(text); isJson = true } catch { /* 非 JSON，走 DOM 分支 */ }
  return { text, isJson, json }
}
```

**它如何替换现有直调**：三处调用点把
`const html = await fetchHtml(url, fetchOpts(src)); const ctx = makeCtx(html, url, baseUrl)`
改为
`const res = await legadoFetch(url, src, keyword?, page?); const ctx = res.isJson ? makeJsonCtx(res.json, url, src.baseUrl) : makeCtx(res.text, url, src.baseUrl)`
——即「发请求 + 判断 JSON + 选上下文」三步合一，调用点只差 `keyword/page` 参数（搜索传、toc/content 不传即 '' / 1）。

### 10.2 目录(toc) JSON 化

`legadoGetCatalog` 改写要点（仍复用 `ruleToc` 字段集）：
- 用 `legadoFetch(url, source)` 抓取；`res.isJson` 时 `makeJsonCtx(res.json, ...)`，否则 `makeCtx`。
- `evalList(rule.chapterList, rule, ctx)`：`chapterList` 支持列表级 `@json:` 容器（如 `@json:$.data.list`），从 JSON 数组取章节（T01 已支持）。
- 字段 `chapterName` / `chapterUrl`：规则可为 `@json:`（如 `@json:$.name` / `@json:$.url`），`evalRule` 取叶子值；随后 `resolveUrl(r.chapterUrl || url, url)` 照旧。
- `rule.nextTocUrl`：已是 `evalRule(rule.nextTocUrl, ctx)`，`@json:` 天然支持（如 `@json:$.nextPage`）。
- 分页循环（`guard < 6`、`next ? resolveUrl(next, url) : ''`）逻辑不变。

### 10.3 正文(content) JSON 化

`legadoGetChapterContent` 改写要点（仍复用 `ruleContent`）：
- 用 `legadoFetch(url, source)` 抓取；`res.isJson` 时 `makeJsonCtx`，否则 `makeCtx`。
- `ruleContent` 三分支（替换现有两分支）：
  1. `@js:` 开头 → `part = evalRule(rule, ctx)`（既有，JSON 上下文下优雅降级为 `''`）；
  2. **`@json:` 开头（新增）→ `part = evalRule(rule, ctx)` 直接返回正文字符串，不再走 `getContentContainerHtml` / `legadoContentToRichText` 的 HTML 路径**；
  3. 其他（CSS 选择器）→ 既有 `getContentContainerHtml` + `legadoContentToRichText` HTML 路径。
- `rule.nextContentUrl`：已是 `evalRule(lg.ruleNextContentUrl, ctx)`，`@json:` 天然支持。
- 多页拼接 `text += (text ? '\n\n' : '') + part` 不变。

**JSON 正文 → cd-read 富文本的最小约定**（在 `evalRule` 的 `@json:` 分支内落地，不过度设计）：
- 取到的值 `val = evalJsonPath(path, root)`：
  - `string` → 原样返回（源已自带换行/段落）；
  - `number` → `String(val)`；
  - `Array` → `val.map(x => String(x)).join('\n\n')`（数组段落按空行拼接，对齐 `legadoContentToRichText` 的 `\n\n` 段落约定）；
  - `null` / `undefined` / `object` → `''`（非文本节点）。
- 多页 JSON 正文经外层 `\n\n` 拼接自然成章。

### 10.4 codec 放宽范围调整（T03 修订）

原 T03 仅放开 `ruleSearch` 的 `@json:`；现改为放开 **`ruleSearch` / `ruleToc` / `ruleContent` / `ruleNextTocUrl` / `ruleNextContentUrl`** 的 `@json:`，仅以下仍标记 `hasUnsupported`：
- 任意规则含 `@xpath:`；
- `ruleBookInfo` 中的 `@json:`（本轮回填未覆盖 `ruleBookInfo`）。

即 `legadoCodec.ts` 的 `allRules` 分类为：
- `supportedJsonPhases` = `ruleSearch` 值 + `ruleToc` 值 + `ruleContent` + `ruleNextTocUrl` + `ruleNextContentUrl` + `searchUrl`（searchUrl 仅含 `,{...}` POST 配置，非 `@json:`）；
- `unsupportedPhase` = `ruleBookInfo` 值；
- `hasUnsupported = allRules.some(r => r.startsWith('@xpath:')) || unsupportedPhase.some(r => r.startsWith('@json:'))`；
- `hasJs` 不变（任意 `@js:`）。
- `isLegadoPostSearch(searchUrl)` 为真不再影响 `hasUnsupported`。

### 10.5 任务列表重排（更新 T01–T05）

> 原 T01/T02 不变；新增 T02b（目录 JSON 化）、T02c（正文 JSON 化）；T03 放宽范围按 §10.4；T04 不变；T05 明确降级为「可选日志措辞改动」。

- **T01 — P0 核心：规则引擎 JSON 扩展 + POST 配置解析**（同 §6，不变）：`legadoRule.ts` / `fetcher.ts` / `types/legado.ts`。依赖：无。
- **T02 — P0 通用抓取封装 + 搜索桥接**：`legadoBookService.ts` 新增 `legadoFetch` helper，改写 `legadoSearchBooks` / `legadoFindAltSources` 走该 helper。`buildSearchUrl` 仍负责真实地址 `{{key}}`/`{{page}}` 替换（POST 配置段已由 `legadoFetch` 内 `parseLegadoPostSearch` 剥离）。依赖：T01。
- **T02b — P0 目录 JSON 化**：`legadoBookService.ts` `legadoGetCatalog` 改用 `legadoFetch` + `makeJsonCtx`；`chapterList`/`chapterName`/`chapterUrl`/`nextTocUrl` 支持 `@json:`。依赖：T02。
- **T02c — P0 正文 JSON 化**：`legadoBookService.ts` `legadoGetChapterContent` 改用 `legadoFetch` + `makeJsonCtx`；`ruleContent` 增加 `@json:` 分支（直出字符串）；`evalRule` 的 `@json:` 分支增加数组 `join('\n\n')` 约定；`nextContentUrl` 支持 `@json:`。依赖：T02（与 T02b 同文件，建议顺序在 T02b 之后以避免同文件改动冲突）。
- **T03 — P1 伴侣：codec `hasUnsupported` 放宽至全链路**（按 §10.4）：`legadoCodec.ts`。依赖：T01。建议与 T01/T02 同 PR 合入。
- **T04 — P2 可选：源管理页 POST/JSON 类型徽标**：`SourceManage.tsx`。依赖：T03。
- **T05 — P2 可选（降级）：日志措辞中性化**：`legadoBookService.ts` / `legadoRule.ts` 把"已跳过/暂不支持 POST/JSON 源"类日志改为中性表述（如"源类型不支持，已跳过"），**不做 UI 提示、不启用 `WEB_CORS_PROXY`**（遵循用户拍板）。依赖：T02。

#### 更新后的任务依赖图
```mermaid
graph TD
    T01[T01 P0 引擎原语] --> T02[T02 P0 通用抓取+搜索桥接]
    T02 --> T02b[T02b P0 目录JSON化]
    T02b --> T02c[T02c P0 正文JSON化]
    T01 --> T03[T03 P1 codec放宽全链路]
    T03 --> T04[T04 P2 UI徽标]
    T02 --> T05[T05 P2 日志措辞(降级)]
```

### 10.6 类图 / 时序图补丁

- **类图（`docs/class-diagram.mermaid`）**：在 `legadoBookService` 类新增 `legadoFetch(rawUrl, source, keyword?, page?)` 方法并返回 `LegadoFetchResult{text,isJson,json}`；`legadoGetCatalog`/`legadoGetChapterContent` 标注「复用 legadoFetch + makeJsonCtx」。详见该文件更新。
- **时序图（`docs/sequence-diagram.mermaid`）**：在搜索时序后追加「目录 JSON 抓取」与「正文 JSON 抓取」两段时序，均经 `legadoFetch` → `makeJsonCtx` → `evalList/@json:`。详见该文件更新。

---

（文档正文结束；类图/时序图原始 mermaid 见 `docs/class-diagram.mermaid`、`docs/sequence-diagram.mermaid`）
