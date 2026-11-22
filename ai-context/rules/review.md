# rules/review.md — 代码审查清单（提交前必检）

> 代码写完 + 自测通过后，提交前按此清单逐项自查。同时作为 AI 辅助 Review 的 prompt。

## 五轴审查（每轴至少一条）

### 1. 正确性
- [ ] 实现吻合 spec / 任务描述
- [ ] 边界：空数据、超长文本、网络失败、并发操作已处理
- [ ] 逻辑被条件守卫正确圈定（不影响书架/搜索/其他源）
- [ ] 数据流：Zustand 状态更新正确触发 UI 刷新？无异步竞态？

### 2. 可读性
- [ ] 命名自解释（组件/函数/变量）
- [ ] 文件结构与 `frontend.md` 一致
- [ ] 复杂解析逻辑有意图注释
- [ ] 无死代码 / 注释掉的代码残留

### 3. 架构
- [ ] 新增组件/模块层级正确（pages/components/lib/services/store/types）
- [ ] 抽象合理：无过度封装一次性 hook，无可复用逻辑硬塞组件
- [ ] 新增依赖是否必要？能否用现有能力（cheerio/axios/lodash）替代？
- [ ] 路由/页面注册点正确

### 4. 安全
- [ ] 用户输入（搜索词/源配置）经过校验/转义（防 XSS）
- [ ] 无敏感信息明文进 URL / 日志 / localStorage
- [ ] 解析外部 HTML 走 cheerio（已转义），未用 `dangerouslySetInnerHTML`

### 5. 性能
- [ ] 无不必要的重复渲染（`useMemo`/`React.memo` 缺失？）
- [ ] 长列表（章节/书架 >50）用虚拟滚动或分页
- [ ] 封面图懒加载 / 失败占位
- [ ] `useEffect` 无未清理的定时器/监听

## 可执行检查（验证优于说教）★
| 轴 | 命令 |
|----|------|
| 类型 | `npx tsc --noEmit` |
| 构建 | `npm run build` |
| 风格/死代码 | `grep -rn "console\.\(log\|debug\)" src/` 应无输出 |
| 安全 | `grep -rnE "dangerouslySetInnerHTML|eval\(" src/` 应无意外命中 |
| SOP 健康度 | `node scripts/sop-check.mjs --strict` |

## 前端专项检查

### 多端/响应式
- [ ] 受影响平台是否全部验证（见 `platform.md`）？
- [ ] 平台特定代码（Capacitor 守卫）是否正确隔离？

### 可访问性
- [ ] 交互元素有可访问 label / role？
- [ ] 颜色对比可读，不只靠颜色传达信息？

### UI 状态完整度（每个页面强制）
- [ ] **加载态**：请求中有 skeleton 流光反馈
- [ ] **空态**：无数据有插画 + 提示
- [ ] **错误态**：接口失败有兜底 + 重试入口
- [ ] **边界态**：超长/0/负数不崩

### 设计令牌合规
- [ ] 无硬编码色值（一律 CSS 变量）
- [ ] 图标只用 Tabler，stroke 1.5 线性
- [ ] 间距/圆角用 `--space-*` / `--radius-*` 变量

## 提交前证据链
- [ ] 自测已过：`tsc --noEmit` + `build` 结果贴 PR 描述
- [ ] 走 specs 的任务：`acceptance.md` 验证记录已填
- [ ] 多端验证已标注覆盖范围
