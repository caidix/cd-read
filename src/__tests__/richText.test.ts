import { describe, it, expect } from 'vitest'
import { htmlToReaderText } from '@/lib/richText'
import { decodeEntities } from '@/lib/utils'

/* ============ htmlToReaderText ============ */
describe('htmlToReaderText - 标题/图片/换行', () => {
  it('丢弃 h1，转换 h2-h6 为层级标记', () => {
    const out = htmlToReaderText('<h1>章标题</h1><h2>二级</h2><p>正文</p>', 'https://x.com', {
      mergeBlank: true,
    })
    expect(out).not.toContain('章标题')
    expect(out).toContain('## 二级')
    expect(out).toContain('正文')
  })

  it('图片转 ![[IMG:]] 标记并解析为绝对地址', () => {
    const out = htmlToReaderText(
      '<img data-src="/cover.jpg"><p>文</p>',
      'https://x.com/book/1',
      { mergeBlank: true },
    )
    expect(out).toContain('![[IMG:https://x.com/cover.jpg]]')
  })

  it('decodeEntities 解码 apos 与代理区字符（统一实现）', () => {
    expect(decodeEntities("&apos;&amp;&#x1F600;&#128512;")).toBe("'&😀😀")
  })

  it('mergeBlank=false 保留空行结构，trim 由调用方控制', () => {
    const html = '<p>A</p>\n\n\n<p>B</p>'
    const compact = htmlToReaderText(html, 'https://x.com', { mergeBlank: true })
    const loose = htmlToReaderText(html, 'https://x.com', { mergeBlank: false })
    expect(compact).not.toContain('\n\n\n')
    expect(loose).toContain('\n')
    expect(compact).toContain('A')
    expect(loose).toContain('B')
  })
})
