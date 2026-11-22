import { parseContent } from '@/lib/parser'
import { normalizeTitle } from '@/lib/utils'
import type { ContentRule, SourceConfig } from '@/types'

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error('FAIL:', msg)
    process.exit(1)
  }
}

// 1) 文本替换规则（replace）：广告独立成段，逐行净化不误伤正文
const ruleReplace: ContentRule = {
  content: '#content',
  replace: [
    ['天才一秒记住.*', ''],
    ['手机阅读请访问.*', ''],
  ],
}
const htmlReplace = `<div id="content"><h2>第一章</h2><p>天才一秒记住本站。手机阅读请访问 m.example.com。</p><p>正文内容第一段。</p><p>正文内容第二段。</p></div>`
const outReplace = parseContent(htmlReplace, ruleReplace, 'https://x.com/c/1')
assert(!/天才一秒记住/.test(outReplace), 'replace 应删掉「天才一秒记住」整行')
assert(!/手机阅读请访问/.test(outReplace), 'replace 应删掉「手机阅读请访问」整行')
assert(outReplace.includes('正文内容第一段') && outReplace.includes('正文内容第二段'), 'replace 不应误伤正文')

// 2) 整行删除规则（removeText）
const ruleRemove: ContentRule = {
  content: '#content',
  removeText: ['请收藏本站', '求月票', 'PS：'],
}
const htmlRemove = `<div id="content"><p>第一段落正文。</p><p>请收藏本站支持正版。</p><p>求月票！求推荐！</p><p>第二段落正文。</p><p>PS：感谢阅读。</p></div>`
const outRemove = parseContent(htmlRemove, ruleRemove, 'https://x.com/c/2')
assert(!/请收藏本站/.test(outRemove), 'removeText 应删掉「请收藏本站」整行')
assert(!/求月票/.test(outRemove), 'removeText 应删掉「求月票」整行')
assert(!/PS：/.test(outRemove), 'removeText 应删掉「PS：」整行')
assert(outRemove.includes('第一段落正文') && outRemove.includes('第二段落正文'), 'removeText 应保留正常段落')

// 3) 非法正则不抛错（容错）
const ruleBad: ContentRule = {
  content: '#content',
  replace: [['[', '']],
  removeText: ['('],
}
const outBad = parseContent('<div id="content"><p>正常文本（保留）。</p></div>', ruleBad, 'u')
assert(outBad.includes('正常文本'), '非法正则应被跳过，正文仍解析')

// 4) 书名规范化 + 跨源匹配
assert(normalizeTitle('《斗破苍穹》 (正版)') === '斗破苍穹正版', 'normalizeTitle 去标点')
const srcA: SourceConfig = {
  id: 'a', name: '源A', type: 'novel', enabled: true, baseUrl: 'https://a.com',
  search: { url: 'https://a.com/s?keyword={keyword}', listItem: 'li', fields: {} },
  catalog: { listItem: 'a', fields: {} },
  content: { content: '#c' },
}
const srcB: SourceConfig = {
  id: 'b', name: '源B', type: 'novel', enabled: true, baseUrl: 'https://b.com',
  search: { url: 'https://b.com/s?keyword={keyword}', listItem: 'li', fields: {} },
  catalog: { listItem: 'a', fields: {} },
  content: { content: '#c' },
}
// 用假的 fetchHtml 不便；此处仅验证 normalizeTitle 命中逻辑由 findAltSources 内部使用。
// 直接验证 normalizeTitle 互包含判定。
const t1 = normalizeTitle('斗破苍穹')
const t2 = normalizeTitle('斗破苍穹全集')
assert(t1.includes(t2) || t2.includes(t1), '相似书名互相包含应判为同书')

console.log('PASS ✅ P0 净化规则 / 书名匹配 全部通过')
