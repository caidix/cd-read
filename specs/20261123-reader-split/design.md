# spec: 20261123-reader-split — design

状态：已交付

## 2. design.md（方案）

### 关键文件

| 文件 | 改动类型 | 说明 |
|------|----------|------|
| `src/lib/readerUtils.ts` | 新增 | 纯函数：`splitSentences`/`escapeRegExp`/`formatSleep`/`parseBlockHeading`/`isSeparator`/`makeSnippet` + `READER_THEMES`/`TTS_RATES` 常量 + `DrawerTab` 类型 |
| `src/components/reader/Highlighted.tsx` | 新增 | `renderHighlights(text, anns)`（返回 JSX，需 .tsx） |
| `src/hooks/useTts.ts` | 新增 | TTS 相关 state + refs + handlers + effect 整段搬家，入参 `paragraphs`/`loading`/`ttsRate` |
| `src/components/reader/TtsBar.tsx` | 新增 | TTS 条 UI（26 行） |
| `src/components/reader/SelectionToolbar.tsx` | 新增 | 选择工具条（21 行） |
| `src/components/reader/NoteBubble.tsx` | 新增 | 批注气泡（25 行） |
| `src/components/reader/SleepPill.tsx` | 新增 | 睡眠胶囊（19 行） |
| `src/components/reader/AppBarSlot.tsx` | 新增 | 顶栏（18 行，UI-visible + title + search + more） |
| `src/pages/Reader.tsx` | 修改 | 删掉被抽走的声明，改为 import；保留所有核心 effect/handler 原样 |

### 数据流 / 接口

**纯函数**（无副作用，直接 import）：
```ts
export function splitSentences(text: string): string[]
export function formatSleep(s: number): string
export function parseBlockHeading(p: string): { level: number; text: string } | null
export function isSeparator(p: string): boolean
export function makeSnippet(content: string, pos: number, len: number): {...}
export const READER_THEMES; export const TTS_RATES
export type DrawerTab = 'toc' | 'bookmark' | 'note'
```

**useTts hook 接口**（整段搬家，不重构逻辑）：
```ts
export function useTts(params: {
  paragraphs: string[]
  loading: boolean
  ttsRate: number
  loadChapter: (i: number) => void  // 章节变化续读时需要
  currentIndex: number
}): {
  ttsOpen, ttsPlaying, ttsSentences, ttsIdx, voices,
  ttsSentencesRef, ttsRateRef, voicesRef,
  startTts, toggleTts, changeRate, closeTts, enumerateVoices
}
```
注意：hook 内 `paragraphs` 每次 render 变化，effect `[content, ttsOpen, loading]` 中的 `content` 需以 `paragraphs.join('\n')` 派生——保持原语义。

**子组件**遵循项目风格：named export + `interface XxxProps` + 同文件 Props。

### 多端 / 多环境处理

纯 UI 拆分，无平台差异。TTS 的 `speechSynthesis` 守卫原样保留。

### 风险与缓解

- **无组件测试**：先给 6 个纯函数补单测（readerUtils.test.ts），再做搬家；每步跑 tsc/test/build。
- **effect 依赖陷阱**：TTS 搬家时原样保留 `eslint-disable` 注释与 `ttsSentencesRef`/`voicesRef` 同步顺序，不"顺手修"。
- **CSS 类名**：子组件保留原 className，不新增/重命名，避免样式丢失。
- **readHighlights 返回 JSX**：放 `.tsx` 文件，import React 类型。
