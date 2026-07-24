# CD-Read 阅读后续功能 ·《设计规格说明书（Design Spec）》

> 设计系统专家：彩格调（Cai）｜依据：`design-tokens.md` v1.2 + 现有 `cd-read-prototype.html` 同构
> 画布：375×812 单文件原型｜四主题无闪烁（light / frost / sepia / dark）｜Tabler 内联图标（stroke 1.5 / fill none / currentColor）

---

## 0. 变量口径说明（先读这一段，避免偏差）

现有原型与 `design-tokens.md` 在**变量命名**与个别数值上已存在实装差异。由于新原型必须与现有原型「同构、零偏差」，本规格**一律以现有原型 `:root` 中的实装变量名为准**（语义与 design-tokens.md 一一对应）。关键差异与口径：

| 维度 | design-tokens.md（语义源） | 现有原型（实装·新原型准绳） |
|---|---|---|
| 字号 | `--font-size-body:16px` 等 | `--fs-body:15px` / `--fs-title:20px` / `--fs-subtitle:17px` / `--fs-caption:13px` / `--fs-label:12px` / `--fs-display:28px` |
| 间距 | `--space-1…10` | `--space-xs:4 / sm:8 / md:12 / lg:16 / xl:24 / 2xl:32` |
| 圆角 | `--radius-card:12 / card-lg:16 / button:10 / tag:6 / icon:8 / pill:999` | `--radius-sm:8 / md:12 / lg:16 / xl:24`（胶囊复用 `999px`） |
| 动效 | `--duration-fast:150 / base:200 / slow:300` | `--duration-fast:150 / base:240 / slow:360`；`--ease-out:cubic-bezier(0.16,1,0.3,1)` |
| 阅读正文 | `--reading-font-size:18 / line-height:1.9` | 用 `--reader-fs`(默认18px) / `--reader-lh`(默认1.9) 内联变量 |

**结论**：下文中所有令牌引用使用原型实装名（如 `--fs-body`、`--radius-md`、`--space-lg`）。个别「设计令牌标注 16px、原型实装 15px」之处，以原型 15px 为准，保证零偏差。

---

## 1. 品牌锁定声明（不选型）

- ✅ **不引入任何第三方设计系统**。CD-Read 已通过 `design-tokens.md` 与现有原型锁定完整视觉语言（主色 #4080FF、薄荷辅色、四主题、Tabler 图标、克制动效），本身即一份品牌级 Design Brief。
- ✅ **所有色彩 / 排版 / 间距 / 圆角 / 阴影 / 动效数值均以 design-tokens.md + 现有原型 `:root` 为准**，本规格仅做「新增组件的令牌化扩展」，不新造数值。
- ✅ **复用既有关键帧与缓动曲线**：`page-slide-in`、`panel-slide-up`、`pop-in`、`shimmer`、`page-flip`、`float-up`；缓动 `--ease-standard` / `--ease-out`；时长 `--duration-fast/base/slow`。新增组件**不新增关键帧、不引入弹性/回弹动画**。
- ✅ **四主题无缝切换沿用现有无闪烁机制**：FOUC 脚本写入 `data-theme`；主题变量切换**不加 transition**（避免色值渐变闪一下）。新增组件配色一律引用主题变量（`--bg-*` / `--text-*` / `--color-*` / `--divider-*`），从而自动适配四主题，无需逐组件写主题样式。

---

## 2. 令牌复用清单（新增组件零硬编码）

> 铁律：**新增组件不得出现任何硬编码十六进制色值 / 固定 px 字号 / 自写 box-shadow / 自写 @keyframes**。一切引用下列令牌。

### 2.1 色彩变量（必复用）
`--color-primary` / `--color-primary-hover` / `--color-primary-active` / `--color-primary-disabled` / `--color-primary-soft`
`--color-mint` / `--color-mint-soft` / `--color-fog` / `--color-fog-border` / `--color-cream`
`--color-success`(+`-soft`) / `--color-warning`(+`-soft`) / `--color-error`(+`-soft`)

### 2.2 主题背景与文字（四主题自动映射，禁止写死）
`--bg-base` / `--bg-card` / `--bg-elevated` / `--divider` / `--divider-strong`
`--text-primary` / `--text-secondary` / `--text-tertiary` / `--text-placeholder`

### 2.3 排版与字重
`--font-sans`；`--fs-display/title/subtitle/body/caption/label`；`--fw-regular/medium/semibold`；`--lh-tight/normal/relaxed`
阅读正文：`--reader-fs`（默认18px）、`--reader-lh`（默认1.9）

### 2.4 间距 / 圆角 / 阴影
`--space-xs(4)/sm(8)/md(12)/lg(16)/xl(24)/2xl(32)`
`--radius-sm(8)/md(12)/lg(16)/xl(24)`（胶囊用 `999px`）
`--shadow-card(none)` / `--shadow-card-hover` / `--shadow-float`（**仅此三枚**，新组件浮层只用 `--shadow-float`）

### 2.5 动效
`--ease-standard` / `--ease-out`；`--duration-fast(150)/base(240)/slow(360)`
复用关键帧：`page-slide-in` / `panel-slide-up` / `pop-in` / `shimmer` / `page-flip` / `float-up`

### 2.6 既有 class（直接复用，不重写）
容器：`.phone .screen .statusbar .viewport .view .scroll`
导航：`.topnav .topnav-title .topnav-actions .icon-btn`
图标：`.icon .icon-sm .icon-lg`
基础：`.card .btn .btn-primary .btn-secondary .btn-block .btn[disabled] .tag .tag-mint .tag-neutral`
列表：`.list-item .li-main .li-title .li-sub .li-icon .switch .switch.on`
进度/空态：`.progress .progress-fill .empty-state .es-icon .es-title .es-sub .section-head`
工具：`.muted .ellipsis .tap`
底栏：`.tabbar .tabbar-item(.active)`
书架：`.book-grid .book-card .cover .cover-title .book-title .book-author`
搜索：`.search-box .tag-row .chip`
详情：`.detail-hero .detail-cover .detail-info .d-author .d-tags .detail-intro .detail-actions`
阅读：`.reader .reader-content-wrap .reader-content .reader-dim .reader-ui(.show) .reader-top .reader-bottom .reader-progress .reader-nav .reader-page-btn .reader-tap-zone`
面板：`.sheet-mask(.open) .sheet(.open) .sheet-grip .sheet-title .setting-row .sr-label .sr-ctrl .stepper .val .field .sheet-actions`
主题：`.theme-popover .theme-row .theme-grid .theme-opt .sw .tn .sw-light/.sw-frost/.sw-sepia/.sw-dark`
提示：`.toast`
骨架：`.shimmer .sk-line .sk-block`；上浮：`.float-up`

### 2.7 既有关键帧
`page-slide-in` `panel-slide-up` `pop-in` `shimmer` `page-flip` `toast-in` `float-up`

### 2.8 已存在图标（直接 `<use>`，不重画）
`ic-books ic-movie ic-stack ic-user ic-search ic-plus ic-book ic-settings ic-file-text ic-check ic-x ic-chevron-left ic-chevron-right ic-device-mobile ic-cloud-download ic-brightness ic-sun ic-moon ic-cloud ic-trash ic-info ic-list ic-refresh`

---

## 3. 新增组件令牌规格（核心产出）

> 每个组件给出：class 名 / 结构 / 尺寸间距 / 圆角 / 配色映射 / 状态 / 主题适配 / 所需图标。所有数值引用 §2 令牌。

### 3.1 TTS 听书控制条 `.tts-bar`
- **结构**：锚定 `.reader-content-wrap` 底部（与 `.reader-bottom` 同位置，TTS 激活时显示）。两行：上行为进度，下行为控制。
- **容器**：`position:absolute;left:0;right:0;bottom:0;z-index:30;` `background:linear-gradient(rgba(0,0,0,0),var(--bg-elevated));` `padding:12px 16px calc(18px + env(safe-area-inset-bottom,0));` 出现时 `animation:panel-slide-up var(--duration-slow) var(--ease-out)`（或挂 `.reader-ui.show` 机制）。
- **进度行** `.tts-progress`：复用 `.progress`(高4px) + 左右 `.tts-time`(var(--fs-label),var(--text-secondary))，填充 `.progress-fill`。
- **控制行** `.tts-controls`：`display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px;`
  - 上段/下段：`.tts-btn`（复用 `.icon-btn` 规格，38×38，圆角50%，色 `--text-secondary`，`:active` 变 `--color-primary-soft` 底 + `--color-primary`）
  - 播放/暂停：`.tts-play` `width:46px;height:46px;border-radius:999px;background:var(--color-primary);color:#fff;` 内嵌 `ic-player-play` / `ic-player-pause`；`:active{transform:scale(.96);background:var(--color-primary-active);}`
  - 倍速：`.tts-speed` 文本按钮，显示「1.0×」，样式同 `.chip`（bg `--bg-card`、1px `--divider`、圆角999、padding 4px 10px、var(--fs-caption) `--text-secondary`）；点击循环 0.75/1.0/1.25/1.5×。
  - 语音：`.tts-btn` 内 `ic-headphones`（点击弹出语音选择 sheet，复用 `.sheet`）
  - 关闭：`.tts-btn` 内 `ic-x`
- **播放态当前句高亮**（阅读正文中）：`.tts-sentence.tts-active{background:var(--color-primary-soft);color:var(--color-primary);border-radius:4px;}`
- **主题适配**：控制条背景为渐变到 `--bg-elevated`，四主题自动正确；播放按钮主色四主题一致；`.tts-sentence.tts-active` 在 dark 下 `--color-primary-soft=#1E2A45` 反白文字 `--color-primary` 仍清晰。
- **图标**：`ic-player-play ic-player-pause ic-player-track-prev ic-player-track-next ic-headphones ic-gauge(倍速标识可选) ic-x`

### 3.2 文本选择工具条 `.sel-toolbar`
- **结构**：浮动于选区上方的小药丸条，出现在 `.reader-content-wrap` 内（`position:absolute`，由 JS 定位）。
- **容器**：`display:flex;gap:2px;background:var(--bg-elevated);border:1px solid var(--divider);border-radius:var(--radius-md);padding:4px 6px;box-shadow:var(--shadow-float);` 出现 `animation:pop-in var(--duration-fast) var(--ease-out)`。
- **小三角**：`.sel-toolbar::after`（向下 caret，`border` 用 `--bg-elevated`/`--divider` 实现），指向选区。
- **按钮** `.sel-btn`：复用 `.icon-btn` 尺寸缩至 34×34，`var(--fs-caption)` 图标；默认色 `--text-secondary`，`:active` 同 `.icon-btn:active`（`--color-primary-soft` 底 + `--color-primary`）。
- **功能按钮**：高亮(`ic-highlight`) / 笔记(`ic-pencil`) / 复制(`ic-copy`) / 书签(`ic-bookmark`)。
- **主题适配**：浮层用 `--bg-elevated`+`--shadow-float`，dark 下 `--shadow-float` 已覆盖为深色阴影，无需额外处理。

### 3.3 批注高亮气泡 + 高亮样式
- **文内高亮样式**（两种，必须可切换）：
  - `.hl-primary{background:var(--color-primary-soft);}`（蓝系）
  - `.hl-mint{background:var(--color-mint-soft);}`（薄荷系）
  - 内联 `<mark>` 语义，无圆角或 `border-radius:3px`，文字保持 `--text-primary`。
- **气泡** `.note-bubble`：锚定高亮处，`position:absolute;background:var(--bg-elevated);border:1px solid var(--divider);border-radius:var(--radius-md);padding:var(--space-md);box-shadow:var(--shadow-float);max-width:280px;` 出现 `animation:pop-in ...` + 可叠加 `.float-up`。
- **结构**：头部 `.note-bubble-head`（作者/时间，`var(--fs-caption)` `--text-tertiary`）+ 正文 `.note-bubble-text`(`var(--fs-body)` `--text-primary`)+ 操作行 `.note-bubble-actions`（编辑 `ic-pencil`、删除 `ic-trash`、高亮类型切换 `ic-highlight`，均 `.icon-btn` 规格）+ 小三角 caret 同 3.2。
- **主题适配**：纯令牌引用，自动适配；气泡在 dark 下用 `--bg-elevated(#222226)` 浮于 `#0E0E10` 之上，对比足够。

### 3.4 全书搜索浮层 `.book-search`
- **结构**：覆盖 `.reader-content-wrap` 的全屏浮层（`z-index:35`）。顶部 `.topnav`（返回 `ic-x` + 标题「全书搜索」），其下 `.search-box`（复用），其下可滚结果 `.bs-list`。
- **遮罩**：`.book-search-mask{position:absolute;inset:0;background:rgba(15,16,20,.4);}`（同 `.sheet-mask` 透明度与渐显）。面板 `animation:page-slide-in` 或 `panel-slide-up`。
- **结果项** `.bs-item`（复用 `.list-item`）：左 `li-icon`(`ic-search`) + `li-main`（章节名 `li-title` + 摘录 `li-sub`，摘录中命中词用 `<mark class="hl-find">`）+ 右侧定位 `ic-chevron-right`。
- **命中高亮** `.hl-find{background:var(--color-warning-soft);color:var(--text-primary);border-radius:3px;}`（用 warning-soft 与批注高亮的 primary/mint 区分，避免混淆）。
- **主题适配**：全令牌；warning-soft 四主题一致（sepia 下 `#FBF1DC` 暖黄，与米黄底协调）。

### 3.5 目录抽屉（通用侧抽屉 `.drawer`）
- **通用抽屉**（供目录 + 书签复用）：
  - `.drawer-mask{position:absolute;inset:0;background:rgba(15,16,20,.4);opacity:0;pointer-events:none;transition:opacity var(--duration-base) var(--ease-standard);z-index:42;}` `.drawer-mask.open{opacity:1;pointer-events:auto;}`
  - `.drawer{position:absolute;top:0;right:0;bottom:0;width:84%;max-width:320px;background:var(--bg-elevated);border-left:1px solid var(--divider);transform:translateX(100%);transition:transform var(--duration-slow) var(--ease-out);z-index:43;display:flex;flex-direction:column;}` `.drawer.open{transform:translateX(0);}`
- **目录内容** `.toc`：
  - 头部 `.drawer-head`（标题「目录」+ 关闭 `ic-x`，复用 `.topnav` 内 `.icon-btn`）
  - 整体进度 `.toc-progress`：一行「整体进度」+ `.progress`(4px) + `.pct`(`var(--fs-label)` `--text-secondary`)；填充 `--progress-fill`
  - 章节列表 `.toc-list`（可滚）：每项 `.toc-item`（复用 `.list-item`）
    - **已读**：`li-icon` 用 `ic-check` 色 `--color-primary`，右标 `<span class="muted">已读</span>`(`var(--fs-label)`)
    - **上次**：右标 `.tag.tag-mint`「上次」
    - **当前章**：整行 `background:var(--color-primary-soft);` `li-title` 色 `--color-primary`
    - **未读**：默认
- **主题适配**：抽屉用 `--bg-elevated`+`--divider`，四主题自动；当前章高亮在 dark 下 `--color-primary-soft=#1E2A45` 蓝底反白，清晰。

### 3.6 书签列表抽屉 `.bm-drawer`
- 复用 `.drawer` + `.drawer-mask`，头部标题「书签」。
- **书签项** `.bm-item`（复用 `.list-item`）：`li-icon`(`ic-bookmark`，色 `--color-primary`) + `li-main`（章节名 `li-title` + 摘录/页码 `li-sub`) + 删除 `.icon-btn`(`ic-trash`)。
- **空态**：复用 `.empty-state`（`ic-bookmark` + 「还没有书签」+ 副文案）。
- 可按月/章分组（`.section-head` 分组标题），均为令牌驱动。

### 3.7 阅读数据总览卡（2×2）`.stat-grid`
- 容器 `.stat-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:var(--space-md);margin-top:var(--space-lg);}`
- 单卡 `.stat-card`（复用 `.card`，`padding:var(--space-lg)`）：
  - `.stat-ic` 左上图标（34×34 圆角 `--radius-sm`，bg `--color-primary-soft` 色 `--color-primary`，如 `ic-clock/ic-books/ic-notebook/ic-flame`）
  - `.stat-num{font-size:var(--fs-display);font-weight:var(--fw-semibold);color:var(--text-primary);line-height:var(--lh-tight);}`（如「128h」「12 本」）
  - `.stat-label{font-size:var(--fs-caption);color:var(--text-tertiary);margin-top:var(--space-xs);}`
  - 可选趋势 `.stat-trend`（`var(--fs-label)`，升用 `--color-success`，降用 `--color-error`）
- 四卡示例：累计阅读时长 / 读完本数 / 当前在读 / 本周时长（或笔记数）。
- 主题适配：纯令牌，自动。

### 3.8 纯 CSS 柱状图 `.bar-chart`
- 容器 `.bar-chart{position:relative;padding:var(--space-lg) var(--space-md) var(--space-md);}`（包在 `.card` 内，标题用 `.section-head` 或 `.sheet-title` 风格）
- **网格/轴**：`.bar-grid{position:absolute;left:var(--space-md);right:var(--space-md);top:var(--space-lg);bottom:34px;}` 内含 3~4 条水平线 `height:1px;background:var(--divider);`
- **柱区** `.bar-row{position:relative;display:flex;align-items:flex-end;justify-content:space-between;gap:var(--space-sm);height:140px;}`
- **柱** `.bar{flex:1;max-width:22px;height:var(--h,40%);background:var(--color-primary);border-radius:var(--radius-sm) var(--radius-sm) 0 0;transition:background var(--duration-fast) var(--ease-standard);}`；`:active/:hover{background:var(--color-primary-active);}`
- **X 轴标签** `.bar-label{font-size:var(--fs-label);color:var(--text-tertiary);text-align:center;flex:1;}`
- **主题适配**：柱用 `--color-primary`（四主题一致）；网格用 `--divider`，dark 下自动为 `#2C2C30`，不刺眼。
- 图标：`ic-chart-bar`（卡片标题）

### 3.9 月历热力网格 `.heat-calendar`
- 定义**主题感知**热力令牌（建议追加到 `:root`）：
  ```css
  :root{ --heat-0:var(--bg-card); --heat-1:var(--color-primary-soft);
         --heat-2:var(--color-mint-soft); --heat-3:var(--color-mint); --heat-4:var(--color-primary); }
  [data-theme="dark"]{
    --heat-1:#1E2A45;
    --heat-2:color-mix(in srgb, var(--color-mint) 26%, var(--bg-card));
    --heat-3:color-mix(in srgb, var(--color-mint) 52%, var(--bg-card));
    --heat-4:color-mix(in srgb, var(--color-primary) 82%, var(--bg-card)); }
  ```
  （light/frost/sepia 沿用主定义；sepia 下 `--heat-2/3` 为薄荷浅/实色，落在米黄底上协调。）
- **网格** `.heat-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:var(--space-xs);}`（包在 `.card` 内，标题「阅读日历」+ `ic-calendar`）
- **单元格** `.heat-cell{aspect-ratio:1;border-radius:var(--radius-sm);background:var(--heat-0);}` 按阅读量映射 `--heat-1..4`
- **图例** `.heat-legend`：`少 → 多` 五个小方块复用 `.heat-cell` 依次 `--heat-0..4`，标签 `var(--fs-label)` `--text-tertiary`
- **周几行** 顶部 一二三四五六日（`var(--fs-label)` `--text-tertiary`）
- **交互**：`.heat-cell:active{transform:scale(.92);}`（复用 `.tap`），命中态 tooltip 显示当日时长
- 主题适配：见上 color-mix 暗色覆盖，确保 dark 下不出现亮白方块。

### 3.10 读完预计卡 `.estimate-card`
- 容器 `.estimate-card`（复用 `.card`，可带左侧大图标 `ic-target` 于 `--color-primary-soft` 圆角 `--radius-sm` 容器内）
- 内容：
  - 主文案 `.estimate-main{font-size:var(--fs-subtitle);font-weight:var(--fw-semibold);color:var(--text-primary);}`「预计 18 天读完」
  - 副文案 `.estimate-sub{font-size:var(--fs-caption);color:var(--text-secondary);margin-top:var(--space-xs);}`「已读 68% · 剩余 432 页 · 日均 24 页」
  - 进度 `.progress`(4px) + `.progress-fill` 显示已读百分比
  - 可选：目标日期 chip `.tag`「目标 5月20日」
- 主题适配：纯令牌。

### 3.11 导入中心通道卡 `.channel-grid`
- 容器 `.channel-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:var(--space-md);}`
- 单卡 `.channel-card`（复用 `.card` 外观，`display:flex;align-items:center;gap:var(--space-md);`）：
  - `.channel-ic{width:44px;height:44px;border-radius:var(--radius-lg);background:var(--color-primary-soft);color:var(--color-primary);display:flex;align-items:center;justify-content:center;flex:none;}`（图标 24px；「本地文件」可用 `--color-primary` 实底+白图标以区分主入口，其余用 soft 底）
  - `.channel-title{font-size:var(--fs-subtitle);font-weight:var(--fw-semibold);color:var(--text-primary);}`
  - `.channel-sub{font-size:var(--fs-caption);color:var(--text-tertiary);margin-top:2px;}`
  - 箭头 `.import-entry-arrow`(`ic-chevron-right`)
  - `:active` 复用 `.tap`（scale .96）
- **通道**：本地文件(`ic-folder`/`ic-file-text`) / WiFi传书(`ic-wifi`) / 云盘(`ic-cloud`) / 粘贴链接(`ic-link`) / 在线书源(`ic-world`) / 通用解析纠错(`ic-replace`)
- 顶部保留既有 `.import-entry`（「导入本地书籍」）作主入口，下方接 `.channel-grid`。

### 3.12 WiFi 传输页 `.wifi-page`
- 说明卡 `.card`：标题「WiFi 传书」+ 副文案「在同一 WiFi 下访问下方地址」。
- **地址** `.wifi-addr{font-family:var(--font-sans);font-size:var(--fs-subtitle);font-weight:var(--fw-semibold);color:var(--text-primary);letter-spacing:.02em;}` 显示 `192.168.x.x:8080`。
- **二维码** `.qr{width:160px;height:160px;margin:var(--space-lg) auto;border-radius:var(--radius-md);background:var(--bg-card);border:1px solid var(--divider-strong);display:grid;grid-template-columns:repeat(21,1fr);grid-template-rows:repeat(21,1fr);padding:10px;}` 内部小格 `.qr i{background:var(--text-primary);border-radius:1px;}`。由 JS 注入占位格阵，纯令牌。
- **同网提示** `.wifi-hint`：复用「信息条」样式（`ic-info` + `--color-primary-soft` 底 + `--text-secondary` 文字，圆角 `--radius-md`，padding `var(--space-sm) var(--space-md)`）。
- **传输进度** `.wifi-xfer`：每项 `<文件名> + .progress(4px) + 百分比/速度(var(--fs-label) --text-tertiary)`，复用 `.list-item` + `.progress` + `.progress-fill`。
- 主题适配：全令牌；二维码前景 `--text-primary` 在 dark 下为 `#ECECEC`，底 `#1A1A1D`，对比充足。

### 3.13 云盘选择页 `.cloud-page`
- 列表 `.cloud-list`（可滚），项 `.cloud-item`（复用 `.list-item`）：
  - `li-icon` 用**通用云图标 `ic-cloud`**
  - `li-main`：云盘名 `li-title` + 已用空间 `li-sub`
  - 右侧「选择」`.btn.btn-secondary`(小号，圆角999，padding 6px 12px) 或 `ic-chevron-right`
- 顶部 `.search-box`（筛选云盘，可选）+ `.section-head`「我的云盘」。

### 3.14 在线书源结果列表 `.src-result`
- 顶部筛选 `.tag-row` + `.chip`（复用，如「全部 / 起点 / 笔趣阁 / 番茄」）。
- 结果项 `.src-item`（复用 `.list-item`）：`li-icon`(`ic-book`) + `li-main`（书名 `li-title` + 作者 `li-sub`）+ 右侧 `.tag.tag-neutral`(来源) + 操作 `.icon-btn`(`ic-plus` 加入 / `ic-cloud-download` 下载)。
- 空态复用 `.empty-state`（`ic-world` + 「未找到书源结果」）。
- 解析纠错入口：列表顶部「通用解析」通道卡（见 3.11 `ic-replace`），点击进入纠错流程（见 3.15）。

### 3.15 乱码修复内联告警条 `.warn-bar`
- 容器 `.warn-bar{display:flex;align-items:flex-start;gap:var(--space-sm);background:var(--color-warning-soft);border-radius:var(--radius-md);padding:var(--space-sm) var(--space-md);margin:var(--space-md) 0;}`
- 图标 `.warn-bar .icon{color:var(--color-warning);flex:none;}`（`ic-info`）
- 文案 `.warn-bar-text{font-size:var(--fs-caption);line-height:1.6;color:var(--text-secondary);flex:1;}`
- 操作 `.warn-bar-action{color:var(--color-warning);font-weight:var(--fw-medium);font-size:var(--fs-caption);}`（文字按钮「修复」）
- **出现/消失**：`animation:float-up var(--duration-slow) var(--ease-out)` 进入；关闭淡出复用 `pop-in` 反向或简单 `display:none`。
- **场景**：导入预览页（格式/乱码）、阅读设置（编码切换）、在线书源解析失败。
- 主题适配：warning-soft 四主题一致；sepia 下 `#FBF1DC` 暖黄与米黄底协调。
- 变体（格式不支持）：可用 `--color-error-soft`+`ic-info`，用于「格式不支持」类错误。

### 3.16 批量选择模式 `.batch-mode`
- **进入**：书架 `.topnav` 右侧出现「选择」`.btn-text`（色 `--color-primary`）；进入后顶栏替换为 `.batch-bar`。
- **顶栏** `.batch-bar{height:48px;display:flex;align-items:center;justify-content:space-between;padding:0 var(--space-md);background:var(--bg-elevated);border-bottom:1px solid var(--divider);}`：左「取消」`.icon-btn`(`ic-x`) + 中「已选 N 项」(`var(--fs-subtitle)` `--text-primary`) + 右「全选」`.icon-btn`(`ic-select-all`)。
- **复选框** `.check{width:22px;height:22px;border-radius:999px;border:1.5px solid var(--divider-strong);background:var(--bg-card);display:flex;align-items:center;justify-content:center;flex:none;}` `.check.on{background:var(--color-primary);border-color:var(--color-primary);}` 内 `ic-check` 白色（仅 `.on` 显示）；`:active{transform:scale(.92);}`
- **卡片态**：`.book-card.selected .cover{outline:2px solid var(--color-primary);outline-offset:2px;}` 或整卡 `background:var(--color-primary-soft)`；封面左上角叠加 `.check`。
- **底部操作条** `.batch-actions{position:absolute;left:0;right:0;bottom:0;display:flex;gap:var(--space-sm);padding:var(--space-md) var(--space-lg) calc(var(--space-md) + env(safe-area-inset-bottom,0));background:var(--bg-elevated);border-top:1px solid var(--divider);}` 内含 `.btn-secondary`(删除 `ic-trash`) / `.btn-secondary`(加入书架 `ic-books`) / `.btn-primary`(合并/导出)；`z-index` 高于 `.tabbar`。
- 主题适配：全令牌；dark 下 `--bg-elevated(#222226)` 浮于 `#0E0E10`，清晰。

### 3.17 翻页 / 滚动模式切换 `.mode-toggle`（阅读设置补充）
- 分段控件 `.seg{display:inline-flex;background:var(--bg-card);border:1px solid var(--divider-strong);border-radius:999px;padding:3px;}` 内两项 `.seg-item{display:flex;align-items:center;gap:6px;padding:6px 14px;border-radius:999px;font-size:var(--fs-caption);color:var(--text-secondary);cursor:pointer;}` `.seg-item.active{background:var(--color-primary);color:#fff;}` 图标 `ic-arrows-up-down`(滚动) / `ic-book`(翻页)。
- 切换即改 `.reader-content` 为滚动（默认）或翻页（套用 `.page-flip` 关键帧 + 逐屏裁切），复用既有 `page-flip` 与 `--reader-fs/lh`。

### 3.18 贯穿式书籍进度 `.progress-list`（数据页复用）
- 数据页「在读本书」区块：每项 `.pl-item`（复用 `.list-item`）：封面缩略 `.cover`(小，宽40 圆角 `--radius-sm`) + `li-main`（书名 `li-title` + 最近阅读 `li-sub`）+ 底部 `.progress`(4px) + `.pct`(`var(--fs-label)` `--text-secondary`)。贯穿复用既有 `.progress/.progress-fill`，保证与书架卡片进度视觉一致。

---

## 4. 新增图标清单（补入 SVG 精灵）

> 规则：全部 `stroke="1.5" fill="none" stroke="currentColor"`（复用现有 `.icon` 的 CSS：`stroke-linecap:round;stroke-linejoin:round`）。品牌云盘图标统一用 `ic-cloud`，不引入第三方彩色 SVG。

| 图标名 | 用途 | 是否新增 | 备注 |
|---|---|---|---|
| `ic-wifi` | WiFi 传书 | 新增 | |
| `ic-qrcode` | 二维码入口/标识 | 新增 | 页内二维码用 CSS 格阵渲染，此图标仅作标识 |
| `ic-folder` | 本地文件通道 | 新增 | |
| `ic-link` | 粘贴链接通道 | 新增 | |
| `ic-world` | 在线书源通道/空态 | 新增 | |
| `ic-headphones` | 听书/语音 | 新增 | |
| `ic-player-play` | 播放 | 新增 | |
| `ic-player-pause` | 暂停 | 新增 | |
| `ic-player-track-prev` | 上一段 | 新增 | |
| `ic-player-track-next` | 下一段 | 新增 | |
| `ic-gauge` | 倍速标识（可选） | 新增 | |
| `ic-bookmark` | 书签（工具条/列表/空态） | 新增 | |
| `ic-highlight` | 高亮（工具条/气泡） | 新增 | |
| `ic-pencil` | 笔记（工具条/气泡） | 新增 | |
| `ic-notebook` | 笔记列表/数据卡 | 新增 | |
| `ic-calendar` | 月历热力标题 | 新增 | |
| `ic-clock` | 阅读时长数据卡 | 新增 | |
| `ic-chart-bar` | 柱状图标题 | 新增 | |
| `ic-flame` | 连续阅读/热力数据卡 | 新增 | |
| `ic-target` | 读完预计卡 | 新增 | |
| `ic-arrows-up-down` | 翻页/滚动模式切换 | 新增 | |
| `ic-select-all` | 批量全选 | 新增 | |
| `ic-replace` | 通用解析纠错通道 | 新增 | |
| `ic-copy` | 复制（选择工具条） | 新增 | |
| `ic-volume` | 语音选择（可选，与 headphones 二选一） | 新增 | |
| `ic-cloud` | 云盘通道/选择（通用替代品牌图标） | **已存在** | 直接复用，不重画 |
| `ic-cloud-download` `ic-search` `ic-plus` `ic-trash` `ic-info` `ic-x` `ic-check` `ic-list` `ic-refresh` `ic-chevron-left/right` `ic-book` `ic-books` `ic-stack` `ic-file-text` `ic-settings` `ic-brightness` `ic-sun` `ic-moon` | 各处复用 | **已存在** | 直接 `<use>` |

---

## 5. Anti-Slop 合规检查单（对照 design-tokens.md §6 红线）

| 红线 | 新组件易踩的坑 | 规避方式 |
|---|---|---|
| ❌ 高饱和大红大绿 | 热力图用了纯亮绿/亮红；告警条用刺眼红 | 功能色仅用令牌：primary/mint/warning(#D9A441)/error(#D9746B)/success；热力用 `--heat-*`(primary-soft→mint→primary)；告警用 warning-soft |
| ❌ 厚重渐变 | 卡片/抽屉加 linear-gradient 背景；TTS 条整块渐变 | 仅允许两处渐变：① 现有 `reader-top/bottom` 与 TTS 条的「到 `--bg-elevated` 的透明渐变」② `shimmer` 流光。其余组件纯色令牌 |
| ❌ 立体阴影/浮雕 | 浮层/气泡/抽屉自写 `box-shadow:0 8px 30px rgba(0,0,0,.25)` | 阴影只用 `--shadow-card(none)` / `--shadow-card-hover` / `--shadow-float`；`.sel-toolbar/.note-bubble/.drawer` 一律 `--shadow-float` |
| ❌ 多重边框 | 卡片同时加 border + 内描边；复选框加双层边 | 卡片至多 1px `--divider`；`.check` 仅 1.5px `--divider-strong`，选中改 `--color-primary` 填充，不叠加 |
| ❌ 图标混用/描边不一 | 云盘用品牌彩色 SVG；某图标 stroke 2 | 全部 Tabler、stroke 1.5、fill none、currentColor；云盘统一 `ic-cloud`；新图标入精灵，不内联散 SVG |
| ❌ 夸张动画/抖动 | 气泡弹跳、播放键旋转、进度条弹性 | 仅复用 `pop-in/panel-slide-up/page-flip/float-up/page-slide-in`；时长走 `--duration-fast/base/slow`；点击统一 `.tap` scale .96 |
| ❌ 开屏/切换闪烁 | 新组件写 `transition` 在主题变量上导致换肤渐变闪 | 新组件配色全引主题变量，**不**对 `--bg-*/--text-*/--color-*` 写 transition；主题切换零闪烁沿用 FOUC 脚本 |
| 字号/间距自创 | 随手写 `font-size:14px`、`padding:10px 15px` | 字号只用 `--fs-*`；间距只用 `--space-*`；圆角只用 `--radius-*` |
| 进度条过粗 | TTS/传输进度条做成 8~10px 粗条 | 细进度统一 4px（`.progress`），填充 `.progress-fill`，沿用既有 |
| 高亮对比度 | primary-soft/mint-soft 上文字看不清 | 高亮底上文字保持 `--text-primary`；dark 下 `--color-primary-soft=#1E2A45` + `--text-primary(#ECECEC)` 达 AA；sepia 下 `--color-primary-soft=#EAF1FF` 上 `--text-primary(#3D3528)` 达 AA |
| 数值口径漂移 | 用 design-tokens.md 的 `--space-4`/`--font-size-body:16px` 而非原型实装 | 严格用原型实装名（`--space-lg`/`--fs-body:15px` 等），保证与现有原型零偏差（见 §0） |

---

## 6. 给原型构建师的提示

1. **同构优先**：新增 CSS 一律追加到现有 `:root` 与 `<style>` 末尾；新变量（如 `--heat-*`）按 §3.9 追加并补 dark 覆盖；不改动既有变量名/值。
2. **结构复用**：TTS 条、选择工具条、气泡、抽屉、浮层均挂在 `.reader-content-wrap` 或 `.viewport` 内，沿用 `.view`/`.sheet` 的 `position:absolute` + `transform` 显隐机制与 `.open` 类约定。
3. **图标**：把 §4「新增」25 枚按现有 `<symbol>` 格式补入顶部 SVG 精灵（viewBox 0 0 24 24，路径取自 Tabler 同名字形，stroke 1.5）。
4. **主题**：所有新增组件无需写四套主题色——只要引用 `--bg-*`/`--text-*`/`--color-*`/`--divider-*`，即自动随 `data-theme` 切换且无闪烁；唯热力图需在 dark 下用 §3.9 的 `color-mix` 覆盖。
5. **不写完整 HTML**：本规格只定义令牌与 class 契约；请据此落地为与原型同构的单文件页面。

— 彩格调（Cai）· CD-Read 设计系统专家 · 完 —
