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

const chap1 = `<html xmlns="http://www.w3.org/1999/xhtml"><head><title>第一章</title></head><body><h1>第一章 开始</h1><p>这是正文内容，&amp; 符号与 &lt;标签&gt; 测试。</p><img src="cover.jpg" alt="封面"/><script>bad()</script></body></html>`
const chap2 = `<html><body><h1>第二章</h1><h2>小节标题</h2><p>更多内容。</p></body></html>`

const files: Record<string, Uint8Array> = {
  mimetype: strToU8('application/epub+zip'),
  'META-INF/container.xml': strToU8(
    `<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
  ),
  'OEBPS/content.opf': strToU8(opf),
  'OEBPS/chap1.xhtml': strToU8(chap1),
  'OEBPS/chap2.xhtml': strToU8(chap2),
  // 模拟 epub 内图片（非文本字节，验证 base64 内联流程）
  'OEBPS/cover.jpg': new TextEncoder().encode('FAKE_PNG_BYTES'),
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
  console.log(`  [${c.index}] ${c.title} (${c.content.length} 字)`)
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
if (!chapters[1].content.includes('## 小节标题')) {
  console.error('FAIL: h2 标题层级未被保留 ->', chapters[1].content)
  process.exit(1)
}
if (chapters[0].content.includes('第一章 开始')) {
  console.error('FAIL: 与章节标题重复的 h1 未去重 ->', chapters[0].content)
  process.exit(1)
}
// 图片内联：epub 内 <img> 应转为 ![[IMG:data:image/jpeg;base64,...]] 纯文本标记
if (!chapters[0].content.includes('![[IMG:data:image/jpeg;base64,')) {
  console.error('FAIL: epub 图片未内联为标记 ->', chapters[0].content)
  process.exit(1)
}
if (chapters[0].content.includes('<img')) {
  console.error('FAIL: 图片标记未被正确转换（残留 <img）')
  process.exit(1)
}

// ===== nav/NCX 目录标题优先（EPUB3 nav） =====
// 正文 h1 故意写"错误"，目录 nav 写正确；验证章节名优先取 nav。
const opfNav = `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>导航测试书</dc:title>
  </metadata>
  <manifest>
    <item id="c1" href="chap1.xhtml" media-type="application/xhtml+xml"/>
    <item id="c2" href="chap2.xhtml" media-type="application/xhtml+xml"/>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
  </manifest>
  <spine>
    <itemref idref="c1"/>
    <itemref idref="c2"/>
  </spine>
</package>`
const navXhtml = `<html xmlns="http://www.w3.org/1999/xhtml"><body><nav epub:type="toc"><ol><li><a href="chap1.xhtml">真·第一章 序</a></li><li><a href="chap2.xhtml">真·第二章 起</a></li></ol></nav></body></html>`
const chap1b = `<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>正文h1错误</h1><p>正文C1</p></body></html>`
const chap2b = `<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>正文h1错误2</h1><p>正文C2</p></body></html>`
const filesNav: Record<string, Uint8Array> = {
  mimetype: strToU8('application/epub+zip'),
  'META-INF/container.xml': strToU8(
    `<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
  ),
  'OEBPS/content.opf': strToU8(opfNav),
  'OEBPS/nav.xhtml': strToU8(navXhtml),
  'OEBPS/chap1.xhtml': strToU8(chap1b),
  'OEBPS/chap2.xhtml': strToU8(chap2b),
}
const zippedNav = zipSync(filesNav)
const fakeFileNav = {
  name: 'test-nav.epub',
  arrayBuffer: async () =>
    zippedNav.buffer.slice(zippedNav.byteOffset, zippedNav.byteOffset + zippedNav.byteLength),
}
const chNav = await parseEpub(fakeFileNav as unknown as File)
if (chNav.length !== 2) {
  console.error('FAIL: nav epub 期望 2 章，实际', chNav.length)
  process.exit(1)
}
if (chNav[0].title !== '真·第一章 序') {
  console.error('FAIL: 章节标题未优先取 nav 目录 ->', chNav[0].title)
  process.exit(1)
}
if (chNav[1].title !== '真·第二章 起') {
  console.error('FAIL: 第二章标题未取 nav ->', chNav[1].title)
  process.exit(1)
}
if (!chNav[0].content.includes('## 正文h1错误')) {
  console.error('FAIL: 正文 h1 未被解析为标题块（nav 优先不应破坏正文解析） ->', chNav[0].content)
  process.exit(1)
}

console.log('PASS ✅')
