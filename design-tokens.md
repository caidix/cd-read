# 设计令牌文档 · CD-Read 纯净阅读 APP

> **来源说明（Brand Extraction）**：本项目的视觉规范已由 `readme.md` 完整锁定，**不另选第三方设计系统**。
> 该锁定规范本身已具备「设计系统」的全部要素——主色与辅助色、四阶文字层级、四套主题背景体系、统一图标源（Tabler）、克制动效原则——本质上就是一份品牌级 Design Brief，只是以散落条款形式存在。
> 本次工作是把这份 Brief **结构化、可编码化**：补全了 hover/active/disabled 衍生态、各主题下文字色映射、功能色、间距/圆角刻度、组件级规范、缓动曲线与无闪烁主题切换，使其可直接转化为 CSS 变量。
>
> **实现参考（非选型）**：组件交互质感参考 `Linear`（克制蓝色强调 + 留白）、`Notion`（中性表面 + 排版清晰）、`Raycast`（轻快微缩放反馈），但**所有令牌数值一律以 readme 为准**。

---

## 1. 色彩令牌（Color Tokens）

### 1.1 主色（Primary · #4080FF）

```css
:root {
  --color-primary: #4080FF;        /* 选中态 / 按钮 / 进度条 / 高亮文字 */
  --color-primary-hover: #2F6FE6;  /* hover：略深，轻盈不厚重 */
  --color-primary-active: #2A63D0; /* 按下 / 选中加深 */
  --color-primary-disabled: #A9C2FF;/* 禁用：主色浅化，不刺眼 */
  --color-primary-soft: #EAF1FF;   /* 主色浅底：选中背景 / 进度轨道底 */
}
```

### 1.2 辅助色（Auxiliary）

```css
:root {
  --color-mint: #7FC9A8;        /* 浅薄荷绿：标签 / 状态点缀 */
  --color-mint-soft: #E8F6EF;   /* 薄荷绿浅底 */
  --color-fog: #F4F5F7;         /* 柔雾灰：背景 / 分隔 */
  --color-fog-border: #E8EAED;  /* 雾灰描边 */
  --color-cream: #FAFAF8;       /* 淡奶白：卡片底 / 状态提示 */
}
```

### 1.3 文字色阶（四阶，全局固定）

```css
:root {
  --text-primary: #1A1A1A;   /* 一级正文 */
  --text-secondary: #666666; /* 二级辅助 */
  --text-tertiary: #999999;  /* 三级弱提示 */
  --text-placeholder: #CCCCCC; /* 占位文字 */
}
```

### 1.4 四套主题背景体系（data-theme 切换）

> 默认 `light`（纯白）；`frost`（浅灰磨砂）、`sepia`（护眼米黄）、`dark`（纯黑暗黑）。
> 每套主题完整映射「背景 / 卡片底 / 分隔线 / 文字色」。sepia 与 dark 下文字色按 4 阶层级做暖/冷调适配，保持层级清晰与阅读舒适（不破坏 readme 四阶原则）。

```css
/* —— 纯白（默认） —— */
:root,
[data-theme="light"] {
  --bg-base: #FFFFFF;
  --bg-card: #FAFAFB;
  --bg-elevated: #FFFFFF;
  --divider: #EDEFF2;
  --divider-strong: #E2E5EA;
  --text-primary: #1A1A1A;
  --text-secondary: #666666;
  --text-tertiary: #999999;
  --text-placeholder: #CCCCCC;
}

/* —— 浅灰磨砂 —— */
[data-theme="frost"] {
  --bg-base: #F4F5F7;
  --bg-card: #FFFFFF;
  --bg-elevated: #FFFFFF;
  --divider: #E8EAED;
  --divider-strong: #DDE0E5;
  --text-primary: #1A1A1A;
  --text-secondary: #666666;
  --text-tertiary: #999999;
  --text-placeholder: #CCCCCC;
}

/* —— 护眼米黄 —— */
[data-theme="sepia"] {
  --bg-base: #F7F1E3;
  --bg-card: #FBF6EA;
  --bg-elevated: #FFFDF6;
  --divider: #E8DFC9;
  --divider-strong: #DBD0B5;
  --text-primary: #3D3528;   /* 暖调深，符合护眼 */
  --text-secondary: #6B6354;
  --text-tertiary: #8A8170;
  --text-placeholder: #B5AC9A;
}

/* —— 纯黑暗黑 —— */
[data-theme="dark"] {
  --bg-base: #0E0E10;
  --bg-card: #1A1A1D;
  --bg-elevated: #222226;
  --divider: #2C2C30;
  --divider-strong: #38383D;
  --text-primary: #ECECEC;
  --text-secondary: #9A9A9A;
  --text-tertiary: #6E6E6E;
  --text-placeholder: #4A4A4A;
  --color-primary-soft: #1E2A45; /* 暗色下主色浅底需压暗 */
}
```

### 1.5 功能色（低饱和，克制）

```css
:root {
  --color-success: #5BB98C;
  --color-success-soft: #E8F6EF;
  --color-warning: #D9A441;
  --color-warning-soft: #FBF1DC;
  --color-error: #D9746B;
  --color-error-soft: #FBE9E7;
}
```

---

## 2. 排版令牌（Typography Tokens）

### 2.1 全局字体栈（移动端优先，无衬线）

```css
:root {
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text",
    "PingFang SC", "Helvetica Neue", "Segoe UI", Roboto,
    "Microsoft YaHei", "Hiragino Sans GB", system-ui, sans-serif;
}
```

### 2.2 字号阶梯（px / 行高 / 字重）

```css
:root {
  --font-size-title: 20px;      /* 页面标题 H1  | line-height 1.40 | 600 */
  --font-size-subtitle: 17px;   /* 区块标题 H2  | line-height 1.45 | 600 */
  --font-size-body: 16px;       /* 一级正文      | line-height 1.60 | 400 */
  --font-size-secondary: 14px;  /* 二级辅助      | line-height 1.50 | 400 */
  --font-size-hint: 12px;       /* 三级弱提示    | line-height 1.40 | 400 */
  --font-size-placeholder: 14px;/* 占位文字      | line-height 1.50 | 400 */

  --font-weight-regular: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;

  --line-height-title: 1.40;
  --line-height-subtitle: 1.45;
  --line-height-body: 1.60;
  --line-height-secondary: 1.50;
  --line-height-hint: 1.40;
}
```

### 2.3 阅读正文专用版式（阅读页）

```css
:root {
  --reading-font-size: 18px;        /* 阅读放大，护眼 */
  --reading-line-height: 1.90;      /* 宽松行高 */
  --reading-paragraph-spacing: 0.8em;/* 段距宽松 */
  --reading-letter-spacing: 0.01em; /* 微字距，提升长文可读性 */
}
```

---

## 3. 间距与圆角（Spacing & Radius）

```css
:root {
  /* 间距阶梯 */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;

  /* 圆角 */
  --radius-card: 12px;     /* 卡片 */
  --radius-card-lg: 16px;  /* 大卡片 / 设置面板 */
  --radius-button: 10px;   /* 按钮 */
  --radius-tag: 6px;       /* 标签 */
  --radius-icon: 8px;      /* 图标容器 */
  --radius-pill: 999px;    /* 胶囊 / 翻页控件 */

  /* 统一阴影：默认极浅或无阴影 */
  --shadow-none: none;
  --shadow-card: 0 1px 3px rgba(17, 24, 39, 0.04);
  --shadow-card-hover: 0 4px 14px rgba(17, 24, 39, 0.06);
  --shadow-nav: 0 1px 0 rgba(17, 24, 39, 0.04); /* 顶/底栏仅细线 */
}
```

> **无阴影约定**：卡片默认靠「背景色差 + 极细浅灰描边」区分，阴影仅在 hover / 选中时以极浅形态出现，严禁立体阴影。

---

## 4. 图标与组件规范（Icon & Component）

### 4.1 全局唯一图标源：Tabler Icons（线性 · 1.5px · 无填充）

```tsx
import {
  IconHome, IconSearch, IconBooks, IconSettings,
  IconDeviceTv, IconUser, IconChevronLeft, IconBrightness
} from '@tabler/icons-react';

// 统一规则：stroke 1.5、无 fill、color 跟随 currentColor
<IconHome stroke={1.5} size={24} color="currentColor" />
```

> 全局禁止混用多套图标、禁止自定义杂乱图标、禁止描边粗细不一。

### 4.2 组件令牌

```css
/* 按钮 — 主 */
.btn-primary {
  background: var(--color-primary);
  color: #FFFFFF;
  border: none;
  border-radius: var(--radius-button);
  padding: 10px 20px;
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-semibold);
}
.btn-primary:hover { background: var(--color-primary-hover); }
.btn-primary:active { background: var(--color-primary-active); transform: scale(0.96); }
.btn-primary:disabled { background: var(--color-primary-disabled); }

/* 按钮 — 次 */
.btn-secondary {
  background: transparent;
  color: var(--color-primary);
  border: 1px solid var(--divider-strong);
  border-radius: var(--radius-button);
  padding: 10px 20px;
}

/* 按钮 — 文字 */
.btn-text {
  background: transparent;
  color: var(--color-primary);
  border: none;
  padding: 8px 12px;
}

/* 卡片 */
.card {
  background: var(--bg-card);
  border-radius: var(--radius-card);
  border: 1px solid var(--divider);
  padding: var(--space-4);
  box-shadow: var(--shadow-card);
}

/* 标签 */
.tag {
  background: var(--color-mint-soft);
  color: var(--text-secondary);
  border-radius: var(--radius-tag);
  padding: 2px 8px;
  font-size: var(--font-size-hint);
}

/* 输入框 */
.input {
  background: var(--bg-card);
  border: 1px solid var(--divider);
  border-radius: var(--radius-button);
  padding: 10px 12px;
  font-size: var(--font-size-body);
  color: var(--text-primary);
}
.input::placeholder { color: var(--text-placeholder); }
.input:focus { border-color: var(--color-primary); outline: none; }

/* 底部 TabBar */
.tabbar {
  height: 56px;
  background: var(--bg-elevated);
  border-top: 1px solid var(--divider);
  display: flex;
}
.tabbar-item { color: var(--text-tertiary); }
.tabbar-item.active { color: var(--color-primary); }

/* 顶部导航栏 */
.topnav {
  height: 48px;
  background: var(--bg-base);
  border-bottom: 1px solid var(--divider);
  display: flex; align-items: center;
}

/* 列表项 */
.list-item {
  min-height: 52px;
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--divider);
}
.list-item .title { color: var(--text-primary); font-size: var(--font-size-body); }
.list-item .subtitle { color: var(--text-secondary); font-size: var(--font-size-secondary); }

/* 加载态（流光骨架） */
.skeleton {
  background: linear-gradient(90deg,
    var(--bg-card) 25%, var(--divider) 50%, var(--bg-card) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite linear;
  border-radius: var(--radius-card);
}

/* 空状态插画占位 */
.empty-state {
  display: flex; flex-direction: column; align-items: center; gap: var(--space-3);
  color: var(--text-tertiary); font-size: var(--font-size-secondary);
}
.empty-state svg { stroke: 1.5; color: var(--text-tertiary); } /* 线稿插画，Tabler 风 */
```

### 4.3 阅读页专属组件

```css
/* 仿真翻页控件 */
.page-turn {
  width: 40px; height: 40px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--divider);
  background: var(--bg-elevated);
  color: var(--text-secondary);
}
.page-turn svg { stroke: 1.5; }

/* 进度条（细） */
.progress {
  height: 3px;
  background: var(--color-primary-soft);
  border-radius: var(--radius-pill);
}
.progress-fill {
  height: 100%;
  background: var(--color-primary);
  border-radius: var(--radius-pill);
  transition: width var(--duration-slow) var(--ease-out);
}

/* 设置面板（底部抽屉） */
.reader-panel {
  background: var(--bg-elevated);
  border-radius: var(--radius-card-lg) var(--radius-card-lg) 0 0;
  animation: panel-slide-up var(--duration-slow) var(--ease-out);
}
```

---

## 5. 动效令牌（Motion Tokens）

```css
:root {
  --ease-standard: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in-out-soft: cubic-bezier(0.65, 0, 0.35, 1);
  --duration-fast: 150ms;
  --duration-base: 200ms;
  --duration-slow: 300ms;
}

/* 点击微缩放（全局统一） */
.tap { transition: transform var(--duration-base) var(--ease-standard); }
.tap:active { transform: scale(0.96); }

/* 页面转场：左右平滑渐变 */
@keyframes page-slide-in {
  from { opacity: 0; transform: translateX(16px); }
  to   { opacity: 1; transform: translateX(0); }
}

/* 卡片上浮 + 阴影柔化 */
@keyframes card-float {
  from { transform: translateY(0);    box-shadow: var(--shadow-card); }
  to   { transform: translateY(-2px); box-shadow: var(--shadow-card-hover); }
}

/* 面板缓动上滑 */
@keyframes panel-slide-up {
  from { transform: translateY(100%); }
  to   { transform: translateY(0); }
}

/* 加载流光 */
@keyframes shimmer {
  from { background-position: -200% 0; }
  to   { background-position: 200% 0; }
}

/* 仿真翻页柔滑过渡（阅读页） */
@keyframes page-flip {
  from { transform: rotateY(-12deg); opacity: 0.6; }
  to   { transform: rotateY(0deg);   opacity: 1; }
}
```

---

## 6. 禁止项（Anti-Slop 红线清单）

- ❌ 高饱和大红大绿（功能色一律低饱和克制）
- ❌ 厚重渐变（仅允许加载流光的功能性渐变）
- ❌ 立体阴影 / 投影浮雕（阴影仅极浅或 none）
- ❌ 繁杂描边 / 多重边框（卡片至多 1px 极细浅灰边）
- ❌ 花里胡哨装饰元素 / 图标混用多套风格
- ❌ 图标抖动、突变、夸张动画（统一 200ms 微缩放 + 透明度渐变）
- ❌ 开屏、弹窗闪烁、生硬页面切换

---

## 7. 主题切换实现说明（无闪烁）

**① 首屏防闪烁（FOUC）**：在 `index.html` 的 `<head>` 内联脚本，渲染前即写入 `data-theme`，避免默认白底闪烁。

```html
<script>
  (function () {
    try {
      var t = localStorage.getItem('cdread-theme') || 'light';
      document.documentElement.setAttribute('data-theme', t);
    } catch (e) {}
  })();
</script>
<meta name="color-scheme" content="light dark" />
```

**② 状态管理**：Zustand（persist）保存 `theme`，组件内 `useEffect` 同步 `document.documentElement.dataset.theme`，与本地存储一致。

**③ 无过渡闪烁约定**：主题变量切换**不加** `transition`（否则背景/文字会渐变闪一下）；仅在卡片、面板等局部交互元素保留动效。阅读页切换主题走「瞬时换肤 + 轻微淡入」而非色值渐变。

```tsx
useEffect(() => {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('cdread-theme', theme);
}, [theme]);
```

> 支持 `data-theme="light | frost | sepia | dark"` 四套背景体系无缝切换，阅读场景切换零闪烁。

---

**一句话**：这份令牌把 readme 中散落的品牌条款收敛为「一套变量 + 一套组件规范 + 一套克制动效」，让原型在配色、层级、留白、图标、转场上都严格落在同一语言内，从而不简陋、具备统一的品牌级质感。
