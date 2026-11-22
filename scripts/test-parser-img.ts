import { parseContent } from '../src/lib/parser.ts'
import type { ContentRule } from '../src/types/source.ts'

const html = `<div class="content">
  <h2>小标题</h2>
  <p>正文段落。</p>
  <img src="pic1.jpg" alt="图1"/>
  <img data-src="pic2.png" src="blank.gif"/>
  <div><img src="../up.png"/></div>
</div>`

const rule: ContentRule = { content: '.content' }
const out = parseContent(html, rule, 'http://example.com/book/ch1')

const checks: [string, boolean][] = [
  ['解析出 pic1 绝对路径', out.includes('![[IMG:http://example.com/book/pic1.jpg]]')],
  ['data-src 兜底 pic2', out.includes('![[IMG:http://example.com/book/pic2.png]]')],
  ['相对 ../ 解析为 up.png', out.includes('![[IMG:http://example.com/up.png]]')],
  ['未残留 <img 标签', !out.includes('<img')],
  ['保留 h2 标题层级', out.includes('## 小标题')],
]

let ok = true
for (const [name, pass] of checks) {
  console.log(`${pass ? '✓' : '✗'} ${name}`)
  if (!pass) ok = false
}
if (!ok) {
  console.error('FAIL: 在线书源图片解析存在异常\n', out)
  process.exit(1)
}
console.log('PASS ✅')
