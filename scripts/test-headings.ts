import { parseContent } from '../src/lib/parser.ts'
import { parseLocalTxt } from '../src/lib/localBook.ts'
import type { ContentRule } from '../src/types/source.ts'

let failed = false
function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error('FAIL:', msg)
    failed = true
  } else {
    console.log('  ok:', msg)
  }
}

// ===== 1) 在线书源：parseContent 保留标题层级 =====
console.log('— 在线书源标题层级 —')
const rule: ContentRule = { content: '#content', clean: { mergeBlank: true } }
const html = `<div id="content">
  <h1>第一章 风起</h1>
  <p>正文第一段内容。</p>
  <h2>小节标题</h2>
  <p>更多正文。</p>
  <h3>子节内容</h3>
  <p>细节描述。</p>
</div>`

const online = parseContent(html, rule, 'http://example.com/c1')
console.log('  解析内容:', JSON.stringify(online))
assert(online.includes('## 小节标题'), 'h2 标题层级被保留为 ##')
assert(online.includes('### 子节内容'), 'h3 标题层级被保留为 ###')
assert(!online.includes('<h1>') && !online.includes('<h2>'), '真实 HTML 标签被剥离')
assert(!online.includes('第一章 风起'), 'h1 章节标题（与阅读页顶部重复）被丢弃')
assert(online.includes('正文第一段内容。'), '正文段落保留')

// 非 mergeBlank 路径也应保留标题
const rule2: ContentRule = { content: '#content' }
const html2 = `<div id="content"><h2>第二小节</h2><p>正文。</p></div>`
const online2 = parseContent(html2, rule2, 'http://example.com/c2')
assert(online2.includes('## 第二小节'), '非 mergeBlank 路径 h2 仍保留')

// ===== 2) 本地 txt：结构标题识别 + 章回体拆章 =====
console.log('— 本地 txt 结构标题 —')
const txt = `第一回 风起云涌

这是第一回的正文内容。

【内功心法】

修炼需循序渐进，不可急于求成。

第二节 初入门径

一、引气入体

先静心凝神。

1. 调息

吐故纳新，周天运转。

# Markdown 原生标题

md 标题应原样透传。`

const chaps = parseLocalTxt(txt)
console.log('  章节数:', chaps.length, '| 首章标题:', chaps[0]?.title)
assert(chaps.length >= 1, '至少解析出 1 章')
assert(chaps[0].title === '第一回 风起云涌', '章回体「第一回」被识别为章节')
assert(chaps[0].content.includes('## 【内功心法】'), '【】括号标题被识别为 ## 标题')
assert(chaps[0].content.includes('## 第二节 初入门径'), '第X节被识别为 ## 标题')
assert(chaps[0].content.includes('## 一、引气入体'), '汉字编号标题被识别为 ## 标题')
assert(chaps[0].content.includes('## 1. 调息'), '数字编号标题被识别为 ## 标题')
assert(chaps[0].content.includes('# Markdown 原生标题'), 'markdown # 标题原样透传')

// 普通「第X章」小说仍正常拆章
const txt2 = `第一章 开局

正文一。

第二章 转折

正文二。`
const chaps2 = parseLocalTxt(txt2)
assert(chaps2.length === 2 && chaps2[1].title === '第二章 转折', '「第X章」拆章不受影响')

if (failed) {
  console.error('存在失败用例 ❌')
  process.exit(1)
}
console.log('PASS ✅')
