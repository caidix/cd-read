# 在线书源 + 在线阅读 · 继续完善交付概览

> 基于「阅读后续功能迭代」之上，补齐「自动获取笔趣阁等书源 / 在线读取」能力。

## 本轮完善点（相比上一轮订阅 + 原生桥基础）

### 1. Web 端 CORS 代理兜底（fetcher.ts）
- 原生 APP 走 `CapacitorHttp` 已绕 CORS；桌面 / H5 直连外部站点会被浏览器拦截。
- 新增可配置常量 `WEB_CORS_PROXY`（默认空 = 不启用）。跨域请求失败时自动走代理重试一次。
- **默认留空**：避免把你的阅读流量默认转发到第三方公共代理；如需桌面端在线阅读，自行填入可信 / 自建代理前缀。

### 2. 订阅刷新 UX（useSourceStore.ts）
- 原每条订阅失败仅 `console.warn` → 现在全部失败 / 部分失败时给出 `Toast` 提示。
- 抽出共享 `mergeSources(src/lib/sourceMerge.ts)`：订阅刷新与示例导入复用同一「按 id 去重 + 保留用户启用状态」逻辑，行为一致。

### 3. 零网络「加载示例」（SourceManage.tsx + public/sources/example.json）
- 源管理页新增「加载示例（演示）」按钮：读取内置 `public/sources/example.json`（UTF8 / GBK 两个演示源，均 `enabled:false`），经 `importSources(text)` 合并入列表。
- 无需外部网络即可演示「订阅 → 合并 → 列表」整条机制；用户把 `baseUrl` 与选择器替换为真实笔趣阁类站点、启用后即可搜索。

### 4. 端到端测试（scripts/test-subscription.ts）
- `parseSourceConfigs`：数组 JSON / 单对象 / YAML 解析、含非法项跳过、全非法抛错。
- `mergeSources`：已存在项保留 `enabled`、规则以 incoming 为准、新增项加入。
- `node --experimental-strip-types scripts/test-subscription.ts` → 全部 PASS。

## 质量门禁
- `npm run build`：`tsc --noEmit` + `vite build` 0 错误（6433 模块）。
- 端到端单测：`test-subscription.ts` PASS，`test-epub.ts` PASS（前轮）。
- 安卓原生工程已提交：`usesCleartextTraffic=true` + `@capacitor-community/http` 同步进 `android/`。

## 文件清单（本轮改动）
- `src/lib/fetcher.ts` — web CORS 代理兜底 + `axiosFetch` 封装
- `src/lib/sourceMerge.ts` — 新增：共享书源合并
- `src/store/useSourceStore.ts` — `refreshSubscriptions` 用 Toast + 新增 `importSources`
- `src/pages/SourceManage.tsx` — 订阅 UI + 「加载示例」按钮
- `public/sources/example.json` — 新增：演示订阅文件
- `scripts/test-subscription.ts` — 新增：订阅解析/合并单测
- `android/` — 原生工程（usesCleartextTraffic + http 插件）
- `package.json` / `package-lock.json` — 新增 `@capacitor-community/http`

## 建议的下一步
1. 安卓模拟器中：我的 → 源管理 → 粘贴真实笔趣阁书源订阅 URL → 订阅 → 搜索/导入/在线阅读验证。
2. 桌面端想直接在线读取：在 `src/lib/fetcher.ts` 给 `WEB_CORS_PROXY` 填一个可信代理前缀后 `npm run dev`。
3. 「加载示例」仅演示机制；真实使用需替换为合规书源并启用对应源开关。
