import axios from 'axios'

/**
 * 网络请求层
 * - APP 端（Capacitor）无跨域限制，可直接爬取任意书源
 * - H5 开发期如需代理，请在 vite.config.ts 配置 server.proxy
 * - 内置 UA 伪装与请求头伪装，防简单反爬
 */

// 移动端 Safari UA，规避桌面端限制与基础反爬
const DEFAULT_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1'

export interface FetchOptions {
  userAgent?: string
  headers?: Record<string, string>
  /** 页面编码，默认 utf-8；gbk 站点自动解码 */
  charset?: string
  method?: 'GET' | 'POST'
  data?: Record<string, unknown>
  timeout?: number
}

/**
 * 获取网页 HTML（自动处理 gbk/gb2312 编码）
 */
export async function fetchHtml(url: string, opts: FetchOptions = {}): Promise<string> {
  const charset = (opts.charset ?? 'utf-8').toLowerCase()
  const isTextCharset = charset === 'utf-8' || charset === 'utf8'

  const config: Parameters<typeof axios.request>[0] = {
    url,
    method: opts.method ?? 'GET',
    data: opts.data,
    timeout: opts.timeout ?? 15000,
    headers: {
      'User-Agent': opts.userAgent ?? DEFAULT_UA,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      ...opts.headers,
    },
  }

  if (isTextCharset) {
    config.responseType = 'text'
    config.transformResponse = [(d) => d]
    const resp = await axios.request<string>(config)
    return typeof resp.data === 'string' ? resp.data : String(resp.data)
  }

  // 非 utf-8（如 gbk）：以二进制读取后用 TextDecoder 解码
  config.responseType = 'arraybuffer'
  const resp = await axios.request<ArrayBuffer>(config)
  const buffer = resp.data
  const label = charset === 'gbk' || charset === 'gb2312' ? 'gbk' : charset
  const decoder = new TextDecoder(label)
  return decoder.decode(new Uint8Array(buffer))
}
