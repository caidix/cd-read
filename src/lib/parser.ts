import { load, type Cheerio, type CheerioAPI } from 'cheerio'
import type { Element } from 'domhandler'
import type { ListRule, FieldRule, ContentRule } from '@/types'
import { htmlToReaderText } from './richText'

/**
 * 规则化解析引擎
 * 所有书源 / 视频源均通过声明式 CSS 选择器规则解析，新增站点无需改动解析代码。
 */

/** 解析相对链接为绝对地址 */
export function resolveUrl(url: string, base: string): string {
  if (!url) return url
  try {
    return new URL(url, base).href
  } catch {
    return url
  }
}

/** 从单个节点提取一个字段 */
function extractField($el: Cheerio<Element>, field: FieldRule, pageUrl: string): string {
  const $node = field.selector ? $el.find(field.selector) : $el
  let value: string
  if (field.attr) {
    value = $node.attr(field.attr) ?? ''
  } else {
    value = $node.text()
  }
  if (field.regex) {
    try {
      const m = new RegExp(field.regex).exec(value)
      if (m) value = m[1] ?? m[0]
    } catch {
      // 用户书源正则不合法时降级为空，不中断整次解析
    }
  }
  if (field.replace) {
    for (const [from, to] of field.replace) {
      value = value.split(from).join(to)
    }
  }
  value = value.trim()
  if (field.resolveUrl && value) value = resolveUrl(value, pageUrl)
  return value
}

/** 解析列表（搜索结果 / 目录） */
export function parseList(
  html: string,
  rule: ListRule,
  pageUrl: string,
): Record<string, string>[] {
  const $: CheerioAPI = load(html)
  const result: Record<string, string>[] = []
  $(rule.listItem).each((_, el) => {
    const $el = $(el) as Cheerio<Element>
    const obj: Record<string, string> = {}
    for (const [key, field] of Object.entries(rule.fields)) {
      obj[key] = extractField($el, field, pageUrl)
    }
    result.push(obj)
  })
  return result
}

/** 解析正文 / 视频描述文本 */
export function parseContent(html: string, rule: ContentRule, _pageUrl: string): string {
  const $: CheerioAPI = load(html)

  // 剔除广告 / 干扰 DOM
  if (rule.remove?.length) {
    for (const sel of rule.remove) {
      $(sel).remove()
    }
  }

  const $content = $(rule.content)
  if ($content.length === 0) return ''

  // 标题/图片/换行/实体统一走公共转换（与 Legado 引擎共用，避免体验漂移）
  let raw = htmlToReaderText($content.html() ?? '', _pageUrl, {
    paragraph: rule.clean?.paragraph ?? '\n\n',
    mergeBlank: rule.clean?.mergeBlank ?? false,
  })

  if (rule.clean?.trim) raw = raw.trim()

  // 3) 文本替换规则：逐行正则替换（净化固定文案 / 作者感言前缀）。
  //    逐行应用可避免 `.*` 跨行吞掉整章正文，符合「行级净化」直觉。
  if (rule.replace?.length) {
    for (const [pat, rep] of rule.replace) {
      try {
        const re = new RegExp(pat, 'gi')
        raw = raw
          .split('\n')
          .map((line) => line.replace(re, rep))
          .join('\n')
      } catch {
        /* 非法正则跳过，避免整段解析失败 */
      }
    }
  }

  // 4) 整行删除规则：trim 后命中正则的行整体删除（去广告 / 求票等干扰行）
  if (rule.removeText?.length) {
    const tests = rule.removeText
      .map((p) => {
        try {
          return new RegExp(p, 'i')
        } catch {
          return null
        }
      })
      .filter(Boolean) as RegExp[]
    if (tests.length) {
      raw = raw
        .split('\n')
        .filter((line) => {
          const t = line.trim()
          if (!t) return true
          return !tests.some((re) => re.test(t))
        })
        .join('\n')
    }
  }

  return raw
}

/** 解析正文分页的「下一页」链接（用于拼接多页正文） */
export function parseNextPage(html: string, selector: string, pageUrl: string): string | null {
  const $: CheerioAPI = load(html)
  const href = $(selector).first().attr('href')
  if (!href) return null
  return resolveUrl(href, pageUrl)
}
