# spec: 20261123-reader-split — tasks

状态：已交付

## 3. tasks.md（任务拆分，实际执行）

### Commit 1: 纯函数 + 单测（4d6915f）

- [x] T1 新建 `src/lib/readerUtils.ts`：搬 6 个纯函数 + 2 常量 + DrawerTab 类型
- [x] T2 新建 `src/components/reader/Highlighted.tsx`：搬 renderHighlights
- [x] T3 新建 `src/__tests__/readerUtils.test.ts`：纯函数单测
- [x] T4 Reader.tsx 删除上述声明改 import；验证 tsc/test/build

### Commit 2: 低耦合 JSX 子组件（0e76ddb）

- [x] T5 新建子组件：SleepPill / AppBarSlot / TtsBar / SelectionToolbar / NoteBubble
- [x] T6 Reader.tsx 主 JSX 用子组件替换对应块，传 props；保留全部 className 与事件绑定
- [x] T7 验证 tsc/test/build/sop-check

### Commit 3: 大 UI 块拆分（464e39e）

- [x] T8 新建 SearchOverlay / MoreMenu / ReaderDrawer，替换对应 JSX 块

### Commit 4: useTts hook（040b26a）

- [x] T9 新建 `src/hooks/useTts.ts`：搬 TTS state/refs/handlers/voice枚举/续读 effect；speakSelection 改调 speakText

### Commit 5: useSelection hook（335adf3）

- [x] T10 新建 `src/hooks/useSelection.ts`：搬选择/划线/批注 state+handlers；暴露 setSel/onReaderPointerUp

### Commit 6: useAutoReadSleep hook（59188cb）

- [x] T11 新建 `src/hooks/useAutoReadSleep.ts`：搬自动阅读/睡眠定时 state+handlers+计时器清理；镜像 ref 作为参数传入

### Commit 7: ReaderBottomBar（64bbd5b）

- [x] T12 新建 `src/components/reader/ReaderBottomBar.tsx`，替换底部控件栏；清理未用图标 import

### 收尾

- [x] T13 填 acceptance.md；Reader.tsx 1650→876 行，64 单测通过
- [x] T14 用户决定不强行达标：不调阈值、不继续强拆 renderBlock（两次误删已回滚），保留 1 个超长 WARN
