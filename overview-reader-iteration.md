# CD-Read 阅读后续功能迭代 — 交付概览

## TL;DR
按 `prototype/design-spec-reader.md` 契约，落地「多通道导入 + 阅读深化 + 数据看板」21 屏迭代。
`npm run build` 0 错误（6421 模块），已提交。

## 交付状态
- 构建：✅ tsc --noEmit + vite build 全部通过
- 主题：✅ 四主题无闪烁；热力令牌 dark 下用 color-mix
- 图标：✅ 25+ 枚新 Tabler 图标全部存在（仅 `IconInfo` 缺失→用 `IconInfoCircle`）
- 已知限制：WiFi 传书 / 云盘为 UI + 桩（开发态未接真实传输）；在线书源「全书搜索」仅检索已缓存章节

## 文件清单（新增 / 修改）
- 新增页面：`src/pages/ImportCenter.tsx`、`ImportLocal.tsx`、`ImportWifi.tsx`、`ImportCloud.tsx`、`ImportLink.tsx`、`ImportSource.tsx`、`ImportFix.tsx`、`ReadingData.tsx`
- 重写：`src/pages/Reader.tsx`（TTS / 选择工具条 / 批注 / 全书搜索 / 三 Tab 抽屉；并修复本地书阅读断链）
- 修改：`src/pages/Mine.tsx`（阅读数据入口）、`src/pages/Bookshelf.tsx`（批量模式）、`src/App.tsx`（8 条路由）、`src/store/useBookStore.ts`、`src/types/book.ts`、`src/styles/{theme,components,reader}.css`
- 新增 store：`useBookmarkStore` / `useAnnotationStore` / `useReadingDataStore` / `useLocalBookStore`
- 新增工具：`src/lib/localBook.ts`（含编码感知解析，支持 GBK 纠错）
- 契约参考：`prototype/design-spec-reader.md`、`prototype/cd-read-reader-prototype.OVERVIEW.md`

## 关键决策
1. 本地书阅读原 `source` 为 undefined 直接报错 → 改为走 `useLocalBookStore` 路径，端到端可用。
2. TTS 用 Web Speech API 逐句高亮 + 0.5/1/1.5/2x 调速，真实可行。
3. 全书搜索：本地书全量检索；在线书仅检索已缓存章节（避免无谓网络请求）。
4. 阅读时长通过 `useReadingDataStore.addMinutes` 在切章 / 离开时回写，驱动热力与预测。
5. 严格对齐设计令牌（原型实装变量名），Anti-Slop 红线：不硬编码色值/px、阴影只用 `--shadow-float`。

## 用户下一步建议
1. `npm run dev` 启动，手机或 DevTools 移动视图体验导入 → 阅读 → 数据闭环。
2. 本地导入：点「导入」→ 本地文件 → 选 txt/md 验证入架与阅读。
3. WiFi/云盘：当前为桩，如需真实传输需补一个本地 HTTP 服务 + 扫码握手。
4. 在线书源「全书搜索」若需全量，建议先「缓存全书」（当前为桩）。
5. 数据看板首跑为空，读几章后即出现热力与统计。
