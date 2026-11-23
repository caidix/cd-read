# spec: 20261123-race-fix-and-js-sandbox

状态：已交付
创建日期：2026-11-23

## 1. proposal.md（范围）

### 背景与目标

深度扫描发现两类真实问题：

1. **异步竞态**：搜索页、阅读页的目录/正文/全书搜索加载均无请求失效校验，慢的旧响应会后到覆盖新响应；7 处 `eslint-disable react-hooks/exhaustive-deps` 中 2 处有真实 bug（同章第二条搜索结果无法定位、TTS 双启动）。
2. **书源 @js 伪沙箱**：`jsRule.ts` 用 `new Function` 执行用户书源 JS，但函数运行在全局作用域，规则代码可访问 `window/fetch/localStorage`，注释中"沙箱"结论不成立。

目标：消除上述竞态与 hooks bug；把 @js 执行收紧到最小权限（参数遮蔽），并如实记录信任模型。

### 类型

- [x] 修改
- 落点：`src/pages/Search.tsx`、`src/pages/Reader.tsx`、`src/lib/jsRule.ts`、`src/lib/legadoRule.ts`
- 影响平台：h5 / android（共用 webDir）
- 影响范围：搜索页、阅读页、书源 @js 规则执行

### 不在范围内

- Reader.tsx 1635 行拆分为 hook/子组件（L3 独立任务，后续排期）
- HTML→富文本转换 / 实体解码 / fetchOpts 重复代码合并
- 样式裸色值 token 化与色值门禁恢复
- P2 低风险清理（死代码、依赖位置等）
- Worker/iframe 真隔离（用户选择"收紧到最小权限"，不采用真隔离）

### 交付结论

修复 7 处竞态/hooks bug + @js 参数遮蔽沙箱，tsc/build/test/sop-check 全绿，分 3 个 commit 提交。
