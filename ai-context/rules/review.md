# rules/review.md — 代码审查清单（提交前必检）

> **职责**：五轴 Review 清单与可执行检查项。按 `##` 标题定位，命中轴才读（见 `AGENTS.md` §二）。
> 代码写完 + 自测通过后，提交 PR 前按此清单逐项自查。同时作为 AI 辅助 Review 的 prompt。

## 五轴审查（每轴至少一条）

### 1. 正确性
- [ ] 实现吻合 spec / 任务描述
- [ ] 边界：空数据、超长文本、网络失败、并发操作已处理
- [ ] 逻辑被条件守卫正确圈定（不影响书架/搜索/其他书源）
- [ ] 数据流：Zustand 状态更新正确触发 UI 刷新？无异步竞态？

### 2. 可读性
- [ ] 命名自解释（组件/函数/变量）
- [ ] 文件结构与 `frontend.md`/`react.md` 一致（named export、interface Props）
- [ ] 复杂解析逻辑有意图注释
- [ ] 无死代码 / 注释掉的代码残留

### 3. 架构
- [ ] 新增组件/模块层级正确（pages/components/lib/services/store/types）
- [ ] 抽象合理：无过度封装一次性 hook，无可复用逻辑硬塞组件
- [ ] 新增依赖是否必要？能否用现有能力（cheerio/axios/lodash）替代？
- [ ] 路由/页面注册点正确（`src/App.tsx` 手写路由）

### 4. 安全
- [ ] 用户输入（搜索词/书源配置）经过校验/转义（防 XSS）
- [ ] 无敏感信息明文进 URL / 日志 / localStorage
- [ ] 解析外部 HTML 走 cheerio（已转义），未用 `dangerouslySetInnerHTML` / `eval`

### 5. 性能
- [ ] 无不必要的重复渲染（`useMemo`/`React.memo` 缺失？）
- [ ] 长列表（章节/书架 >50）用虚拟滚动（react-window）或分页
- [ ] 封面图懒加载 / 失败占位
- [ ] `useEffect` 无未清理的定时器/监听

## 可执行检查（验证优于说教）★

> 机器能查的，不要靠人查。提交前至少跑一遍本节命令；任一非零退出即不可提交。

| 轴 | 命令 |
|----|------|
| 类型/正确性 | `npx tsc --noEmit` |
| 构建 | `npm run build`（见 `project-map.md`） |
| 单测 | `npm test`（基线 49/49） |
| 风格/死代码 | `node scripts/sop-check.mjs`（含 console / any / 超长文件代码熵检查） |
| 安全 | `grep -rnE "dangerouslySetInnerHTML\|eval\(" src/` 应无意外命中 |
| 依赖安全 | 新增依赖时跑 `npm audit --audit-level=high` 应无高危漏洞 |
| 性能 | 跑一次构建，检查主 bundle 是否超 `quality-baseline.md` 红线（347KB raw / 180KB gzip 首屏） |
| **设计 token** ★ | `node scripts/sop-check.mjs --strict`（含硬编码颜色字面量扫描，代码层 + 样式层） |
| **依赖边界** ★ | 项目未接入 dependency-cruiser；模板在 `ai-context/configs/dependency-cruiser.json`，接入后跑 `npx depcruise --config .dependency-cruiser.json src` |
| SOP 健康度 | `node scripts/sop-check.mjs --strict`（占位符已填 / 版本一致 / 无 TODO 残留） |

## 前端专项检查

### 设计一致性 ★

- [ ] 新增的颜色/间距/字号是否走了 token（`var(--token)`），而非字面量？（对照 `ai-context/design-tokens.md`）
- [ ] 同一色值是否在本 PR 里重复出现 ≥2 次？→ 是则必须提升为 token
- [ ] 是否使用 `var()` 引用，而非硬编码 hex/rgba？
- [ ] 图标只用 Tabler，stroke 1.5 线性
- [ ] 深色 / sepia 主题是否仍成立？（热力 `--heat-*` 是否在主题块重声明）
- [ ] 主题切换是否无 transition（防闪烁）？

### 多端/响应式
- [ ] 受影响平台是否全部验证（见 `platform.md`）？
- [ ] Capacitor 平台特定代码是否通过守卫正确隔离？

### 可访问性
- [ ] 交互元素有可访问 label / role？
- [ ] 颜色对比度是否可读？是否仅靠颜色传达信息？
- [ ] 键盘导航可用（Tab 顺序、焦点管理）？

### UI 状态完整度（每个页面强制）
- [ ] **加载态**：请求中有 skeleton 流光反馈
- [ ] **空态**：无数据有插画 + 提示
- [ ] **错误态**：接口失败有兜底 + 重试入口
- [ ] **边界态**：超长 / 0 / 负数不崩

### 落位正确性 ★
- [ ] 新增文件是否放在 `project-map.md`「归属决策表」指定的目录？
- [ ] 是否违反「允许导入关系」？
- [ ] 新增页面是否已在 `src/App.tsx` 注册路由？

## 提交前证据链
- [ ] 自测已过：`tsc --noEmit` + `build` + `test` 结果贴 PR 描述
- [ ] 走 specs 的任务：`acceptance.md` 验证记录已填
- [ ] 多端验证已标注覆盖范围（H5 必过；Android 涉及原生能力时必过）
