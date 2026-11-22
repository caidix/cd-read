import { describe, it, expect } from 'vitest'
import {
  evalJsonPath,
  jsonValueToText,
  parseLegadoPostSearch,
  buildPostSearchData,
  evalRule,
  evalList,
  makeJsonCtx,
  makeCtx,
} from '@/lib/legadoRule'
import type { PostSearchConfig } from '@/types/legado'

/* ============ evalJsonPath ============ */
describe('evalJsonPath - 成功路径', () => {
  const root = {
    a: { b: [{ c: 'hit' }], k: 'keyed', s: 'single' },
    list: [1, 2, 3],
  }
  it('$.a.b[0].c', () => {
    expect(evalJsonPath('$.a.b[0].c', root)).toBe('hit')
  })
  it('$.a["k"] 双引号键', () => {
    expect(evalJsonPath('$.a["k"]', root)).toBe('keyed')
  })
  it("$.a['k'] 单引号键", () => {
    expect(evalJsonPath("$.a['k']", root)).toBe('keyed')
  })
  it('根 $ 返回整树', () => {
    expect(evalJsonPath('$', root)).toBe(root)
  })
})

describe('evalJsonPath - 不支持语法优雅降级返回 undefined（不抛错）', () => {
  const root = { x: 'A', y: 'B', a: { b: [1, 2] } }
  it('$[1:2] slice 不支持 -> undefined', () => {
    expect(evalJsonPath('$[1:2]', root)).toBeUndefined()
  })
  it('$[@.x==1] filter 不支持 -> undefined', () => {
    expect(evalJsonPath('$[@.x==1]', root)).toBeUndefined()
  })
  it('$* 通配不支持 -> undefined', () => {
    expect(evalJsonPath('$*', root)).toBeUndefined()
  })
  it('$..x 递归下降不支持 -> undefined（D1）', () => {
    // D1 明确：$..x 属于不支持语法，应优雅降级返回 undefined（对应 jsonValueToText -> ''）
    expect(evalJsonPath('$..x', root)).toBeUndefined()
  })
  it('路径未命中 -> undefined', () => {
    expect(evalJsonPath('$.a.missing.c', root)).toBeUndefined()
  })
  it('数组越界 -> undefined', () => {
    expect(evalJsonPath('$.a.b[5]', root)).toBeUndefined()
  })
})

/* ============ jsonValueToText ============ */
describe('jsonValueToText', () => {
  it('null -> 空串', () => expect(jsonValueToText(null)).toBe(''))
  it('undefined -> 空串', () => expect(jsonValueToText(undefined)).toBe(''))
  it('string -> 原值', () => expect(jsonValueToText('hello')).toBe('hello'))
  it('number -> String', () => expect(jsonValueToText(42)).toBe('42'))
  it('boolean -> 空串', () => expect(jsonValueToText(true)).toBe(''))
  it('Array -> 以 \\n\\n 拼接', () =>
    expect(jsonValueToText(['a', 'b', 'c'])).toBe('a\n\nb\n\nc'))
  it('object -> 空串', () => expect(jsonValueToText({ a: 1 })).toBe(''))
})

/* ============ parseLegadoPostSearch ============ */
describe('parseLegadoPostSearch', () => {
  it('正常解析 url/method/body/contentType', () => {
    const cfg = parseLegadoPostSearch(
      'https://x.com/search,{"method":"POST","body":"{\\"kw\\":\\"@key\\"}","content-type":"application/json"}',
    )
    expect(cfg).not.toBeNull()
    expect(cfg!.url).toBe('https://x.com/search')
    expect(cfg!.method).toBe('POST')
    expect(cfg!.body).toBe('{"kw":"@key"}')
    expect(cfg!.contentType).toBe('application/json')
  })
  it('非 POST 源返回 null', () => {
    expect(parseLegadoPostSearch('https://x.com/search?kw=@key')).toBeNull()
  })
  it('content-type 在 headers 内写法兼容', () => {
    const cfg = parseLegadoPostSearch(
      'https://x.com/s,{"method":"POST","body":"{}","headers":{"content-type":"application/json; charset=utf-8"}}',
    )
    expect(cfg!.contentType).toBe('application/json; charset=utf-8')
    expect(cfg!.headers).toEqual({ 'content-type': 'application/json; charset=utf-8' })
  })
  it('content-type 用 contentType 键兼容', () => {
    const cfg = parseLegadoPostSearch(
      'https://x.com/s,{"method":"POST","body":"{}","contentType":"application/json"}',
    )
    expect(cfg!.contentType).toBe('application/json')
  })
  it('charset 透传', () => {
    const cfg = parseLegadoPostSearch(
      'https://x.com/s,{"method":"POST","body":"{}","charset":"gbk"}',
    )
    expect(cfg!.charset).toBe('gbk')
  })
  it('非法 JSON 配置返回 null', () => {
    expect(parseLegadoPostSearch('https://x.com/s,{bad json}')).toBeNull()
  })
})

/* ============ buildPostSearchData ============ */
describe('buildPostSearchData (D3)', () => {
  it('JSON body -> data 为对象, contentType=application/json', () => {
    const cfg: PostSearchConfig = {
      url: 'https://x.com/s',
      method: 'POST',
      body: '{"kw":"@key","p":@page}',
    }
    const r = buildPostSearchData(cfg, '武侠', 2)
    expect(r.contentType).toBe('application/json')
    expect(r.data).toEqual({ kw: '武侠', p: 2 })
  })
  it('表单 body -> data 为字符串, contentType=x-www-form-urlencoded', () => {
    const cfg: PostSearchConfig = {
      url: 'u',
      method: 'POST',
      body: 'kw=@key&page=@page',
    }
    const r = buildPostSearchData(cfg, '武侠', 2)
    expect(r.contentType).toBe('application/x-www-form-urlencoded')
    expect(r.data).toBe('kw=武侠&page=2')
  })
  it('@key/@page 占位符替换正确', () => {
    const cfg: PostSearchConfig = { url: 'u', method: 'POST', body: 'kw=@key&page=@page' }
    const r = buildPostSearchData(cfg, 'abc', 5)
    expect(r.data).toBe('kw=abc&page=5')
  })
  it('@author/@name 占位符 -> keyword', () => {
    const cfg: PostSearchConfig = {
      url: 'u',
      method: 'POST',
      body: 'name=@name&author=@author',
    }
    const r = buildPostSearchData(cfg, '书', 1)
    expect(r.data).toBe('name=书&author=书')
  })
  it('显式 contentType 优先', () => {
    const cfg: PostSearchConfig = {
      url: 'u',
      method: 'POST',
      body: '{"a":1}',
      contentType: 'text/plain',
    }
    const r = buildPostSearchData(cfg, 'x', 1)
    expect(r.contentType).toBe('text/plain')
    expect(r.data).toEqual({ a: 1 })
  })
  it('charset 缺省 utf-8', () => {
    const cfg: PostSearchConfig = { url: 'u', method: 'POST', body: 'kw=@key' }
    const r = buildPostSearchData(cfg, 'x', 1)
    expect(r.charset).toBe('utf-8')
  })
})

/* ============ evalRule @json 分支 + makeJsonCtx ============ */
describe('evalRule @json 分支 + makeJsonCtx (D5)', () => {
  it('makeJsonCtx 返回约定结构', () => {
    const ctx = makeJsonCtx({ a: 1 }, 'https://x.com/p', 'https://x.com')
    expect(ctx.json).toEqual({ a: 1 })
    expect(ctx.html).toBe('')
    expect(ctx.baseUrl).toBe('https://x.com')
    expect(ctx.url).toBe('https://x.com/p')
    expect(ctx.scope).toBeNull()
    expect(ctx.doc).toBeNull()
    expect(ctx.$).toBeDefined()
  })
  it('@json:$.data[0].name 取值', () => {
    const ctx = makeJsonCtx({ data: [{ name: 'x' }] }, 'https://x.com/p', 'https://x.com')
    expect(evalRule('@json:$.data[0].name', ctx)).toBe('x')
  })
  it('@xpath: 返回空', () => {
    const ctx = makeJsonCtx({ a: 1 }, 'u', 'b')
    expect(evalRule('@xpath://div', ctx)).toBe('')
  })
  it('@json: 未命中 -> 空', () => {
    const ctx = makeJsonCtx({ a: 1 }, 'u', 'b')
    expect(evalRule('@json:$.missing', ctx)).toBe('')
  })
})

/* ============ evalList 列表级 @json ============ */
describe('evalList 列表级 @json', () => {
  const ctx = makeJsonCtx(
    { list: [{ name: 'A', bookUrl: '/a' }, { name: 'B', bookUrl: '/b' }] },
    'https://x.com/p',
    'https://x.com',
  )
  const fields: Record<string, string> = {
    name: '@json:$.name',
    bookUrl: '@json:$.bookUrl',
  }
  it('返回两项且字段正确', () => {
    const rows = evalList('@json:$.list', fields, ctx)
    expect(rows).toEqual([
      { name: 'A', bookUrl: '/a' },
      { name: 'B', bookUrl: '/b' },
    ])
  })
  it('列表级 @js -> []', () => {
    expect(evalList('@js:foo()', fields, ctx)).toEqual([])
  })
  it('列表级 @xpath -> []', () => {
    expect(evalList('@xpath://div', fields, ctx)).toEqual([])
  })
})

/* ============ evalRule CSS/正则分支回归（HTML 源未被破坏） ============ */
describe('evalRule CSS/正则分支回归', () => {
  it('CSS 选择器取值', () => {
    const ctx = makeCtx('<div class="t">Hello</div>', 'https://x.com', 'https://x.com')
    expect(evalRule('.t', ctx)).toBe('Hello')
  })
  it('空规则返回空', () => {
    const ctx = makeCtx('<div></div>', 'u', 'b')
    expect(evalRule('', ctx)).toBe('')
  })
  it('@js 在 node 环境返回空（不抛错）', () => {
    const ctx = makeCtx('<div></div>', 'u', 'b')
    expect(evalRule('@js:return 1', ctx)).toBe('')
  })
  it('属性选择器 a@href 解析相对链接为绝对', () => {
    const ctx = makeCtx(
      '<div class="item"><a href="/a">A</a></div>',
      'https://h.com/s',
      'https://h.com',
    )
    expect(evalRule('a@href', ctx)).toBe('https://h.com/a')
  })
})
