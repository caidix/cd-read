import type { SourceConfig } from '@/types'

/**
 * 示例书源模板（UTF-8 站点，笔趣阁类结构）
 * 默认 disabled —— 请替换为真实可访问的站点地址与选择器后再启用。
 * 选择器为常见结构示意，不同站点需按实际 HTML 调整。
 */
export const exampleUtf8Source: SourceConfig = {
  id: 'demo-utf8',
  name: '示例书源·UTF8',
  type: 'novel',
  enabled: false,
  builtin: true,
  baseUrl: 'https://www.example-novel.com',
  charset: 'utf-8',
  search: {
    url: 'https://www.example-novel.com/search?keyword={keyword}&page={page}',
    pageStart: 1,
    listItem: '.search-result li, .result-list > div',
    fields: {
      bookUrl: { selector: 'a', attr: 'href', resolveUrl: true },
      title: { selector: '.book-name, a', text: true },
      author: { selector: '.author', text: true },
      cover: { selector: 'img', attr: 'src', resolveUrl: true },
      intro: { selector: '.intro', text: true },
      latest: { selector: '.latest-chapter', text: true },
    },
  },
  catalog: {
    url: '{bookUrl}',
    fromDetail: true,
    listItem: '#list dl dd a, .chapter-list a, .catalog a',
    fields: {
      title: { text: true },
      url: { attr: 'href', resolveUrl: true },
    },
  },
  content: {
    content: '#content, .read-content, .chapter-content',
    remove: ['.ad', '#ad', '.ads', 'script', 'style', '.tips', '.bottom-ad'],
    clean: { trim: true, mergeBlank: true, paragraph: '\n\n' },
    nextPage: '.next-page a, a.next',
  },
  order: 100,
}

/**
 * 示例书源模板（GBK 站点）
 * 演示非 UTF-8 编码处理：fetcher 会以 arraybuffer 读取并用 TextDecoder('gbk') 解码。
 */
export const exampleGbkSource: SourceConfig = {
  id: 'demo-gbk',
  name: '示例书源·GBK',
  type: 'novel',
  enabled: false,
  builtin: true,
  baseUrl: 'https://www.example-gbk.com',
  charset: 'gbk',
  search: {
    url: 'https://www.example-gbk.com/search.php?keyword={keyword}',
    listItem: 'li.book-item',
    fields: {
      bookUrl: { selector: 'a', attr: 'href', resolveUrl: true },
      title: { selector: 'a', text: true },
      author: { selector: '.author', text: true },
      cover: { selector: 'img', attr: 'src', resolveUrl: true },
    },
  },
  catalog: {
    url: '{bookUrl}',
    fromDetail: true,
    listItem: '#list a, .listmain a',
    fields: {
      title: { text: true },
      url: { attr: 'href', resolveUrl: true },
    },
  },
  content: {
    content: '#content, #BookText',
    remove: ['.ad', 'script', 'style'],
    clean: { trim: true, mergeBlank: true },
  },
  order: 200,
}
