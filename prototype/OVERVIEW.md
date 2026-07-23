# CD-Read 纯净影音小说 APP — 高保真原型重做 · 交付概览

## 交付物
- **原型（正式交付名）**：`prototype/cd-read-prototype.html` — 单文件、零外部依赖、约 69KB，双击即可离线运行
- **ZIP 打包**：`prototype/cd-read-prototype.zip` — 内含上述 HTML，便于分发
- **设计令牌（单一事实源）**：`design-tokens.md` — 由品牌锁定规范提炼的结构化 CSS 令牌
- **源原型**：`prototype/reader-prototype.html`

## 本次两大诉求
1. **重做原型、解决「过于简约」**：严格落地 readme 锁定的品牌视觉——主色 `#4080FF`、四阶文字、12–16px 轻量圆角卡片、留白优先、统一 Tabler 线性图标（内联 SVG 1.5px）、四主题(light/frost/sepia/dark) 无闪烁切换、轻快柔微动效。
2. **新增「导入本地书籍」能力**：完整可交互状态机 `select → parsing → preview/error → 加入书架`，含本机文件列表、解析骨架屏、成功预览、格式不支持报错、入架浮动反馈。

## 设计决策
- 设计系统由品牌方(readme)完整锁定，故走「品牌提取」而非自由选型；参考 Linear/Notion/Raycast 质感，所有数值以令牌为准。
- 原型与令牌「零偏差」：frost/sepia/dark 三套主题、功能色、辅助色、色板预览均对齐 `design-tokens.md`，全局主色统一 `#4080FF`。
- 暗色/护眼主题主色继承全局 `#4080FF`（readme 规定「全局主色」）；如未来要暗色提亮主色，须先正式改令牌文档。

## 质量审查（严过审 · 5 维）
| 维度 | 评分 |
|------|------|
| 哲学 Philosophy | 4/5 |
| 层次 Hierarchy | 4/5 |
| 执行 Execution | 4/5 |
| 特异性 Specificity | 4/5 |
| 克制 Restraint | 4/5 |
| **总分** | **20/25 — PASS** |

- Anti-Slop 门控：P0 = 0，P1 = 3（已全修），满足放行。
- P1 修正：纯白底、主色 hover 语义、四阶文字锁定值、Mint 降饱和、顶栏分隔线、空态弱色升可读性。
- 亮点：导入状态机、阅读页极弱 UI 干扰、四主题无缝换肤、Tabler 图标全程统一。

## 覆盖页面
书架(含导入入口) / 导入本地书籍流程 / 搜索 / 书籍详情·目录 / 小说阅读(沉浸) / 影视(预留空态) / 源管理 / 我的·设置。

## 后续可选
- 导出 PDF（每屏一页）或 PPTX（按区块切片）版本。
- 暗色主色提亮需先改 design-tokens.md。
