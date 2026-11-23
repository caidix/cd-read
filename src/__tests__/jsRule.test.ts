import { describe, it, expect } from 'vitest'
import { runJsRule } from '@/lib/jsRule'

/* ============ runJsRule 最小权限沙箱 ============ */
describe('runJsRule - 白名单与全局遮蔽', () => {
  it('正常表达式执行并返回字符串', () => {
    expect(runJsRule('return baseUrl + "/" + page', { baseUrl: 'https://x.com', page: 2 })).toBe(
      'https://x.com/2',
    )
  })

  it('遮蔽 window/document/fetch 等宿主全局（值为 undefined）', () => {
    const code = 'return typeof window + "," + typeof document + "," + typeof fetch'
    expect(runJsRule(code, {})).toBe('undefined,undefined,undefined')
  })

  it('无法经注入对象的 constructor 链逃逸', () => {
    const src = Object.assign(Object.create(null) as Record<string, unknown>, {
      bookSourceUrl: 'https://x.com',
    })
    // 普通对象的 constructor.constructor 是 Function，逃逸会拿到全局；
    // 无原型对象的 constructor 为 undefined，访问即抛错被吞，返回空串
    expect(runJsRule('return String(src.constructor)', { src })).toBe('undefined')
    expect(runJsRule('return src.constructor.constructor("return 1")()', { src })).toBe('')
  })

  it('执行异常返回空串，不抛出', () => {
    expect(runJsRule('throw new Error("boom")', {})).toBe('')
  })

  it('非白名单参数不注入', () => {
    expect(runJsRule('return typeof evil', { evil: 1 } as never)).toBe('undefined')
  })
})
