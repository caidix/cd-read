# design.md — CD-Read 设计约束

> **唯一视觉规范来源**：`design-tokens.md`（本仓库根目录）。本文档只做引用与约束补充，不另立设计系统。

## 设计语言

国际化简约年轻风：留白优先、低饱和配色、轻量克制动效、线性图标统一。

## 强制约束

1. **颜色**：所有色值走 `design-tokens.md` 的 CSS 变量（如 `--color-primary`、`--bg-card`、`--text-primary`）。**禁止硬编码** hex/rgb 色值。
2. **主题**：通过 `data-theme="light|frost|sepia|dark"` 切换，变量驱动。主题切换**不加 transition**（防闪烁），仅局部交互元素保留动效。
3. **图标**：全局唯一 `@tabler/icons-react`，线性、stroke 1.5、无 fill、`color: currentColor`。禁止混用其他图标库。
4. **间距/圆角**：用 `--space-*` / `--radius-*` 变量，不写魔法数字。
5. **动效**：统一 `--duration-*` + `--ease-*`，全局点击微缩放 `scale(0.96)`；禁止夸张/抖动动画。
6. **阴影**：卡片默认无阴影或极浅；禁止立体阴影/浮雕。

## 组件规范（摘录，详见 design-tokens.md 第 4 节）

- 按钮：`.btn-primary` / `.btn-secondary` / `.btn-text`
- 卡片：`.card`（背景差 + 1px 极细边）
- TabBar / TopNav：56px / 48px 高，细线分隔
- 阅读页：仿真翻页控件、细进度条、底部抽屉设置面板

## 状态完整度（每个页面强制）

加载态（skeleton 流光）、空态（插画 + 提示）、错误态（兜底 + 重试）、边界态（超长/0/负数不崩）。

## 阅读场景特殊要求

- 控件自动隐藏，仅保留文字；图标默认低透明度，hover/激活高亮。
- 主题切换瞬时换肤 + 轻微淡入，不干扰阅读。
