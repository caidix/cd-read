import { parseEpub } from '../src/lib/epub.ts'
import { zipSync, strToU8 } from 'fflate'

const opf = `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>测试书</dc:title>
    <dc:creator>某人</dc:creator>
  </metadata>
  <manifest>
    <item id="c1" href="chap1.xhtml" media-type="application/xhtml+xml"/>
    <item id="c2" href="chap2.xhtml" media-type="application/xhtml+xml"/>
    <item id="img" href="cover.jpg" media-type="image/jpeg"/>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="c1"/>
    <itemref idref="c2"/>
  </spine>
</package>`

const chap1 = `<html xmlns="http://www.w3.org/1999/xhtml"><head><title>第一章</title></head><body><h1>第一章 开始</h1><p>这是正文内容，&amp; 符号与 &lt;标签&gt; 测试。</p><script>bad()</script></body></html>`
const chap2 = `<html><body><h1>第二章</h1><p>更多内容。</p></body></html>`

const files: Record<string, Uint8Array> = {
  mimetype: strToU8('application/epub+zip'),
  'META-INF/container.xml': strToU8(
    `<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
  ),
  'OEBPS/content.opf': strToU8(opf),
  'OEBPS/chap1.xhtml': strToU8(chap1),
  'OEBPS/chap2.xhtml': strToU8(chap2),
}

const zipped = zipSync(files)
const fakeFile = {
  name: 'test.epub',
  arrayBuffer: async () =>
    zipped.buffer.slice(zipped.byteOffset, zipped.byteOffset + zipped.byteLength),
}

const chapters = await parseEpub(fakeFile as unknown as File)
console.log('解析章节数:', chapters.length)
for (const c of chapters) {
  console.log(`  [${c.index}] ${c.title} (${c.content.length} 字): ${c.content.slice(0, 30)}`)
}
if (chapters.length !== 2) {
  console.error('FAIL: 期望 2 章，实际', chapters.length)
  process.exit(1)
}
if (!chapters[0].content.includes('& 符号')) {
  console.error('FAIL: 实体未正确解码')
  process.exit(1)
}
if (chapters[0].content.includes('bad()')) {
  console.error('FAIL: 未过滤 <script> 标签')
  process.exit(1)
}
if (/<p>|<\/p>|<body>|<\/body>/.test(chapters[0].content)) {
  console.error('FAIL: 真实 HTML 标签未被剥离')
  process.exit(1)
}
if (chapters[0].title !== '第一章 开始') {
  console.error('FAIL: 章节标题提取错误 ->', chapters[0].title)
  process.exit(1)
}
console.log('PASS ✅')
