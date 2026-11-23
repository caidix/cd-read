import { describe, it, expect } from 'vitest'
import { decodeEntities } from '@/lib/utils'

/* ============ decodeEntities ============ */
describe('decodeEntities - 正常与边界', () => {
  it('解码常见实体（含 apos 与大小写）', () => {
    expect(decodeEntities('&nbsp;&amp;&lt;&gt;&quot;&apos;')).toBe(' &<>"\'')
    expect(decodeEntities('&AMP;&LT;')).toBe('&<')
  })

  it('解码合法码点（BMP 与代理区之外）', () => {
    expect(decodeEntities('&#65;')).toBe('A')
    expect(decodeEntities('&#x1F600;')).toBe('😀')
  })

  it('越界/非法码点原样保留，不抛 RangeError', () => {
    expect(decodeEntities('&#99999999;')).toBe('&#99999999;')
    expect(decodeEntities('&#x110000;')).toBe('&#x110000;')
    expect(decodeEntities('&#xD800;')).toBe('&#xD800;') // 孤立代理区
    expect(decodeEntities('&#-1;')).toBe('&#-1;')
  })

  it('正常与异常实体混排不影响其他内容', () => {
    expect(decodeEntities('前&#99999999;后&amp;')).toBe('前&#99999999;后&')
  })
})
