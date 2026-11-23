import { describe, it, expect } from 'vitest'
import {
  splitSentences,
  escapeRegExp,
  formatSleep,
  parseBlockHeading,
  isSeparator,
  makeSnippet,
} from '@/lib/readerUtils'

describe('readerUtils - 纯函数', () => {
  it('splitSentences 按中文标点切分并去空', () => {
    expect(splitSentences('第一句。第二句！第三句？')).toEqual(['第一句。', '第二句！', '第三句？'])
  })

  it('escapeRegExp 转义特殊字符', () => {
    expect(escapeRegExp('a.b*c')).toBe('a\\.b\\*c')
  })

  it('formatSleep 秒转 m:ss', () => {
    expect(formatSleep(0)).toBe('0:00')
    expect(formatSleep(65)).toBe('1:05')
    expect(formatSleep(125)).toBe('2:05')
  })

  it('parseBlockHeading 解析标题层级，超长文本不识别', () => {
    expect(parseBlockHeading('## 二级标题')).toEqual({ level: 2, text: '二级标题' })
    expect(parseBlockHeading('# ' + 'x'.repeat(130))).toBeNull()
    expect(parseBlockHeading('普通段落')).toBeNull()
  })

  it('isSeparator 识别重复字符分隔符', () => {
    expect(isSeparator('***')).toBe(true)
    expect(isSeparator('- - -')).toBe(true)
    expect(isSeparator('※※※')).toBe(true)
    expect(isSeparator('abc')).toBe(false)
    expect(isSeparator('**')).toBe(false)
  })

  it('makeSnippet 生成前后文摘要', () => {
    expect(makeSnippet('abcdefghij', 4, 2)).toEqual({ before: 'abcd', match: 'ef', after: 'ghij' })
    expect(makeSnippet('a'.repeat(30) + 'target' + 'b'.repeat(30), 32, 6).before.startsWith('…')).toBe(true)
  })
})
