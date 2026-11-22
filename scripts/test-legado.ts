import { isLegadoFormat, parseLegadoSources } from '../src/lib/legadoCodec.ts'
import {
  evalRule,
  evalList,
  makeCtx,
  legadoContentToRichText,
  getContentContainerHtml,
  isLegadoPostSearch,
} from '../src/lib/legadoRule.ts'
import type { LegadoSource } from '../src/types/legado.ts'
import { buildBookId } from '../src/lib/utils.ts'

let failed = 0
function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error('FAIL:', msg)
    failed++
  } else {
    console.log('  ok -', msg)
  }
}

const base = 'https://example.com'
const url = 'https://example.com/search?kw=%E6%B5%8B%E8%AF%95&page=1'

// 合成 Legado 源（仅测试用，不触碰任何真实站点）
const legadoJson = JSON.stringify([
  {
    bookSourceName: '测试源A',
    bookSourceUrl: base,
    searchUrl: base + '/search?kw={{key}}&page={{page}}',
    ruleSearch: {
      bookList: '.result',
      name: '.title',
      author: '.author',
      bookUrl: 'a@href',
      coverUrl: 'img@src',
      lastChapter: '.last',
    },
    ruleToc: { chapterList: '.chapter', chapterName: 'a', chapterUrl: 'a@href' },
    ruleContent: '#content',
    header: '{"User-Agent":"test"}',
  },
])

console.log('== 1. 格式识别 ==')
assert(isLegadoFormat(legadoJson) === true, '识别 Legado JSON 为真')
assert(
  isLegadoFormat('id: x\ntype: novel\nsearch:\n  url: https://a.com/s?keyword={keyword}') === false,
  'cd-read YAML 不被误判为 Legado',
)

console.log('== 2. 转换 SourceConfig ==')
const sources = parseLegadoSources(legadoJson)
assert(sources.length === 1, '解析出 1 个书源')
const s = sources[0]
assert(s.engine === 'legado', 'engine 标记为 legado')
assert(s.name === '测试源A', 'name 映射正确')
assert(s.enabled === false, '默认 disabled（安全）')
assert(s.headers?.['User-Agent'] === 'test', 'header(JSON) 解析为请求头')
assert((s.legado as LegadoSource).ruleSearch?.bookList === '.result', 'ruleSearch 保留')
assert(s.id.startsWith('legado-'), 'id 带 legado- 前缀')

console.log('== 3. 规则求值：列表 + 字段 ==')
const searchHtml =
  '<div class="result"><a class="title" href="/b/1">测试书名</a><span class="author">某作者</span><img class="cover" src="/c.jpg"/><span class="last">第10章</span></div>'
const ctx = makeCtx(searchHtml, url, base)
const rows = evalList('.result', (s.legado as LegadoSource).ruleSearch!, ctx)
assert(rows.length === 1, 'bookList 解析出 1 项')
assert(rows[0].name === '测试书名', 'name 提取正确')
assert(rows[0].author === '某作者', 'author 提取正确')
assert(rows[0].bookUrl === 'https://example.com/b/1', 'bookUrl 相对路径已解析为绝对地址')
assert(rows[0].coverUrl === 'https://example.com/c.jpg', 'coverUrl 解析正确')
assert(rows[0].lastChapter === '第10章', 'lastChapter 提取正确')

console.log('== 4. 规则求值：##regex 提取 ==')
const childCtx = { ...ctx, scope: ctx.$('.result').first() as any }
const chNum = evalRule('.last##第(\\d+)章', childCtx)
assert(chNum === '10', '##regex 提取章节数字 -> ' + chNum)

console.log('== 5. 正文富文本转换 ==')
const contentHtml =
  '<div id="content"><h2>小节标题</h2><p>正文一行<img src="/i.png">内联图</p><br>第二行</div>'
const cctx = makeCtx(contentHtml, 'https://example.com/b/1', base)
const container = getContentContainerHtml('#content', cctx)
const rich = legadoContentToRichText(container, 'https://example.com/b/1')
assert(rich.includes('## 小节标题'), 'h2 转为 ## 标题')
assert(rich.includes('![[IMG:https://example.com/i.png]]'), 'img 内联为标记')
assert(!/<p>|<\/p>|<br>/.test(rich), 'HTML 标签已剥离')

console.log('== 6. @js 检测与降级 ==')
const jsJson = JSON.stringify([
  {
    bookSourceName: 'JS源',
    bookSourceUrl: base,
    searchUrl: '@js:\nreturn "https://x.com/s?key="+key',
    ruleSearch: { bookList: '.r', name: '.t' },
    ruleContent: '@js:\nreturn document.getElementById("content").innerText',
  },
])
const jsSources = parseLegadoSources(jsJson)
assert(jsSources[0].legado?.hasJs === true, '检测到 @js 规则并标记 hasJs')
// node 无 DOM，runJs 应安全返回空（不抛错）
const jctx = makeCtx('<div id="content">hi</div>', base, base)
const jsOut = evalRule('@js:\nreturn document.getElementById("content").innerText', jctx)
assert(jsOut === '', 'node 环境下 @js 安全降级为空（不崩溃）')

console.log('== 7. buildBookId 一致性 ==')
assert(buildBookId(s.id, 'https://example.com/b/1').length > 0, 'buildBookId 可用')

console.log('== 8. evalList 健壮性（A：非法/伪协议选择器不抛堆栈）==')
// 8.1 空子选择器（灵感小说类报错：Empty sub-selector）——孤立组合子 a >
const badSelCtx = makeCtx('<div class="result"><a href="/b/1">书</a></div>', url, base)
let threw = false
let r1: any[] = []
try {
  r1 = evalList('a >', undefined, badSelCtx)
} catch {
  threw = true
}
assert(!threw, '空子选择器不抛堆栈')
assert(Array.isArray(r1) && r1.length === 0, '空子选择器返回空数组')

// 8.2 列组合选择器（笔趣阁类报错：Column combinators）
let threw2 = false
let r2: any[] = []
try {
  r2 = evalList('.a || .b', undefined, badSelCtx)
} catch {
  threw2 = true
}
assert(!threw2, '列组合选择器不抛堆栈')
assert(Array.isArray(r2) && r2.length === 0, '列组合选择器返回空数组')

// 8.3 列表级伪协议容器（书旗小说类 @js 容器）
let threw3 = false
let r3: any[] = []
try {
  r3 = evalList('@js:\nreturn []', undefined, badSelCtx)
} catch {
  threw3 = true
}
assert(!threw3, '列表级 @js 容器不抛堆栈')
assert(Array.isArray(r3) && r3.length === 0, '列表级 @js 容器返回空数组')

// 8.4 字段规则求值失败时该字段置空、不影响其它字段
const fieldCtx = makeCtx(
  '<div class="result"><a class="title" href="/b/1">书名</a><span class="bad">x</span></div>',
  url,
  base,
)
const rows4 = evalList(
  '.result',
  { name: '.title', broken: '.bad >', ok: '.title' } as any,
  fieldCtx,
)
assert(rows4.length === 1, '含坏字段规则仍能解析出 1 项')
assert(rows4[0].name === '书名', '正常字段提取正确')
assert(rows4[0].ok === '书名', '另一正常字段提取正确')
assert(rows4[0].broken === '', '坏字段规则置空、不抛')

console.log('== 9. POST/JSON 搜索语法识别（B）==')
const postUrl =
  'https://www.shenhuazhihou.com/e/search/index.php,{"body":"tbname=bookname&keyboard=测试","method":"POST"}'
assert(isLegadoPostSearch(postUrl) === true, 'POST/JSON 搜索语法被识别为暂不支持')
assert(isLegadoPostSearch(base + '/search?kw={{key}}') === false, '普通搜索 URL 不受影响')
assert(isLegadoPostSearch('  ' + postUrl) === true, '带前导空格的 POST 语法仍被识别')

if (failed > 0) {
  console.error(`\nFAIL ❌ (${failed} 项未通过)`)
  process.exit(1)
}
console.log('\nPASS ✅')
