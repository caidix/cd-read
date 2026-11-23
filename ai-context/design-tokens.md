# design-tokens.md — 设计 Token 体系

> **职责**：本项目的颜色 / 间距 / 字号 / 圆角 / 阴影 / 层级等视觉量的**唯一真源**，以及「什么值可以写在哪里」的判定规则。
> 按 `##` 标题定位，命中章节才读（见 `AGENTS.md` §二）。
>
> **为什么单独成文件**：`rules/frontend.md` 说「必须用 Token」，但 agent 不知道 Token 有哪些、叫什么、哪些值可以直接写。
> 只有把清单列出来，「用 Token」才是可执行的；否则这句话会退化成一句无法落地的口号。

## Token 真源位置

**唯一真源**：`src/styles/theme.css`（不是根目录的 `design-tokens.md`——后者是规范说明文档，前者才是代码里实际生效的变量定义）。

- `:root` 定义全局默认令牌（主色 / 辅助色 / 功能色 / 排版 / 间距 / 圆角 / 阴影 / 动效 / 热力）。
- 四套主题块覆盖语义色：`[data-theme='light|frost|sepia|dark']`（`theme.css:103/118/132/152`）。
- 阅读页主题块：`[data-reader-theme='light|frost|sepia|dark']`（`theme.css:183/203/223/243`），覆盖 `--reader-*` 并同步覆盖全局语义背景/文字变量，避免控件栏割裂。**取值已与全局主题统一**（都来自 `useSettingStore.theme`，2026-11-23 修复），不再是独立配置。
- **切换方式**：`data-theme` 属性切换（非 class）。首屏防闪烁脚本在 `index.html:21-22` 读 localStorage `cdread-theme`；`App.tsx:37-39` 的 `useEffect` 写 `document.documentElement.setAttribute('data-theme', theme)`；`useSettingStore` persist 保存（`useSettingStore.ts:25`）。
- **sop.config.json 已登记**：`colorAllowPatterns` 豁免 `src/styles/theme.css`（token 真源定义色值不算违规）。

## Token 命名体系

命名以**语义优先**为主，局部保留层级缩写（`-primary/-secondary/-weak` 表用途层级）。两套前缀并存：`--color-*`（品牌/功能色）、`--text-*`/`--bg-*`（语义表面色）、`--reader-*`（阅读域专用）。

| 族 | 命名规则 | 示例 |
|------|---------|------|
| 颜色 | 语义优先：`--color-*`（品牌/功能）、`--text-*`（文字四阶）、`--bg-*`（表面层级）、`--divider*` | `--color-primary`、`--bg-card`、`--text-secondary` |
| 间距 | 固定步进 xs/sm/md/lg/xl/2xl，不写任意倍数 | `--space-md` |
| 字号 | 语义层级缩写（`fs-*`，输入 `--fs-input` 独立不可并入正文） | `--fs-body` |
| 圆角 | sm/md/lg/xl 按用途 | `--radius-lg` |
| 阴影 | `--shadow-card*` / `--shadow-float`，极浅或 none | `--shadow-card-hover` |
| 动效 | `--ease-standard` / `--duration-fast` | `--duration-base` |
| 阅读域 | `--reader-*` 独立于全局主题 | `--reader-bg` |
| 热力 | `--heat-0..4`（按主题各自覆盖，见已知例外） | `--heat-2` |

> **判据**：新 token 的名字能否回答「这个值**用来干什么**」而非「它长什么样」。
> 注意：实现里是 `--fs-*` / `--space-xs..2xl`，不是根目录规范文档里写的 `--font-size-*` / `--space-1..10`；**以实现为准**。

## 当前 Token 清单

> 下表为 **light 默认取值**；深色/护眼值见 `theme.css` 对应主题块。只列真实存在的 token。

| Token | 用途 | 取值（light 默认） |
|-------|------|------|
| `--color-primary` | 主品牌色（按钮/强调） | `#4080FF` |
| `--color-primary-hover` / `-active` / `-disabled` | 主色交互态 | `#2F6FE6` / `#2A63D0` / `#A9C2FF` |
| `--color-primary-soft` | 主色浅底（主题各自覆盖） | `#EAF1FF` |
| `--color-mint` / `-soft` | 辅助色（成功/热力） | `#7FC9A8` / `#E8F6EF` |
| `--color-fog` / `--color-fog-border` | 雾灰表面/描边 | `#F4F5F7` / `#E8EAED` |
| `--color-cream` | 米白表面 | `#FAFAF8` |
| `--color-success` / `-soft` | 成功反馈 | `#5BB98C` / `#E8F6EF` |
| `--color-warning` / `-soft` | 警告反馈 | `#D9A441` / `#FBF1DC` |
| `--color-error` / `-soft` / `-soft-active` | 错误反馈/危险操作按下态 | `#D9746B` / `#FBE9E7` / `#f2dcd8` |
| `--text-primary` / `-secondary` / `-tertiary` / `-placeholder` | 文字四阶（主题覆盖） | `#1A1A1A` / `#666666` / `#737373` / `#CCCCCC` |
| `--bg-base` / `--bg-card` / `--bg-elevated` | 页面/卡片/浮层表面（主题覆盖） | `#FFFFFF` / `#FAFAFB` / `#FFFFFF` |
| `--divider` / `--divider-strong` | 分隔线常规/强调（主题覆盖） | `#EDEFF2` / `#E2E5EA` |
| `--font-sans` | 全局字体栈 | `-apple-system, "PingFang SC", ...` |
| `--fs-display` / `-title` / `-subtitle` / `-body` / `-caption` / `-label` / `-input` | 字号层级（input 固定 16px 防 iOS 缩放） | `28/20/17/15/13/12/16px` |
| `--fw-regular` / `-medium` / `-semibold` | 字重 | `400/500/600` |
| `--lh-tight` / `-normal` / `-relaxed` | 行高 | `1.3/1.6/1.9` |
| `--space-xs/sm/md/lg/xl/2xl` | 间距步进 | `4/8/12/16/24/32px` |
| `--radius-sm/md/lg/xl` | 圆角 | `8/12/16/24px` |
| `--shadow-card` / `-hover` / `--shadow-float` | 阴影层级（极浅/无） | `none` / `0 2px 12px rgba(26,26,26,.06)` / `0 4px 20px rgba(26,26,26,.10)` |
| `--ease-standard` / `-out` | 缓动曲线 | `cubic-bezier(...)` |
| `--duration-fast/base/slow` | 动效时长 | `150/240/360ms` |
| `--mask-bg` | 遮罩背景 | `rgba(15,16,20,.4)` |
| `--bg-hover` | 跨主题按下态底色（主题覆盖） | `rgba(26,26,26,.06)` |
| `--heat-0..4` | 热力等级（主题各自重声明） | `color-mix(...)` / `var(--color-*)` |
| `--reader-bg` / `--reader-text` / `--reader-text-weak` | 阅读页背景/正文/弱文字（阅读主题覆盖） | `#FFFFFF` / `#1A1A1A` / `#666666` |
| `--reader-fs` / `--reader-lh` | 阅读正文字号/行高 | `18px` / `1.9` |
| `--text-on-primary` | 主色/深色底上的恒定白字（按钮/徽标/开关/选中态，四主题不变） | `#FFFFFF` |
| `--sw-light/frost/sepia/dark` | 设置页主题选择器色块（展示各主题背景色，不随当前主题变化） | `#FFFFFF`/`#F4F5F7`/`#F7F1E3`/`#0E0E10` |
| `--scrim-toast` / `--scrim-cover-title` | Toast 蒙层 / 封面标题渐变遮罩 | `rgba(20,22,28,.92)` / `rgba(0,0,0,.25)` |
| `--text-shadow-overlay` | 封面标题文字阴影 | `rgba(0,0,0,.4)` |
| `--shadow-knob` / `--shadow-drawer` / `--shadow-chip-primary` | 开关滑块 / 抽屉 / 主色选中 chip 阴影 | rgba 阴影值 |
| `--glint-light` / `--glint-transparent` | 高光渐变起止色 | `rgba(255,255,255,.07)` / 透明 |
| `--text-quaternary` | 四级弱化文字（时间/空态提示） | `#BBBBBB` |
| `--color-primary-light` | 主色浅（未选中 Tab 描边） | `#80B0FF` |
| `--dim-overlay` | 全局亮度调节黑色遮罩（`.app-brightness-overlay`，Shell 顶层 fixed，非仅阅读页） | `#000000` |

## 工具类映射覆盖度

本项目**不使用 Tailwind / UnoCSS**，无工具类映射层——CSS 变量是 token 的唯一消费形态，`var(--token)` 即合规写法，不存在「方括号形式比字面量更长」的映射缺口。

| 映射方式 | 已映射 | 缺口 |
|---------|--------|------|
| CSS 变量（`var(--token)`） | 全部 token 族（颜色/排版/间距/圆角/阴影/动效/阅读/热力） | 无 |
| Tailwind theme.extend / @theme | 不适用（项目未引入 Tailwind） | 不适用 |

> **强制规则**：若未来引入 Tailwind，新增 token 时必须同步补工具类映射。当前无映射层，本节无缺口。

## 硬编码值判定（三分类）★

> **这是本文件最核心的一节。** 「禁止硬编码」是一句无法执行的口号——
> 因为不同性质的硬编码，正确处理方式完全相反。
> 判定的依据是**这个值表达的是什么**，而不是**它出现在哪种语法里**。

### A 类：颜色字面量 —— 应当禁止

**形态**：本项目里是 `src/**/*.css` 里的裸 hex / `rgba()`（如 `color: #fff;`），以及 TSX 里 inline style 的色值字符串（如 `Mine.tsx:54` 的 `color: '#fff'`）。项目未用 Tailwind，故无 `-[#hex]` 形态。

**处理**：必须替换为 `var(--token)`。同一颜色值出现 ≥2 处即为「该建 Token」的信号。

**前提**：本节禁令只有在「当前 Token 清单」覆盖了对应场景时才可执行。
若某个场景没有对应 token（如某个特殊反馈色尚未建），则**先建 Token 再禁**，否则 agent 无路可走，只会自己造 token 污染本表。

### B 类：Token 引用 —— 合规，不要误伤

**形态**：`var(--color-primary)` / `var(--bg-card)` 等 CSS 变量引用形式。

**处理**：**允许**。这是本项目的标准合规写法。

### C 类：几何 / 变体任意值 —— 合法，不要禁止

**形态**：`env(safe-area-inset-bottom)`、`calc(...)`、`color-mix(...)`（热力令牌用）、响应式尺寸计算。

**处理**：**允许**。这些是 CSS 原生能力或框架没有对应 token 的场景，禁掉只会把代码逼向魔数。

> **判定口诀**：颜色字面量 = 违规；Token 引用 = 合规；几何与变体 = 合规。
> 若某条规则把这三类一起禁了，说明它过宽，需要按本节拆分。

### 提升信号（重复即建 Token）

同一字面量在项目中出现 **≥2 次** → 建 Token（或映射已有 Token）。
**注意**：`theme.css` 里的重复是**四主题各自声明同一语义变量**（合规 token 真源），不算提升信号；下表只列 token 定义块之外的散落硬编码。

| 字面量 | 出现次数（定义块外） | 应提升为 |
|--------|---------|---------|
| `#fff` / `#FFFFFF` | 11（components.css）+ 3（reader/global.css）+ 1（Mine.tsx:54 inline style） | `var(--text-primary)` 深主题场景 / `var(--bg-base)` 背景场景，按语义选择 |
| `rgba(0,0,0,0.06)` | 2（components.css:1178/1248） | `var(--bg-hover)`（已有 token） |
| `rgba(0,0,0,0)` | 3（reader.css:32/40、components.css:1736） | 透明色无对应 token，属 C 类合法，不提升 |

## 已知例外

- **`src/styles/theme.css` 整文件**：token 定义真源，四主题块内的裸色值是变量定义，不是违规。已在 `sop.config.json` 的 `colorAllowPatterns` 登记豁免。
- **阅读页 `--reader-*` 色值块**：主题配置已统一到 `useSettingStore`（用户不分别设置），但 CSS 仍用独立属性块覆盖 `--reader-*` 以避免控件栏割裂——块内色值等价于 token 定义，已随 `theme.css` 一并豁免。
- **（2026-11-23 已清理）**：原本 `components.css`/`reader.css`/`global.css` 有 14 处裸 `#fff`、15 处 rgba、`var(--x, fallback)` 兜底色，已全部提升为 `--text-on-primary`/`--sw-*`/`--scrim-*`/`--shadow-*` 等 token，并从 `sop.config.json` 的 `colorAllowPatterns` 移除样式文件豁免——**样式层硬编码色值门禁现已生效**，勿再新增裸色值。

每条例外都有明确原因；没有原因的例外会被后续当成漏洞删掉。

## 改动本表时的纪律

- [ ] 新增 token 前先确认「语义命名」而非外观命名
- [ ] 新增 token 同时补工具类映射（除非记入「已知例外」）
- [ ] 改动 token 取值时，检查 `rules/frontend.md`「已知陷阱」是否有依赖该 token 深色模式的约定
- [ ] 提升字面量为 token 后，同步在下方「提升信号」表记录来源
