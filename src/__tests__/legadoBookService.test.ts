import { describe, it, expect, vi, beforeEach } from 'vitest'
import { legadoSearchBooks } from '@/services/legadoBookService'
import type { SourceConfig } from '@/types'

// 仅 mock 网络层：用构造的 JSON 文本验证 legadoFetch 的 POST/JSON 桥接与 GET/HTML 分支，
// 不依赖真实外部请求（Web 端 CORS 限制）。
vi.mock('@/lib/fetcher', () => ({
  fetchHtml: vi.fn(),
}))

import { fetchHtml } from '@/lib/fetcher'

function makeJsonSource(): SourceConfig {
  return {
    id: 'legado-json',
    name: 'JSON源',
    type: 'novel',
    enabled: true,
    baseUrl: 'https://api.x.com',
    search: { url: 'https://api.x.com/search', listItem: 'x', fields: {} },
    catalog: { listItem: 'x', fields: {} },
    content: { content: 'x' },
    engine: 'legado',
    legado: {
      bookSourceName: 'JSON源',
      bookSourceUrl: 'https://api.x.com',
      searchUrl: 'https://api.x.com/search,{"method":"POST","body":"{\\"kw\\":\\"@key\\"}"}',
      ruleSearch: { bookList: '@json:$.data', name: '@json:$.name', bookUrl: '@json:$.url' },
    },
  }
}

function makeHtmlSource(): SourceConfig {
  return {
    id: 'legado-html',
    name: 'HTML源',
    type: 'novel',
    enabled: true,
    baseUrl: 'https://html.x.com',
    search: { url: 'https://html.x.com/s', listItem: 'x', fields: {} },
    catalog: { listItem: 'x', fields: {} },
    content: { content: 'x' },
    engine: 'legado',
    legado: {
      bookSourceName: 'HTML源',
      bookSourceUrl: 'https://html.x.com',
      searchUrl: 'https://html.x.com/s?kw={{key}}',
      ruleSearch: { bookList: '.item', name: '.name', bookUrl: 'a@href' },
    },
  }
}

describe('legadoSearchBooks 全链路桥接', () => {
  beforeEach(() => {
    vi.mocked(fetchHtml).mockReset()
  })

  it('POST/JSON 源：fetchHtml 走 POST + JSON 对象 data，正确解析出书籍', async () => {
    vi.mocked(fetchHtml).mockResolvedValue(
      '{"data":[{"name":"BookA","url":"/a"},{"name":"BookB","url":"/b"}]}',
    )
    const res = await legadoSearchBooks('武侠', [makeJsonSource()])
    expect(res).toHaveLength(2)
    expect(res[0]).toMatchObject({ title: 'BookA', sourceName: 'JSON源' })
    expect(res[1]).toMatchObject({ title: 'BookB' })
    // 相对 bookUrl 应被解析为绝对地址
    expect(res[0].bookUrl).toBe('https://api.x.com/a')

    // 校验 legadoFetch 实际走 POST + JSON 对象 data + application/json 头
    const call = vi.mocked(fetchHtml).mock.calls[0]
    const opts = call[1]
    expect(opts.method).toBe('POST')
    expect(opts.data).toEqual({ kw: '武侠' })
    expect(opts.headers?.['Content-Type']).toBe('application/json')
  })

  it('GET/HTML 源：fetchHtml 走 GET（无 method/data），CSS 字段解析正常', async () => {
    vi.mocked(fetchHtml).mockResolvedValue(
      '<div class="item"><a class="name" href="/a">BookA</a></div>' +
        '<div class="item"><a class="name" href="/b">BookB</a></div>',
    )
    const res = await legadoSearchBooks('武侠', [makeHtmlSource()])
    expect(res).toHaveLength(2)
    expect(res[0]).toMatchObject({ title: 'BookA' })
    expect(res[0].bookUrl).toBe('https://html.x.com/a')

    // GET 源不应带 method / data
    const call = vi.mocked(fetchHtml).mock.calls[0]
    const opts = call[1]
    expect(opts.method).toBeUndefined()
    expect(opts.data).toBeUndefined()
  })

  it('解析失败（非法 JSON）时不抛错，返回空结果', async () => {
    vi.mocked(fetchHtml).mockResolvedValue('not-json')
    const res = await legadoSearchBooks('武侠', [makeJsonSource()])
    expect(res).toEqual([])
  })
})
