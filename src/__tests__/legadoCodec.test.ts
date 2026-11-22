import { describe, it, expect } from 'vitest'
import { parseLegadoSources, isLegadoPostSearch } from '@/lib/legadoCodec'

function makeSource(extra: Record<string, unknown>): string {
  return JSON.stringify({
    bookSourceName: '测试源',
    bookSourceUrl: 'https://x.com',
    ...extra,
  })
}

describe('legadoCodec.hasUnsupported 放宽策略（全链路）', () => {
  it('ruleSearch 含 @json: -> false（已支持，不再判不支持）', () => {
    const src = parseLegadoSources(
      makeSource({
        searchUrl: 'https://x.com/s',
        ruleSearch: { bookList: '.item', name: '@json:$.name' },
      }),
    )[0]
    expect(src.legado?.hasUnsupported).toBe(false)
  })
  it('ruleSearch 含 @xpath: -> true（仍不支持）', () => {
    const src = parseLegadoSources(
      makeSource({
        searchUrl: 'https://x.com/s',
        ruleSearch: { bookList: '.item', name: '@xpath://div' },
      }),
    )[0]
    expect(src.legado?.hasUnsupported).toBe(true)
  })
  it('ruleBookInfo 含 @json: -> true（详情规则仍不支持 @json）', () => {
    const src = parseLegadoSources(
      makeSource({
        searchUrl: 'https://x.com/s',
        ruleSearch: { bookList: '.item', name: '.name' },
        ruleBookInfo: { name: '@json:$.name', author: '@json:$.author' },
      }),
    )[0]
    expect(src.legado?.hasUnsupported).toBe(true)
  })
  it('POST/JSON 搜索源（isLegadoPostSearch 为真）不影响判定 -> false', () => {
    const src = parseLegadoSources(
      makeSource({
        searchUrl: 'https://x.com/s,{"method":"POST","body":"{\\"kw\\":\\"@key\\"}"}',
        ruleSearch: { bookList: '@json:$.data', name: '@json:$.name' },
      }),
    )[0]
    expect(src.legado?.hasUnsupported).toBe(false)
  })
})

describe('isLegadoPostSearch', () => {
  it('含 ",{...}" -> true', () => {
    expect(isLegadoPostSearch('https://x.com/s,{"method":"POST"}')).toBe(true)
  })
  it('普通 GET 源 -> false', () => {
    expect(isLegadoPostSearch('https://x.com/s?kw=@key')).toBe(false)
  })
})
