# CD-Read 全项目优化 Backlog

> 生成日期：2026-11-07 · 三方只读评估 + 交叉验证勘误后的合并去重结果
> 参与：架构师高见远（技术/架构/性能）、产品经理许清楚（完整度/功能/UX）、QA 严过关（测试/质量/风险）
> **本轮未修改、创建（本文档除外）、删除任何项目源码文件**

## 0. 评估口径与总体结论

**命令取证（QA 实跑）**：`npm run test` 49 passed / 0 failed；`npm run typecheck` 0 错误；`npm run build` 0 错误（6439 modules，345.59 kB / gzip 113 kB）。

**但三条命令全绿 ≠ 项目健康**，原因有四：
1. `build` 不含 `test`，无 CI / pre-commit / lint，测试全靠手动记着跑；
2. `vite.config.ts:22` 把 `chunkSizeWarningLimit` 抬到 1500、`:21` `emptyOutDir:false`，告警是被配置压掉的；
3. 49 个用例只覆盖 Legado 搜索桥接 + 一组纯函数，目录/正文/换源/缓存/store/页面全在保护范围外；
4. 整套测试基建与近期全部核心迭代代码 **untracked**，HEAD 里连 `test` 脚本都没有。

**核心判断**：项目当前不是「缺功能」。21 屏骨架已落地，`design-spec-reader.md` 的组件契约 CSS 与数据类型大多也写好了；真正的欠账集中在五处——① 刚交付的 POST/JSON 全链路在**原生端疑似失效**（最后一处需真机验证）；② 工程资产未纳入版本控制；③ 假数据/假进度消耗「纯净可信」资产；④ **数据备份缺位**（唯一会永久损失用户资产的缺口）；⑤ 测试只保护了搜索这一段。

合并去重并纳入三方交叉验证勘误后：**P0 9 项、P1 七大簇约 34 项、P2 约 17 项、待用户拍板 8 项**。

> **三轮勘误已全部并入（这些修正改变了排期方向，务必先看）**
> 1. **「双主题不联动」不是缺陷**：`theme.css:154-158` 明确写「阅读页专用主题…独立于全局主题」，`useSettingStore.ts:6` 亦作说明，`data-theme`(App.tsx:38) 与 `data-reader-theme`(Reader.tsx:988/1061) 职责清晰，是**有意设计**。原 P0 条目撤销，拆为 A18a（`/settings` 死路由，P1）+ A18b（主题作用域说明，P2）。**不要做「强制联动」**。
> 2. **「检查更新失效」由「待核实」升级为已确认静态缺陷**，并补齐完整因果链（见簇 A）；主因是 `clearAllCache()` 漏 `catalogStore`，**不是 UI 入口不可达**。
> 3. **`/settings` 可达性二次更正**：「清空章节缓存」在「我的」Tab（`Mine.tsx:30-34`，由 `:151-157` 调用）**有可达等价入口**，所以「清缓存功能整体不可达」不成立；`/settings` 不可达的真实影响仅限全局主题网格、元数据缓存占用展示、版本/纯净宣言、书源跳转，以及 `ImportCloud.tsx:46` 指向它的死链 toast。
> 4. **搜索竞态必须同时改两个文件**：`Search.tsx` 与 `ImportSource.tsx` 归一化后 62 行逐行相同（约 37%），debounce 完全复制，只改一处会留一半缺陷。
> 5. **搜索去重不是从零做**：`findAltSources`(`bookService.ts:219-226`) 与 `legadoFindAltSources`(`:299-306`) 已有 `seen` Set，`normalizeTitle`(`utils.ts:50`) 已存在，只是主链漏用；「无排序」成因是 `Promise.all` 保序按书源配置顺序拼接，**不是竞态**。

---

## 1. P0 — 建议立即处理（9 项）

| # | 问题 | 来源 | 证据 | 影响 | 建议 | 工作量 |
|---|---|---|---|---|---|---|
| P0-1 | **原生端 POST 被降级成 GET，POST/JSON 全链路在 Android/iOS 疑似失效** | 架构 P0-1 | `src/lib/fetcher.ts:142,145,148` 构造 `nativeOpts` 含 `method:'POST'`，但 text 与 arraybuffer 两处一律调 `CapacitorHttp.get(...)`；Web 分支 `axiosFetch` 正确使用 `opts.method`。`package.json:20` 的 `@capacitor-community/http@1.4.1` 内嵌 capacitor 3.9.0，与主依赖 6.1.2 双版本并存 | 若 `Http.get` 忽略传入的 method，则刚交付的 POST/JSON 迭代在**主力交付端完全不可用**，而 Web 端正常，极易误判为「书源问题」。**插件实际行为需真机验证** | 原生分支按 method 分派 `CapacitorHttp.request({method,...})`，覆盖 text/arraybuffer；顺带迁移到 Capacitor 6 内置 `CapacitorHttp` 并移除旧插件；补平台分支单测（mock `Capacitor.getPlatform`） | 中 |
| P0-2 | **POST body 特殊字符退化（已复现源码 Bug）** | QA Q-04 | `src/lib/legadoRule.ts:313-326` 先对 `@key` 做纯文本替换再 `JSON.parse`，失败则 `data=resolved` 字符串，但 `contentType` 仍是 `application/json`。探针实测 `kw='a"b'` → 非法字符串；`kw='a\b'` → `\b` 被解析为退格符、关键词被篡改；表单分支 `kw=@key` 也不做 `encodeURIComponent` | 含引号/反斜杠/中文+`&` 的搜索词下 POST 源 4xx 或语义错乱，表现为「搜不到」 | 改为「先构造对象再 `JSON.stringify`」或对 keyword 做 JSON 转义；表单做 URL 编码；`JSON.parse` 失败时同步降级 contentType。**QA 路由判定：Engineer** | 小 |
| P0-3 | **全部近期迭代代码与测试基建未入库** | 架构 P0-4 = QA Q-01 | `git status` 77 个未提交文件：`src/lib/legadoRule.ts`、`legadoCodec.ts`、`legadoBookService.ts`、`src/types/legado.ts`、`src/__tests__/`、`vitest.config.ts`、`ReaderSettings.tsx`、`AGENTS.md`、`docs/` 等全 untracked；`git show HEAD:package.json` 无 `test` 脚本 | 无法回滚/协作/被 CI 校验，误 clean 即丢失；后续所有改动都建立在未入库资产上 | 分组提交（基建 / Legado 引擎 / 页面 / 文档）；`vr_full.log`(25KB)、`tmp/test-legado.cjs`(2.5MB) 加 `.gitignore` 并删除 | 小 |
| P0-4 | **回归门禁全缺** | QA Q-02 | `package.json:9` `build = tsc --noEmit && vite build` 不含 test；无 `.github` / `.husky` / `.git/hooks` / eslint / lint-staged；`ai-context/rules/testing.md:1` 仍写「暂无单测框架」、`AGENTS.md:38` 必过关卡不含 test | 改坏解析逻辑只要编译过就能提交 | 加 `verify: "npm run typecheck && npm run test && npm run build"`；加 GitHub Actions（node 22 + `npm ci` + `npm run verify`）；重写 testing.md | 中 |
| P0-5 | **冷启动订阅刷新未捕获 Promise rejection** | 架构 P0-3 | `src/App.tsx:45` `useSourceStore.getState().refreshSubscriptions()` 无 `.catch()`；`src/store/useSourceStore.ts:113-117` 全部订阅失败时 `throw` | H5 端受 CORS 限制订阅必失败 → 每次冷启动 unhandled rejection，用户无提示 | 启动路径加 `.catch()`；更彻底地让 `refreshSubscriptions` 返回 `{ok,failed,lastErr}` 结构化结果 | 小 |
| P0-6 | **`emptyOutDir:false` 使历史 chunk 全量打进 APK** | 架构 P0-2 | `vite.config.ts:19-21` 为规避本机 safe-delete bug 禁用清空；实测 `dist/assets` 8.3MB / 62 文件（20+ 历史 `index-*.js`），`android/app/src/main/assets/public` 6.9MB / `index-*.js` **17 个** | 「dist 残留无害」只对静态托管成立，对 `npx cap sync android` 不成立 → APK 虚胖约 6MB | 恢复 `emptyOutDir:true`；若 safe-delete bug 仍在，改用构建前脚本定向清理 `dist/assets`（勿用全局 rm 触发该 bug），写进 `BUILD-ANDROID.md` | 小 |
| P0-7 | **数据备份 / 恢复 / 迁移完全缺位** | 产品 B01 / 架构 补-3 | `storage.ts` 全文仅 localForage 三实例（`:98-106` `SqliteAdapter` 是未实现的预留接口）；全 src Grep「备份/恢复/导出/Blob/Filesystem」无业务命中；`BookDetail.tsx:299` 自己写「且不可恢复」；而 `readme.md:56` 承诺「永久本地保存」 | 换机/重装/清浏览器数据 → 书架、进度、书签、批注、书源配置、阅读数据**全丢** | 导出/导入单个 JSON 快照放「我的」。**红线：纯本地文件、不联网、不依赖后端** | 中 |
| P0-8 | **假数据 / 假进度 / 假按钮治理** | 产品 A01/A02/A16/A20/B03 | `ImportWifi.tsx:5-9,47-56` 写死 `192.168.1.100:8080` + 伪随机二维码 + 「传输中·62%」；`ImportCloud.tsx:6-10` 三个编造云盘 + 「选择」只弹 toast；`Bookshelf.tsx:274-282`「完成(N)」只 toast「已加入书架」且不退批量模式；`Search.tsx:17-18`、`ImportSource.tsx:19` 搜索历史硬编码 `['三体','庆余年','诡秘之主']` | 「零广告纯净」最值钱的是信任；**伪装成进行中的假进度比缺功能更伤** | 要么接真能力，要么显式标注「演示/暂未开放」，禁止伪装进行中；「完成」改为「取消选择」；搜索历史接本地 store | 小～中 |
| P0-9 | **破坏性操作普遍缺二次确认（与无备份叠加）** | 产品 B02 / 架构 补-3 | `confirm-mask` 仅 `BookDetail.tsx:295`、`SourceManage.tsx:389` 内联复制两处；无确认：批量删书 `Bookshelf.tsx:266-270`、`Marks.tsx:90,137`、`Reader.tsx:1581,1614` 删书签/批注、`Mine.tsx:30-34` 清缓存、`SourceManage.tsx:226-229` 删单源 | 无备份前提下误删即**永久丢失** | 抽统一 Confirm 组件覆盖全部删除/清空；建议与 P0-7 一起做 | 小 |

---

## 2. P1 — 七大簇（约 34 项，按主题归纳）

### 簇 A · 数据一致性与缓存（三方均提及，证据最硬，因果链已完整）

**追更/检查更新失效是已确认的静态缺陷，因果链为三处缺口**：
1. **不刷新**：`bookService.ts:160` 注释写「重新拉取目录」→ `:163-169` `checkBookUpdate` 直接调 `getCatalog` → `:87-88` 无条件短路 `if (cached && cached.length) return cached`，全程无 `force` 参数；`legadoCheckBookUpdate`(`legadoBookService.ts:242-248`) → `legadoGetCatalog:157-158` 同样短路。
2. **清缓存清不掉目录（主因）**：`storage.ts:94-96` `clearAllCache()` 只 `chapterStore.clear()`；`catalogStore` 全项目仅在 `storage.ts:71` 单本删书时被清 → **用户清缓存后目录缓存原封不动，短路依旧命中，追更永远「暂无更新」**。
3. **清了还给「成功」反馈（误导性最强）**：`Mine.tsx:30-34`（由可达的 `:151-157` 调用）与 `Settings.tsx:38-42` 在 `clearAllCache()` 后 toast「章节缓存已清空」，用户以为已自救，实际没解决。架构师最终勘误更正了最初「UI 不可达」的归因：**入口是可达的，清不掉才是根因**。
4. `storage.ts:86-92` `getCacheSize()` 只统计 chapterStore → `Mine.tsx:148` / `Settings.tsx:68` 显示的占用不含目录缓存，用户看不出异常。
- 修复仍是小改动：`getCatalog` 加 `force` / 拆 `fetchCatalog`、`clearAllCache` 清两库、`getCacheSize` 合计两库。
- 另：`bookService.ts:132` / `legadoBookService.ts:221` 空正文也 `setCachedChapter('')`，读取时 falsy 不命中 → 重复网络请求（QA Q-10 / 架构 P2-3）；9 个 persist store 全无 `version`/`migrate`/`partialize`；`removeCachedBook` 全表 `iterate` + 逐 key 删除，千章书 = 千次事务（QA Q-07）。

### 簇 B · 测试覆盖与质量门禁
- **核心主链零测试**：`legadoGetCatalog`、`legadoGetChapterContent`、`legadoFindAltSources`、`legadoCacheBook`、`legadoCheckBookUpdate`、`bookService` 引擎路由在 3 个测试文件中一次都没被 import（QA Q-03）。这与 `overview-post-json-source.md` 写的「全链路已验证 / 已知问题 0」不符。
- `tsconfig.json:28` exclude 测试文件，只用「不检查」换「0 错误」；内存 TS API 纳入后恰好 5 条 TS18048（`legadoBookService.test.ts:72/73/74/90/91`），改 `call[1] ?? {}` 一行即可修（QA Q-05 / 架构 P2-4）。**短期可接受、长期不该保留**。
- `evalRule` 的 `##regex` / `##regex##replace` / `++` / `@attr` / `srcset`、`legadoContentToRichText`、`getContentContainerHtml` 零用例；`scripts/test-legado.ts` 已有断言却不在自动化里（QA Q-06）。
- 页面/组件层 0 测试（18 pages + 10 components，~4000 行），无 jsdom / @testing-library；`Reader.tsx` 8 处 `eslint-disable exhaustive-deps` 但项目根本没装 ESLint（QA Q-09 / 架构 P1-7）。
- 第二套隐形测试体系：`scripts/test-*.ts` 6 个脚本共 68 条手写断言，`vite-node` 全 PASS，但不在 `npm run test`、不在 npm scripts、4 个 untracked（QA Q-12）；其中 `scripts/test-legado.ts:165` 断言「POST/JSON 被识别为暂不支持」与现状语义相反。
- 无覆盖率工具/阈值（`@vitest/coverage-v8` 未装）；弱断言（`cfg!.` / `toBeDefined`）；3 条 `console.warn` stderr 噪音未 spy（QA Q-13/Q-14）。
- 文档与验证事实脱节：`testing.md` 必过关卡无 test、交付概览「验证范围」需写实、PRD 原定 toc/content 为 P1 可选却已实现（QA Q-11）。

### 簇 C · 性能与可维护性
- `Reader.tsx` **1630 行**、约 50 个 state/ref；`:140-152` `useReaderStore()` 无 selector → 任何阅读设置变更触发整页含正文重渲染；`:1346` 全书搜索 onChange 无防抖；`:948-951` 全书搜索串行 await N 次 IndexedDB；翻页模式整章段落一次性渲染（架构 P1-7）。**拆 hooks 即可，不要整体重写**。
- 首屏 344KB、18 个页面全部静态 import、零路由级 code-split（架构 P1-8）。
- **搜索竞态（修复范围是双文件）**：`Search.tsx:32-52` 与 `ImportSource.tsx` 归一化后 62 行逐行相同（约 37%），两处 `runSearch` debounce 完全复制，均无请求序号 / 无 `.cancel()` / 无 cleanup / `catch { setError(true) }` 吞错；`SEARCH_HISTORY` 常量两页重复定义；`Search.tsx:150` key 含下标（架构 P1-3 / 补-4）。→ 抽 `useBookSearch` hook 一次性修掉竞态 + 吞错 + 重复，工作量由「小～中」调整为「中」；与 B05 合并搜索组件的结论一致，但**不要因此做整页重构**。
- `components.css` 2451 行、4 组重复选择器、≥20 处硬编码色值；`--text-quaternary` / `--color-primary-light` 是**幽灵令牌**（fallback 还不一致）；`theme.css` 四套主题定义被完整复制两遍（架构 P1-9）。
- `CatalogList.tsx:69` `pageSize` state 的 setter 从未调用、`:99-101` 空 useEffect、`:104` `rowData` 每次渲染新建对象 → 可见行全量重渲染（架构 P2-2）。

### 簇 D · 错误处理与诊断
- 静默吞错普遍：`Search.tsx:46-47`、`Reader.tsx:330,363-366,387-388`、`Bookshelf.tsx:56-58`；`fetcher.ts:88,117` 固定 15s 超时、无重试/无错误分类 → CORS / 规则写错 / 404 / 超时在 UI 上都是「没有找到相关书籍」（架构 P1-5 / QA Q-10）。
- `useSourceStore.ts:8` 直接 `import { toast } from '@/components/Toast'` 并在 action 内弹 toast → **状态层依赖视图层**，store 无法在 node 环境独立测试（架构 P1-4）。
- `BookDetail.tsx:101-111` 调试用 `console.info('[书源返回信息]…')` 打印完整源返回对象，属生产包残留（架构 P2-3）。
- **单源失败隔离做得好**（`bookService.ts:53-56,213-216`、`legadoBookService.ts:142-145,294-297` 的 try/catch + Promise.all）——这是当前健康部分，不要改坏。

### 簇 E · 安全（独立风险）
- `legadoRule.ts:67-68` 与 `legadoBookService.ts:38-39` 用 `new Function` 直接执行第三方书源的 `@js:` 规则；链路是 `App.tsx:42-46` 启动自动 `refreshSubscriptions()` → 拉远端 URL → 导入规则 → 规则被执行。可在 WebView 内以页面权限读写 localStorage/IndexedDB（书架、书签、批注）并发起网络请求，与「纯本地、不上传」隐私承诺有张力（推断：实际危害取决于书源可信度，但链路是通的）。`anyStub` 万能桩还让 `java.*` 静默返回空串，制造「成功」假象。
- 建议：默认禁用 `@js`，源管理页显著标注 + 需手动启用；或迁移到 Web Worker / 白名单 API。

### 簇 F · 产品一致性（原型契约子交互未接线）
- **重要前提纠正**：`overview-reader-iteration.md` / `overview-acceptance-2026-07-26.md` 声称 21 屏已交付，代码核实**属实**（`App.tsx:70-86` 路由全在、ImportCenter/ImportLocal/.../ReadingData/Marks/ReaderSettings 页面全在，`CatalogList` 甚至超出原型 §3.5）。**不能按「21 屏未实现」整屏排期**；真实差距是「UI 桩/假数据」「组件契约子交互未接线」「文档声称与代码不符」三类。
- 契约已就绪但 JSX 未用：`.tts-sentence.tts-active`（`reader.css:395`）、`.warn-bar-action`（`components.css:2195`）、`Annotation.type:'mint'`（`types/book.ts:86`）——**全项目 JSX 无引用**。
- 可直接排期：A03 粘贴链接解析预览、A04 解析纠错错误态+重试、A05 本地导入批量勾选/状态机（另修 `:47` 二次选择覆盖首批）、A08 TTS 上下段/音色 sheet/逐句高亮、A10 批注气泡查看/编辑/删除、A11 全书搜索加「先缓存全书」入口、A12 `.warn-bar` 补三处场景、A13 阅读数据看板时间维度/网格线/目标/趋势、A15 在线源筛选 chip、A19 无结果引导+`onRetry`、A20 搜索历史接本地 store。
- 一致性治理：B04 首次使用引导（首启即「未启用任何小说源」）、B05 两个搜索入口割裂（见簇 C 双文件重复）、B07 书源健康检查/排序（`:328-335`「刷新该订阅」实际刷新全部）、B08 空态统一到 `StateView`、B10 阅读时长口径（无 `visibilitychange`，后台锁屏全计入）、B12 缓存全书失败无部分成功提示、B14 中文数字口径不一（`Mine.tsx:37` 与 `ReadingData.tsx:38-40` 判定不同）。
- **A18b（P2，UX 可解释性）**：双主题分离是有意设计，不做联动；两处 UI 都叫「主题」却无作用域说明 → 标注作用域 + 提供「同时应用到全局」一键选项即可。
- `index.html:17-25` FOUC 脚本读同步 localStorage，但 `useSettingStore` 用异步 `localForageStorage`，`App.tsx:37-39` 首屏 effect 用默认 `'light'` 覆盖 `data-theme` → 非 light 主题冷启动存在白闪竞态（架构 P1-2），需真机截帧确认，**与 A18 无关**。

### 簇 G · 可达性与信息架构（交叉验证新增）
- **A18a（P1）`/settings` 是死路由**：`App.tsx:74` 是 `/settings` 在全 src 的唯一出现，无任何 `navigate`/`to`/`href` 入口 → 全局主题网格（`Settings.tsx:48-64`）、元数据缓存占用展示、版本/纯净宣言、书源管理跳转全部不可达；`ImportCloud.tsx:46` toast「去 App 设置中绑定」指向死链。**范围限定**：「清空章节缓存」在「我的」Tab 有可达等价入口，不属于此项。建议给 `/settings` 加入口或把独有项并入 `Mine.tsx`，并改掉误导 toast（成本低、让整页设置从「存在」变「可用」）。
- B09 导航层级不一致：`ImportCenter.tsx:36`、`Marks.tsx:50` 的 AppBar 无返回入口（二级页只能靠系统返回键）；`SourceManage.tsx:150` 是底部 Tab 一级页却 `showBack`；术语「书源」(`ImportLink.tsx:116`) vs Tab「源管理」；`Search.tsx:120`「推荐结果」误标。
- B13 影视 Tab 只有空态（`Video.tsx:1-19`），且 `SourceManage.tsx:189-193` 允许启用 video 源但 `searchBooks` 只过滤 novel。**注意：两份原型的 `#view-movie` 都只是「即将上线」空态，原型并未设计影视功能，不属于实现欠账**，须先做产品定位决策（见 §4）。

---

## 3. P2 / 可选增强

- **B06 搜索主链漏用去重、无相关度排序（口径已修订）**：`bookService.ts:66-77` 直接 `[...cssRes,...legadoRes]`、`legadoBookService.ts:147` 直接 `.flat()`；但 `findAltSources`(`bookService.ts:219-226`) 与 `legadoFindAltSources`(`:299-306`) **已有 `seen` Set**，`normalizeTitle`(`utils.ts:50`) 也已存在 → **去重不是从零做，只是主链漏用，成本下调、可直接排期**。另「无排序」成因是 `Promise.all` 保序、按书源配置顺序拼接，未按相关度/源质量排序，**不是竞态**。仍需拍板的只有「同书合并还是按源分组」这一条产品规则。
- **Legado 子集边界**（架构 P2-1 = QA Q-16）：`@xpath`、JSONPath filter/slice/递归 `..`/通配 `*`、列表级 `@js`、`ruleBookInfo` 的 `@json`、`@page` 恒 1（搜索无加载更多）均已在代码里明文记录，**不是隐蔽 bug**。低成本高收益：把 `hasUnsupported` 徽标细化为「命中了哪些不支持语法」、搜索结果提示「N 个源因规则不支持被跳过」。**POST/JSON 主链路已完成，此项是留白补齐，不要重复立项**。
- 列表虚拟化：书架/搜索结果全量 map；`react-window` 目前仅用于 `CatalogList`（做得好）。典型几十本时影响可忽略，超阈值（如 100 项）再动（架构 P2-2）。
- 类型工程收尾：新增 `tsconfig.test.json` 接 `typecheck:test`；用守卫函数收窄 `SourceConfig` 的 legado 分支以消除散落的 `!`（全 src 约 46 处 `as`，41 处集中在 Legado 三件套）；`src/types/index.ts` 补导出 `./legado`（架构 P2-4 / QA Q-15）。**注意：strict:true、无 any 裸奔、业务数据均有类型约束，整体健康，此项仅收尾**。
- 构建门禁细节：`chunkSizeWarningLimit:1500` + `emptyOutDir:false` 掩盖体积增长与 dist 陈旧资源（QA Q-17）。
- 清理类：`vr_full.log`、`tmp/test-legado.cjs`、`scripts/test-*` 与正式 vitest 并存、误导性「完成」按钮、空缓存写入、`removeCachedBook` 全表扫描（架构 P2-3）。
- **红线内新机会**（产品 B15–B19）：书架分组/书单/置顶/排序、阅读目标/计划、阅读数据导出图片或 CSV、书签批注导出 Markdown、书源导入失败逐项可解释。均纯本地、不碰红线。
- **iOS 工程缺位**（B20）：根目录仅 `android/`，`readme.md:4,94` 承诺安卓/iOS。

---

## 4. 待用户拍板（8 项，需新做产品决策，不建议直接排期）

1. **影视 Tab 定位**：保留空态占位 / 从底部 Tab 下线 / 只做本地视频播放 / 做完整在线影视聚合。原型无设计，不属于实现欠账；在线聚合需抓外站但不嵌套网页，是否接受需确认。
2. **云盘通道存废**：现为假 UI，第三方 OAuth/API 与「纯本地、不依赖后端」红线直接冲突；建议下线或改为系统文件选择器。
3. **WiFi 传书是否投真能力**：需设备内本地 HTTP 服务（原生插件，纯局域网、红线内）；过渡方案必须去掉假进度。
4. **数据备份形态**：导出 JSON 快照 / 逐项导出 / 是否加密 / 恢复是覆盖式还是合并式。
5. **搜索结果规则**：同书合并（点开选源）还是按源分组；是否按匹配度/源健康度排序（**基础去重复用已有 `seen` Set，可直接做，不需等此决策**）。
6. **PDF / azw3 是否纳入**：原型文案提到 PDF 且明确给出 `.azw` 不支持态；PDF 前端解析需新依赖。
7. **阅读统计口径**：页面停留时长 → 前台活跃时长（`visibilitychange` + 交互心跳）；预测公式是否允许自定义。
8. **iOS 是否纳入交付**；**书源健康检查**是否做「单源测试」及失效源自动降权（会改动用户已启用状态）。

---

## 5. 建议的第一批动作（投入产出比排序）

1. **先实测一条再动手**：真机验证 `CapacitorHttp.get` 传 `method:'POST'` 是否生效（P0-1 全链条唯一未闭合的推断）。若为否，修 `fetcher` 原生分派（**只改 fetcher，不要把规则引擎揉进来**）；同时修 P0-2 `buildPostSearchData` 特殊字符、P0-5 启动订阅刷新加 `.catch()`。
2. **归档与门禁**：P0-3 一次性分组提交（**先做完再改代码**）；P0-4 加 `verify` 脚本 + CI；顺手用 `call[1] ?? {}` 修掉 5 条 TS18048 并删除 `tsconfig` 的 exclude。
3. **去伪装**：P0-8 四项（WiFi 假进度 / 云盘 / 完成按钮 / 搜索历史）；并入 A18a 给 `/settings` 加入口并改掉 ImportCloud 死链 toast，成本低、让整页设置从「存在」变「可用」。
4. **用户资产安全**：P0-7 备份导出 + P0-9 统一确认弹窗（建议一起做）。
5. **包体**：P0-6 恢复 `emptyOutDir` 并清理 `android/assets/public` 已同步的 17 个历史 chunk。
6. 之后再按簇 A（缓存一致性三处缺口）→ 簇 B（补测目录/正文/换源主链）→ 簇 C（抽 `useBookSearch`）→ 簇 F（契约接线）分批推进。

**明确不要做的**：不要做「双主题强制联动」（是有意设计）；不要因 `Reader.tsx` 1630 行做整体重写（拆 hooks 即可）；不要重做 21 屏；不要再把 Legado 规则引擎与网络层揉在一起；不要把 Legado 子集边界重复立项。

---

## 6. 三方共识、分歧收敛与待核实

**共识（三方独立命中，可信度最高）**
- 工程卫生：核心代码与测试基建未入库（架构 P0-4 / QA Q-01）、回归门禁全缺（QA Q-02）。
- 缓存一致性：目录缓存命中即返回导致追更失效、`clearAllCache()` 漏 catalogStore（架构 P1-1 / QA Q-08 / 产品 B11），且清缓存后仍 toast 成功（架构与产品共同补充）。
- 假数据：WiFi/云盘/完成按钮/搜索历史（产品 A01/A02/A16/A20 / QA 侧文档脱节 Q-11）。
- 测试只覆盖了搜索桥接，主链其余段零保护（QA Q-03 / 架构侧 Legado 四层评价中亦指出需补）。

**分歧收敛记录（交叉验证的价值所在）**
| 原分歧 | 收敛结论 |
|---|---|
| 「21 屏未实现」 | **被产品经理证伪**：路由与页面都在，差距是「UI 桩 + 子交互未接线 + 文档不符」。推翻按整屏排期的思路。 |
| 双主题不联动是 P0 缺陷？ | **撤销**。三方核实 `theme.css:154-158` 后确认是有意设计，拆为 A18a(P1 可达性) / A18b(P2 作用域说明)。避免了做错方向的「强制联动」。 |
| 检查更新是否真失效？ | **升级为已确认静态缺陷**，产品侧撤回「待核实」标签，架构侧补出三处缺口的完整因果链。 |
| 清缓存入口不可达？ | **归因更正**：「我的」Tab 有可达等价入口；真正问题是 `clearAllCache()` 漏 catalogStore，且清完仍提示成功。 |
| 原生 POST 是否真的失效？ | **仍为推断，唯一需实测项**。代码事实是「用 `.get()` 但传入 `method:'POST'` 与 `data`」，插件是否按此生效必须真机验证，不宜仅凭静态审查下结论。 |

**待核实（未取得运行时证据）**
- `CapacitorHttp.get` 传 `method:'POST'` 的实际行为（**本次最该先实测**）；`@js` 是否以其他非 class 方式实现句高亮；四主题真机冷启动是否有肉眼闪烁；`legadoFindAltSources` 换源候选刷新与缓存失效策略；Android 真机、iOS（工程尚未生成）。

**当前架构最健康、最不该动的部分**（架构师结论，QA 侧印证）
- Legado 四层切分：`legadoRule.ts`（纯规则求值、零运行时依赖、可单测）、`legadoCodec.ts`（导入转换 + hasUnsupported）、`legadoBookService.ts`（抓取编排 + 单源失败隔离）、`fetcher.ts`（平台自适应传输）。
- `storage.ts` 的 kv/chapters/catalog 三实例分层 + `SqliteAdapter` 扩展点（**注意：分层健康 ≠ 备份可用**）；`bookService` 双引擎路由与 `Promise.all` 单源隔离；`CatalogList` 的虚拟化与稳定 `itemKey`。

---

## 7. UI 呈现层专项（2026-11-22 追加）

> 用户追问「UI 上还有哪些需要优化的」。架构师（技术呈现层）+ 产品经理（视觉与交互层）各做一次专项只读评审，主理人合并去重并抽查源码复核。
> **不重复** §2/§3 已报条目（components.css 体积/4 组重复选择器/幽灵令牌主项、空态未统一到 StateView、`/settings` 死路由、A 系列与 B 系列）。
> UI 层**无 P0**：以下均为呈现层瑕疵，不阻断功能、不危及数据。

### 7.0 先纠正一个印象：令牌执行力比想象中好

| 维度 | 令牌使用 | 硬编码 | 落地率 |
|---|---|---|---|
| 颜色 | 705 次 `var()` | 41 处（约 12 处属合理） | ~94% |
| 动效 | 103 次（duration 54 + ease 49） | 6 处 | ~95% |
| 字号 | 59 次 | 40 处 / 9 种取值（5 种越界） | ~60% |
| 圆角 | 38 次 | 40 处 / 10 种取值 | ~49% |
| 间距 | 56 次 | 212 行纯 px | ~21% |

**结论：问题集中在「间距 21% → 圆角 49% → 字号 60%」这条递减链**，颜色与动效不是重灾区。这点很关键——不要因为「硬编码多」就去做全站样式重写。工作量口径：S(<0.5d) / M(0.5-1d) / L(>1d)。

### 7.1 第一档 · 几行 CSS 立刻见效（建议先做）

| 编号 | 问题 | 证据 | 用户看到什么 | 改法 | 量 |
|---|---|---|---|---|---|
| U-01 | **`--color-warn` 拼写错误**（令牌实为 `--color-warning`） | `SourceManage.tsx:204-205` vs `theme.css:25` | 「部分规则暂不支持」标签落到默认蓝，与旁边 Legado/POST 蓝标分不清 | 改 1 行 | S |
| U-02 | **暗色下「移出书架」按下闪亮粉块** | `components.css:1349` `background:#fef2f2`（另 `:1344-1345` 两个 fallback 与令牌值也不一致） | `#0E0E10` 暗底上突然一大块极浅粉，最明显的破主题现象 | 改 `color-mix(in srgb, var(--color-error) 18%, var(--bg-card))` 或新增 `--color-error-soft-active` 四主题映射 | S |
| U-03 | **`--bg-hover` 未定义且无 fallback** | `components.css:828` `background:var(--bg-hover)` | 搜索框清除按钮**按下完全没有背景反馈** | 补四主题定义，或直接改 `var(--bg-base)` | S |
| U-04 | **热力图未读格与卡片同色** | `theme.css:82` `--heat-0: var(--bg-card)`；`ReadingData.tsx:159` 容器本身即 `.card` | 35 格里大部分看不见，像「缺了一块」 | `--heat-0` 改 `--divider` 或 `--bg-base` | S |
| U-05 | **骨架屏 CSS 写好了却全项目零引用** | `components.css:1556-1576` `.shimmer/.sk-line/.sk-block` + `global.css:141-158`；全 tsx 无引用；`readme.md:37` 明确要求「渐变流光加载，替代传统转圈」 | 首屏/详情/搜索全是小白圈——「业余感」最大来源 | 书卡网格、列表、详情三处加载态改骨架屏（样式现成、零风险） | S |
| U-06 | **`--text-tertiary` 四主题对比度全线不达标**（实测 light 2.85 / frost 2.61 / sepia 3.42 / dark 3.78，AA 需 4.5） | `theme.css:33/112/127/141`；对照 `--text-secondary` 全部 5.27-6.85 达标 | 章节序号、字数、时间、`tag-neutral` 用的就是这档 →「灰字太淡」 | 只上调 tertiary 一档（如 light `#767676`、frost `#6F7073`、sepia `#6E6555`、dark `#8A8A8A`），**需与产品确认后改 4 个值** | S |
| ~~U-07~~ | ~~dark 下卡片与背景糊成一片~~ | **❌ 已撤销（2026-11-22 主理人实测证伪）**：`.card` 除 `background: var(--bg-card)` 外还有 `border: 1px solid var(--divider)`（`components.css:547-553`）；暗色下 `#2C2C30` 边框 vs `#0E0E10` 底对比度 1.43，Edge 无头截图实测卡片边界**清晰可辨**。且 `#1A1A1D → #1C1C20` 只有 1.15 倍亮度差（肉眼不可见），同时偏离 `design-tokens.md:95-106` 锁定的暗色令牌 | 无缺陷，**不要改** | 不改 | — |

### 7.2 第二档 · 交互与状态反馈

| 编号 | 问题 | 证据 | 用户看到什么 | 改法 | 量 |
|---|---|---|---|---|---|
| U-08 | 错误态无可操作按钮（视觉死路） | `BookDetail.tsx:163` `<StateView type="error">` 未传 `onRetry`，组件本身支持（`StateView.tsx:46-50`） | 目录加载失败后页面上没有任何可点的东西 | 补 `onRetry`，错误态统一「图标+原因+重试」 | S |
| U-09 | 「检查更新」无 loading、可重复点 | `Bookshelf.tsx:155-161` 无 `disabled`/loading；`:41-62` 串行遍历所有在线书 | 书多时数秒无反应 → 用户反复点 | 图标转 + disabled + 进度文案 | S |
| U-10 | `.sheet` 无 `max-height` 与内部滚动 | `components.css:975-990`；仅 `SourceSwitchSheet.tsx:61` 单独 inline 设 72vh | 源配置 sheet（textarea 280px）在小屏被裁且不能滚 | `max-height:85vh; overflow-y:auto` | S |
| U-11 | **sheet 遮罩只盖内容区，底部 Tab 不被遮且仍可点** | `.sheet`/`.sheet-mask` 是 `position:absolute`（`components.css:962-990`）挂在 `.page`；而 `.confirm-mask` 是 `fixed;inset:0`（`:2388`） | 弹层时 Tab 亮着、可点走，遮罩「半张」，层次断裂 | sheet 体系与 confirm 统一为 fixed 全屏 | M |
| U-12 | **热区 <44×44 共 14 处** | `.icon-btn` 38（`:65-67`，全站顶栏）、`.search-clear` 26（`:811`）、`.stepper` 32（`:1040`，字号加减）、`.detail-chip` 32（`:1290`）、`.switch` 26（`:396`）、`.tts-btn` 38、`.btn-sm`≈35、catalog 系列 20-32（`reader.css:515-578,694-736`） | 拇指点不准、误触，iOS 体感最明显 | `.icon-btn`→44；其余用透明 padding 扩热区 | M |
| U-13 | 7 处空态只有一行灰字 | `Search.tsx:128`、`ImportSource.tsx:128`、`Marks.tsx:69,102`、`Reader.tsx:1394,1564,1594`、`ReadingData.tsx:188` | 有的空态像成品、有的像占位 | 统一 `.empty-state`（图标+标题+副文案+引导按钮） | M |
| U-14 | 最寒酸的 3 个状态 | `ReadingData.tsx:188` 连 `empty-hint` 都没用；`Reader.tsx:1564/1594` 抽屉一行灰字；`Reader.tsx:1394`/`ImportSource.tsx:128` 纯文本无引导 | 首次进「阅读数据」像加载失败 | 并入 U-13 | S |

### 7.3 第三档 · 规范收口（基本无视觉变更，但决定后续可维护性）

| 编号 | 问题 | 证据 | 影响 | 改法 | 量 |
|---|---|---|---|---|---|
| U-15 | **令牌文档与实现整体脱节**：design-tokens.md 68 个 vs theme.css 67 个，**交集仅 33**；文档 35 个 CSS 不存在（整套 `--font-size-*`/`--space-1..10`/`--radius-card/button/tag` 等）、实现 33 个文档未登记（`--fs-*`/`--space-xs`/`--radius-sm/md/lg/xl`/`--reader-*`/`--heat-*`） | `design-tokens.md:140-199,279-354` vs `theme.css:37-87` | 无直接视觉错误，但「按文档改样式」必然找不到变量，铁律 3 在命名层已失效 | **以实现为准回写文档**（改动小），再补 CI 校验 `var(--*)` 是否都有定义 | M |
| U-16 | **同名令牌在文档与实现中取值不同** 4 个：`--duration-base` 200 vs 240ms；`--ease-out` 两种曲线；`--shadow-card` 有值 vs `none`；`--shadow-card-hover` 不同 | `design-tokens.md:196-198,371-375` vs `theme.css:67-73`；且 `components.css:938` 已硬编码**文档版** ease-out | 同一「卡片/快动效」跨页观感不一致 | 以实现为准更新文档（改 `--ease-out` 会影响全站 49 处缓动，需视觉回归） | S |
| U-17 | 死令牌 7 个 + `:disabled` 无统一规则 | 零引用：`--color-cream`/`--color-fog-border`/`--color-primary-disabled`/`--color-success-soft`/`--fw-regular`/`--lh-relaxed`/`--space-2xl`；而 7 处 `:disabled` 全用 opacity | 禁用按钮四主题表现不一（有的 0.5 透明、有的只变文字色），用户误以为可点 | 删或启用死令牌；`:disabled` 收敛为统一规则 | S |
| U-18 | 字号落地 60%，**5 种取值不在令牌刻度** | 10/11/14/16/18px 越界（`--fs-*` 仅 28/20/17/15/13/12 六档）；12px×10、11px×8 最多 | 11-12px 小字叠加灰字 =「小又浅」；用户调字号时这些不跟随 | 补 `--fs-xs`(11)/`--fs-md`(14) 或归并到最近档 | M |
| U-19 | 圆角 49%、间距 21% | 圆角 10 种取值（999px×26、6/3/4/14px 等）；间距 212 行纯 px | 同层级元素圆角不齐（`.panel` 18px vs `.sheet` 24px）；留白节奏不一 | 补 `--radius-pill/xs`；4/8/12/16 批量替换为令牌 | M~L |
| U-20 | 图标 size 无栅格规范，**14 种尺寸** | 20×41、18×34、22×18、16×14…含 13/15/23 等**非 4px 倍数**；`design-tokens.md:217` 只给 `size=24` 示例、无 icon-size 令牌 | 同位置图标视觉重量不一，无法整体微调 | 定 12/16/20/24 四档并约束 4px 栅格（40/32 保留为插画例外） | M |
| U-21 | 死样式块约 135 行 | `components.css:54-84`（兼容旧 AppBar）、`:459-489`（旧 `.list-row`）、`:1482-1517`、`:1518-1554`（均标「保留兼容」） | 体积与误用风险 | grep 确认无 tsx 引用后整块删除 | S |

### 7.4 第四档 · 适配与可访问性（硬伤，评审会扣分）

| 编号 | 问题 | 证据 | 影响 | 改法 | 量 |
|---|---|---|---|---|---|
| U-22 | **全站仅 1 个 `@media`，无横屏/断点适配** | 唯一 `@media` 在 `components.css:507`（`hover:hover`）；`reader.css`/`global.css` 零；`CatalogList` 固定 `height` 默认 460 | 横屏/平板布局直接拉伸溢出；横屏目录弹层占不满 | 补 `@media (orientation:landscape)` 与最小断点；固定高改 `min(460px,60vh)` | M |
| U-23 | **无 `prefers-reduced-motion`，却有无限循环动画** | 全站 0 处；`components.css:321` spinner 0.8s infinite、`:1564` shimmer 1.3s、`global.css:149` 1.4s | 开「减弱动态效果」的用户完全无效；前庭敏感用户被持续干扰 | 一条 reduce 媒体查询（**全项目唯一正当的 `!important`**） | S |
| U-24 | **无 `:focus-visible`** | 全站 0 处，且 `global.css:9` 消除 tap-highlight、多处 `outline:none` | 键盘/读屏用户看不到焦点在哪 | 补统一焦点描边（走 `--color-primary`） | S |
| U-25 | aria-label 覆盖不足 | 130 个 `<button>`，`aria-label` 共 53 处（按标签行计 25 处）≈41% | 读屏用户不知道图标按钮干什么 | `.icon-btn` 统一补 `aria-label` | M |
| U-26 | iOS 输入框 15px 触发自动缩放 | `.field-input` 15px（`components.css:2323`）、`.search-box input` 15px（`:791-800`） | iPhone 点输入框页面放大跳动 | 字号 ≥16px | S |
| U-27 | 原生控件裸奔 | `.reader-select`（`reader.css:476-492`）无 `appearance:none`/自绘箭头 | 音色下拉是系统原生灰底样式，与全站断裂 | `appearance:none` + 自绘箭头 | S |
| U-28 | `::selection` 未定义 | 全项目 0 处；阅读页可划词（`Reader.tsx:800-803`） | 暗色/护眼下选词突然跳系统亮蓝 | 定义 `::selection` 用 primary-soft/primary | S |

### 7.5 其他打磨（按需）

| 编号 | 问题 | 证据 | 量 |
|---|---|---|---|
| U-29 | 导入中心通道卡文字区仅 47.5px（375px 屏），标题必然折行、6 卡高度参差 | `.channel-grid` 两列（`components.css:2054-2101`）+ `.card` 16px padding + 44px 图标 + 18px 箭头；`ImportCenter.tsx:55-72` | M |
| U-30 | 书架顶栏 4 控件 + 页内又有搜索框 = 同页两个搜索入口；「选择」用**无定义**的 `.btn-text`（仅 `Bookshelf.tsx:163` 引用，CSS 零定义） | `Bookshelf.tsx:138-168`、`components.css:65-79` | S |
| U-31 | 卡片内边距同页 4 种（0 / 4 / 12 / 16px） | `.card` 16（`:547-553`）vs `.list-item` `14px 4px`（`:491-503`）；`Mine.tsx:77,98,165`、`Settings.tsx:49,67,78`、`ReaderSettings.tsx:57,131,170,222` 各用不同 inline padding | S |
| U-32 | 护眼(sepia)主题 `--color-primary-soft` 仍是冷蓝 `#EAF1FF` | `theme.css:129`（全局）/`:217`（阅读）；被 `.hl-primary`、`.toc-progress`、`.stat-ic`、`.channel-ic`、`.tts-sentence.tts-active` 大量使用 | S |
| U-33 | 进度条三处三种粗细（3/3/2px），spec 要求 4px | `components.css:289-295`、`reader.css:230-243`、`:264-277`；design-spec §2.6/§5 | S |
| U-34 | `.tag` 系列对比度不足（mint on mint-soft 仅 2.15:1，warning-soft 底 2.00:1） | `components.css:643-657` | S |
| U-35 | 阅读器左右 56px 翻页区与 iOS 边缘右滑返回冲突 | `reader.css:199-211`；`/read/:id` 后退即退出阅读 | S |
| U-36 | 批量操作条盖住最后一行书卡 | `.batch-actions` absolute bottom（`components.css:2248-2260`）+ `.page-body` 底部 padding 仅 24 | S |
| U-37 | 极端文本溢出：`.tag` 无 max-width/nowrap；`.stat-num` 28px 无 overflow（「100h 20m」在 2 列卡 133px 内溢出） | `components.css:643-662`、`:1913-1922`；`ImportSource.tsx:145`、`ReadingData.tsx:86` | S |
| U-38 | 主题浮层无退出动画（`display:none→block`） | `components.css:1121-1137` | S |
| U-39 | 分段控件选中态与 spec 不符（浅底蓝字 vs spec 实底 primary+白字） | `components.css:903-919` vs design-spec §3.17 | S |
| U-40 | 三处遮罩未复用令牌且取值不同 | `.mask` 用 `var(--mask-bg)`；`.sheet-mask` 硬编码 `rgba(15,16,20,.4)`（`:965`）；`.confirm-mask` 硬编码 `rgba(17,24,39,.4)`（`:2391`，偏蓝） | S |

### 7.6 健康资产与「看似违规、其实合理」清单（不要动）

**做得好的部分**（历次迭代积累的正确资产）：
- **书架的长文本治理全场最规范**：`.book-card-wrap{min-width:0}` + 书名/作者/最新章 `nowrap+ellipsis`、封面书名 `line-clamp:2`（`components.css:141-276`）→ 超长书名/作者/方图竖图混杂都不崩。
- **`CatalogList` 超出原型设计**：区间 Tab + 区间内搜索 + 虚拟滚动 + 已读/上次/当前三态（`CatalogList.tsx:111-271`）。
- **safe-area 13 处齐全**：底部 Tab、sheet、panel、阅读器四边、App 外壳（`components.css:91/937/983/1608/2256`、`reader.css:31/39/94/176/261/685`、`global.css:71/74`）。
- **图标 stroke 99% 一致**：135 处 `stroke={1.5}`，仅 2 处刻意偏离（`CatalogList.tsx:203` 空态 1、`Bookshelf.tsx:252` 勾选 2）；**无 inline SVG、无 emoji 当图标**。
- **选择器健康**：`!important` **0 处**、≥4 层后代选择器 **0 个** → 主题覆盖没有权重战争。
- **基础语义没走偏**：`Toast` 带 `role=status aria-live`、`Switch` 带 `role=switch aria-checked`、图片有 `alt`；`.tap` 统一 scale .96、无厚重阴影（Anti-Slop 达标）。

**「看似硬编码、其实有意为之」——做「消灭硬编码」时千万别替换**：主题预览色块（`.sw-light/frost/sepia/dark` `components.css:1106-1117`，必须固定展示四主题代表色）、开关圆点（`.switch-knob:418`）、阅读亮度遮罩（`reader.css:217`）、深底/主色上的白字与封面渐变（`:221/390/597/727/885/1655/2085/2235/2349`、`:199/236/238`）。建议只加 `/* intentional */` 注释，不替换。

### 7.7 两份报告的分歧与共识

- **共识**：① 骨架屏（样式已就绪、零引用，两份报告都指向它是「业余感」主来源）；② 令牌/一致性需要收口，但**不是**全站重写；③ 空态与反馈的视觉质量参差。
- **分歧**：产品经理认为最该修的是「卡片内边距 4 种」；架构师认为最该修的是「三处破主题」（`--bg-hover` 无反馈 / 暗色亮粉 / 遮罩不一）。两者不冲突——**都是 S 工作量，可合并为同一批**。
- **重要提醒**：U-06（对比度）与 U-18（字号越界）应**成对修**，单修其一效果打折——「小又浅」是叠加问题。
- **U-06 属设计规范决策**：上调 tertiary 会改变全站「辅助文字」的观感，建议先与产品确认 4 个目标值再改。

**如果只做 3 件事**：① 第一档 7 条（U-01~U-07，全是 S 量、直接消除「按下没反应」「暗色闪白块」「标签变色」「热力图缺块」「转圈加载」「灰字看不清」）；② U-23 + U-22（`prefers-reduced-motion` + 横屏断点，合计几十行，解决可访问性硬伤与横屏不可用）；③ U-15 + U-16（文档与实现令牌对齐，零视觉变更但让铁律 3 重新有约束力，否则 U-18/19/20 的批量归并无从验收）。

---

### 7.8 第一批施工记录（2026-11-22）

**已完成（10 项）**

| 编号 | 状态 | 落地内容 | 验收 |
|---|---|---|---|
| U-01 | ✅ | `--color-warn` 拼写错误收成 `.tag-warning` 类（`components.css:658`），`SourceManage.tsx` 去内联非法变量 | 标签由「错落成默认蓝」→ 琥珀色 |
| U-02 | ✅ | 新增令牌 `--color-error-soft-active`（`:root`/sepia/dark 三处映射），`.detail-chip-danger:active` 不再硬编码 `#fef2f2` | 暗色按下态 `#3a2422`，无刺眼亮粉 |
| U-03 | ✅ | 新增令牌 `--bg-hover`（light/frost 用 `:root`，sepia/dark 覆盖） | `.search-clear:active` 恢复按下反馈 |
| U-04 | ✅ | `--heat-0: var(--bg-card)` → `var(--divider)` | 热力图 35 格全部可见（四主题实测） |
| U-05 | ✅ | 新建 `src/components/Skeleton.tsx`，接线 Search/ImportSource/BookDetail；`.shimmer` 渐变改 `--divider`/`--bg-base`（原配色在浅色下等于隐形） | 行高实测 0 差：`.list-item` 74.8 / `.list-item card` 79.8 / `.detail-hero` 157.33 |
| U-06 | ✅ | `--text-tertiary` 9 处（含 reader 4 个主题块）上调至 4.54~5.59:1；`design-tokens.md` 5 处同步 | AA 达标，且仍浅于 secondary |
| U-08 | ✅ | 书详情错误态补 `onRetry`；retry 改 `retryKey` 驱动，取消函数由 effect 持有 | 卸载后不再 setState |
| U-23 | ✅ | `global.css` 末尾 `prefers-reduced-motion: reduce` | 全项目 `!important` 由 0 → 4，均在此块内 |
| U-24 | ✅ | `button/a/[tabindex]:focus-visible` 焦点环 | 输入框不双框（选择器不命中 input） |
| U-41 | ✅ | **本轮新发现**：`.li-title`/`.li-sub` 缺 `display:block`，`nowrap/ellipsis/margin-top` 在 inline 元素上全部失效 | 列表行由「书名作者连成一串、长标题换行」→ 正常省略 + 作者第二行 |

**本轮新发现的条目（原 §7 未收录）**

| 编号 | 问题 | 证据 | 状态 |
|---|---|---|---|
| U-41 | `.list-item .li-title` / `.li-sub` 未设 `display:block`，导致 10 个页面 27 处列表行渲染错误；`text-overflow:ellipsis` 对 inline 无效，长标题不省略反而换行 | `components.css:516-539`；Edge 实测长标题 `clientWidth 420 / scrollWidth 450`、修前行高被撑成两倍 | ✅ 已修（含 `line-height: var(--lh-normal)` 钉住，因 `button` 的 UA `font` 简写会把 line-height 重置为 `normal`，同结构 div 75.8 vs button 70） |
| U-42 | 热力等级亮度不单调：light 下 `--heat-0`(#EDEFF2) 视觉比 `--heat-1`(#EAF1FF) 更重，0 天格子比 1 级更显眼 | `theme.css:87` + `:83` | ⬜ 待定：需重排 5 级 ramp（设计决策），或把 heat-1 加深 |
| U-43 | `.import-file-item .li-title` 的 `line-height: 1.35` 是硬编码，且与 `.li-title` 的 `var(--lh-normal)` 不同源 | `components.css:536-544` | ⬜ 待修（归入 U-18 字号/行高收口） |
| U-44 | `SourceManage.tsx` 行内塞 4 个 `.tag`，`nowrap+ellipsis` 后第 4 个被吃掉 | 修 U-41 时暴露 | ✅ 已修：新增 `.li-title.li-title-wrap`（放开 nowrap），该行加修饰类 |
| U-45 | `ImportFix.tsx` 文件行为裸 `.list-item`，长文件名由折行变单行省略，与 `ImportLocal`（`import-file-item` 两行 clamp）不一致 | `ImportFix.tsx:179` | ✅ 已修：补 `import-file-item` |
| U-46 | `.field-input::placeholder` 用 `--text-tertiary`，U-06 换深后（#737373≈4.6:1）与正文 #666 区分度下降 | `components.css:2377` | ✅ 已修：改 `var(--text-placeholder)` |
| U-47 | `.toc-item.read/last/current .li-title` 是死规则（`toc-item` 在 tsx 中 0 引用） | `components.css:1897-1912` | ⬜ 并入 U-21 死样式清理 |
| U-48 | `BookDetail` 若把 `shelfBook?.id` 放进拉目录的 deps，会让「加入书架」触发目录二次请求 + 骨架屏闪一次（HEAD 原 deps 只有 `[bookUrl, source]`） | `git show HEAD:src/pages/BookDetail.tsx` | ✅ 已修：拆成本地/在线两个 effect，书架 id 用 `getState()` 即时取 |

**未入本批（仍是待办）**：U-09~U-22、U-25~U-40。其中 U-30（`.btn-text` 零定义）、U-32（护眼 `--color-primary-soft` 冷蓝）、U-40（三处遮罩取值不一）为纯定义硬伤，建议下一批优先。

---

### 7.9 第二批施工记录（2026-11-22 下午）

**已完成（11 项）**

| 编号 | 状态 | 落地内容 |
|---|---|---|
| U-30 | ✅ | 新增 `.btn-text`（`inline-flex / min-height 32 / padding 0 var(--space-sm) / --fs-caption`），`Bookshelf.tsx` 去掉内联 `fontSize:14`；与 `.icon-btn`(38) 垂直中心差 **0.00px** |
| U-40 | ✅ | `.sheet-mask` / `.confirm-mask` 硬编码 rgba 全部改 `var(--mask-bg)`；5 个遮罩统一，字面色只剩 `theme.css:81` 的令牌定义本身 |
| U-32 | ✅ | sepia 两处（全局 + reader）`--color-primary-soft` `#EAF1FF` → `#E5E8EC`（主色向米黄卡片底混 12%） |
| U-28 | ✅ | `::selection` 用 `--color-primary` + `#fff`（带 intentional 注释，全项目唯一允许的字面色） |
| U-26 | ✅ | 新增 `--fs-input: 16px`；4 个活体输入面全部改用它（`.search-box input` / `.field-input` / `.field input,textarea` / `.source-textarea`） |
| U-49 | ✅ | **review 新发现**：`.reader-select` 13px 活体 `<select>`（`ReaderSettings.tsx:248`）同样触发 iOS 缩放，一并改 `var(--fs-input)` |
| U-50 | ✅ | **review 新发现**：`.search-bar` / `.search-bar input` 全项目 0 引用（死样式 16 行，含硬编码 15px），已删除 |
| U-54 | ✅ | **review 新发现**：`checking` 是项目第一个需要视觉区分的 disabled，而 `.icon-btn` 缺 `:disabled` 规则 → 补 `opacity:.45; cursor:default`（项目原有 8 条 `:disabled` 规则不受影响） |
| U-10 | ✅ | `.sheet` 补 `max-height:85vh + overflow-y:auto + overscroll-behavior:contain` |
| U-33 | ✅ | `.progress` 与 `.reader-progress .bar` 3→4px；`.reader-progress-mini .bar` 保持 2px 并标 intentional |
| U-09 | ✅ | `检查更新` 加 `checking` state + 重入守卫 + `try/finally` + `disabled/aria-busy` + `.spin`（复用既有 `pr-spin`） |

**本轮修正的既有认知（重要）**

| 编号 | 原记录 | 实测修正 |
|---|---|---|
| U-53 | U-10 描述「小屏源配置 sheet 被裁」 | 真实面板自然高 **479.98**，667 与 568 视口**都不滚**；开始滚动阈值 = 自然高 > `0.85 × 视口高`，即**视口 < 565px**（含错误行时 596px）。修复仍有效（防御性），但触发条件需按此修正 |
| U-54 | 「disabled 无任何视觉区分」 | 项目已有 8 条 `:disabled` 规则（`.switch`/`.btn-*`/`.detail-chip-action`/`.menu-list .list-item`/`.dock-btn`），缺的只是 `.icon-btn` |
| U-26 | 「13px 比 15px 更容易触发缩放」 | iOS 对**任何 <16px** 表单控件都缩放，13px 只是放大倍数更大；结论与修法不变，口径需改 |
| U-07 | 暗色卡片与背景糊成一片 | 已在第一批撤销（`.card` 自带 1px divider 边框） |

**新登记待办**

| 编号 | 问题 | 状态 |
|---|---|---|
| U-51 | `.sheet-grip` 与 `.sheet-title` 在深滚后离开可视区（仅视口 < 500px 且内容超高时） | ⬜ 可选：`.sheet-title` 加 `position:sticky; top:0`；当前不影响按钮可达性，QA 判定可接受 |
| U-52 | `design-tokens.md` 用的是**完全另一套命名**（`--font-size-body:16px` / `--space-1..10` / `--radius-card`），与实现（`--fs-body:15px` / `--space-xs..xl` / `--radius-sm..xl`）不是「同名不同值」而是「异名同义」——因此**不能局部补登新令牌**，必须整体回写 | ⬜ **升级 U-15 优先级**：本批新增 `--fs-input` / `--bg-hover` / `--color-error-soft-active` 均未登记，文档债在扩大 |
| U-55 | `.empty-state` 与 `.empty-hint` 两套空态观感并存，7 处只有一行灰字 | 🔄 第三批施工中 |

### 7.10 第三批（计划）

- U-11 `.sheet-mask` / `.sheet` 由 `absolute` 改 `fixed`，让遮罩覆盖底部 Tab 并拦截点击（现 Tab 在 sheet 打开时仍可点走）
- U-13 / U-14 空态统一：`StateView` 增 `compact` / `sub` 两个可选 prop，替换 6 处一行灰字，保留 2 处「操作引导」型 `.empty-hint`

---

### 7.10 第三批施工记录（2026-11-22 傍晚）

| 编号 | 状态 | 落地内容 | 实测证据 |
|---|---|---|---|
| U-11 | ✅ | `.sheet-mask` / `.sheet` 由 `absolute` 改 `fixed`（z 40 / 41 不变）；`.bottom-tab` 未动 | 遮罩 `0→668` 满屏；sheet `188→668` 贴底、`padding-bottom:22px`；Tab 中心 `elementFromPoint` → `.sheet-actions`（不可点）；最矮 sheet 102px 仍覆盖 57px Tab；`.confirm-mask`(z50) 命中 `.confirm-box`，仍能叠在 sheet 上；关闭态 `docScrollHeight == innerHeight`（无页面级滚动条） |
| U-13/U-14 | ✅ | `StateView` 增 `sub` / `compact` 两个可选 prop（loading 分支未动）；新增 `.empty-state.compact`（图标 84→44、svg 40→24、标题 17→15、padding 54→16）；替换 6 处一行灰字 | 默认空态 267.98px vs compact 108px；抽屉内 compact 不产生滚动条；`.empty-hint` 只剩 2 处「输入关键词开始搜索」操作引导 |
| U-55 | ✅ | 同上（空态两套观感并存问题） | 同上 |

**关键判断：`fixed` 是否会被祖先 `transform` 退化**

全项目含 `transform` 的 keyframes 与其作用目标已逐一核对：`pr-slide-up`→`.panel`（自身 fixed 叶子）、`page-slide-in`→`.book-search`（`Reader.tsx:1338`，而 `.sheet` 在 `:1421` 为**兄弟节点**）、`float-up`/`panel-slide-up`/`pop-in`/`pr-scale-in`→卡片/`tts-bar`/`sel-toolbar`/`note-bubble`/`theme-popover`（均叶子）、`pr-fade-in`→`.mask`（只动 opacity）。→ **无祖先 transform，`fixed` 正常以视口为包含块**。

**新登记**

| 编号 | 问题 | 状态 |
|---|---|---|
| U-56 | `.book-search` 在 `components.css:1851` 与 `reader.css:403` 各定义一次（都写 `position:absolute`），属「重复选择器」簇（原 §2 簇 C） | ⬜ 收口时清理 |

---

### 7.11 第四批施工记录（2026-11-22 夜）

| 编号 | 状态 | 落地内容 | 实测证据 |
|---|---|---|---|
| U-57 | ✅ | `global.css` 补回 3 个 `@keyframes`：`page-slide-in` / `panel-slide-up` / `pop-in`，数值照抄 `prototype/cd-read-prototype.html:542-544` | `getAnimations()` 4/4 命中：`.tts-bar`→`panel-slide-up`、`.sel-toolbar`→`pop-in`、`.note-bubble`→`pop-in`、`.book-search`→`page-slide-in`；各 1 条动画 |
| U-58 | ✅ | `StateView` error 分支改 `const detail = sub ?? text`，只渲染一个 `.es-sub` | 同时传 `text` + `sub` 时不再出两行 |
| U-12 | ⚠️ 部分 | 热区扩展只保留 4 个控件：`.icon-btn` 38→44、`.tts-btn` 38→44、`.search-clear` 26→44、`.switch` 高 26→44。`inset` 负值透明覆盖层，视觉盒与布局零变化 | 见下方三组实测 |

**U-57：三个入场动画从上线起就一直没播过**

`components.css` 有 4 处 `animation` 引用这三个名字（`.tts-bar`、`.sel-toolbar`、`.note-bubble`、`.book-search`），但 `global.css` 里从未定义。**CSS 对未定义 `@keyframes` 不报错也不告警，动画静默不执行**——所以这两年来这四个浮层一直是硬切入场，没有任何人报过 bug。原型里有定义，判定为「迁移漏抄」而非死声明，按补回处理。全项目原有 7 个 `@keyframes` 定义 / 10 处引用。

**U-12：结构原因导致两个控件无法扩展，不是漏写**

无头 Edge 逐像素扫描（`elementFromPoint` 沿四个方向 1px 步进，测到"撞到谁"为止）：

| 控件 | 视觉盒 | 实测有效命中 | 被谁止住 |
|---|---|---|---|
| `.icon-btn` | 38×38 | 上 23 / 下 22 / 左 23 / **右 20** | 右方向被兄弟 `.icon-btn` 止住（见下） |
| `.tts-btn` | 38×38 | 上 23 / 下 22 / 左 23 / 右 22 | 容器内边距，未触界 |
| `.search-clear` | 26×26 | 上 23 / 下 22 / 左 23 / 右 22 | 左方向被 `INPUT` 止住 |
| `.switch` | 44×26 | 上 23 / 下 22 / 左 23 / 右 22 | 行容器；横向按设计未扩 |

四个都从视觉半径 19 / 19 / 13 / 13 扩到 ≈22（即 ≈44px 见方，±1px 为亚像素取整）。

**排除的两个（用对照实验取证，不是看代码猜的）**

把 `::after` 临时注入回去再测：

- **`.stepper`**：`getComputedStyle().overflow === 'hidden'`，且注入后向上只能扩到 18（视觉半高 17，即**只多出 1px 亚像素**）。原因：`::after` 是 `.stepper` 自己的子节点，被它自己的 `overflow: hidden` 裁在 padding box 内 → **扩了等于没扩**。另外就算不裁也没用：真正可点的是内部 32×32 的 `button`，扩外层胶囊得到的是一块没有事件处理的死区。→ U-59
- **`.detail-chip`**：`.detail-chips` 是 `overflow-x: auto`（`overflow-y` 随之计算为 `auto`）。注入后向上只能扩到 17（+1px），向下能扩到 21（+5px）→ 顶部被裁、底部不齐，得到的是 38px 的**不对称**命中区。不对称靶比小靶更难用，故不采用。→ U-60

**两个必须记录的副作用**

1. **相邻偏置**：`.topnav-actions` 的 `gap: 4px`，两侧各扩 3px 必然重叠 2px。实测这 4px 间隙**全部归右兄弟**（`+0/+1/+2/+3` → `ic2`），即左键的有效右边界只多 1px、右键多 4px。没有产生死区（间隙任一点都归属于某个按钮），但分界线比视觉中点左移了 2px。取舍：不为此把 `inset` 改成 `-2px`（42px 命中区换零点几像素的对称性，不划算）。
2. **吞掉输入框尾部**：`.search-clear` 扩到 44 后，搜索框右端 **31px** 无法用于定位光标（原本视觉重叠 22px + 新增 9px）。搜索框尾部通常是空区或文本末尾，接受。

**布局零变化证明**：21 个元素（顶栏/按钮组/两个 icon-btn/文字按钮/页容器/搜索框/input/清空钮/步进器及其子元素/chip 行及 3 个 chip/设置行/switch/tts 条/tts 钮）的 `left/top/width/height` 在三种状态之间逐项相等（2 位小数）：①原样 ②去掉所有 `::after` ③再去掉 `position: relative`。

**施工中由实测抓到的回归（差点静默上线）**

`.tts-btn` 自身**没有**独立的 `position: relative`，它的定位上下文完全来自本批的分组规则。清理时把它从分组里移出后，`::after` 失去包含块、退化为相对**视口**定位——`gap` 的 4 个像素全部返回 `tb`，`.topnav` 的两个邻居中心点也返回 `tts-btn`，即一颗 38px 圆钮的透明覆盖层罩住了整个首屏。已把 `.tts-btn` 补回分组（`.icon-btn, .tts-btn { position: relative }`）。**这条是 `elementFromPoint` 扫描出来的，肉眼看截图完全发现不了。**

**新登记**

| 编号 | 问题 | 状态 |
|---|---|---|
| U-59 | `.stepper` 触控目标 32×32（胶囊 34px 高）：`overflow: hidden` 自裁使 `::after` 无效；且扩外层胶囊是死区。要提升只能改结构（去 `overflow:hidden` + 给首末按钮补圆角，把 `::after` 挂到 button 上），或把胶囊加高到 44（视觉变更，需设计确认） | ⬜ 待定 |
| U-60 | `.detail-chip` 32px 高：`.detail-chips` 的 `overflow-x:auto` 裁掉向上扩展。可选解法：给 `.detail-chips` 加 `padding-top: 6px; margin-top: -6px`（布局中性，需复核 `justify-content:center` 下的 3px 位移）；或接受现状（32px 满足 WCAG 2.5.8 AA 的 24px 下限） | ⬜ 待定 |

---

*本文件为评估产出，不代表已排期或已实现。所有条目的证据位置均来自三份只读评估报告、UI 专项评审及后续交叉勘误，实施前请复核行号（代码可能已变动）。*
