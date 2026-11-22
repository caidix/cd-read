import { Capacitor } from '@capacitor/core'
import { Http as CapacitorHttp } from '@capacitor-community/http'
import axios from 'axios'

/**
 * 网络请求层
 * - Web 端（开发 / H5）：走 axios，开发期可用 vite server.proxy 规避跨域
 * - 原生端（Android / iOS）：走 @capacitor-community/http，请求在原生层发起，
 *   绕过 WebView 的 CORS 限制，并原生支持 http 明文流量（配合 usesCleartextTraffic）
 * 内置 UA 伪装与请求头伪装，防简单反爬。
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
  data?: Record<string, unknown> | string
  timeout?: number
}

interface ResolvedHeaders {
  'User-Agent': string
  Accept: string
  'Accept-Language': string
  [k: string]: string
}

function buildHeaders(opts: FetchOptions): ResolvedHeaders {
  return {
    'User-Agent': opts.userAgent ?? DEFAULT_UA,
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    ...opts.headers,
  }
}

/**
 * Web 端 CORS 代理（可选）。
 * 原生 APP 走 CapacitorHttp 已绕过 CORS，无需此代理。
 * 桌面 / H5 端要直接抓取外部书源站点会被浏览器 CORS 拦截；
 * 可在此填入一个「自建或可信」的 CORS 代理前缀（如 'https://your-proxy/?url='）。
 * 留空 '' 表示不启用兜底——此时桌面端在线阅读建议改用原生 APP（安卓 / iOS）。
 * 注意：不要使用来路不明的公共代理转发你的阅读流量。
 */
const WEB_CORS_PROXY = ''

/** 判断目标 URL 是否与当前页面跨域（同源无需走代理） */
function isCrossOrigin(url: string): boolean {
  try {
    return new URL(url).origin !== window.location.origin
  } catch {
    return true
  }
}

/** Web 端统一请求封装（文本 / 二进制自动解码） */
async function axiosFetch(
  rawUrl: string,
  opts: FetchOptions,
  isTextCharset: boolean,
  charset: string,
): Promise<string> {
  // 浏览器 XHR 禁止脚本设置这些头，axios 设置会触发 "Refused to set unsafe header" 警告。
  // 这些头在 Web 端由浏览器自动处理（UA 自动带、Referer 由导航策略控制），原生端才真正生效，故 Web 端剥离。
  const FORBIDDEN_WEB_HEADERS = new Set([
    'User-Agent',
    'Referer',
    'Accept-Encoding',
    'Host',
    'Connection',
    'Origin',
    'Content-Length',
  ])
  const webHeaders: Record<string, string> = {}
  for (const [k, v] of Object.entries(buildHeaders(opts))) {
    if (!FORBIDDEN_WEB_HEADERS.has(k)) webHeaders[k] = v
  }
  const config: Parameters<typeof axios.request>[0] = {
    url: rawUrl,
    method: opts.method ?? 'GET',
    data: opts.data,
    timeout: opts.timeout ?? 15000,
    headers: webHeaders,
  }
  if (isTextCharset) {
    config.responseType = 'text'
    config.transformResponse = [(d) => d]
    const resp = await axios.request<string>(config)
    return typeof resp.data === 'string' ? resp.data : String(resp.data)
  }
  config.responseType = 'arraybuffer'
  const resp = await axios.request<ArrayBuffer>(config)
  const label = charset === 'gbk' || charset === 'gb2312' ? 'gbk' : charset
  return decodeBytes(resp.data, label)
}

/** 将二进制（ArrayBuffer 或 number[]）按编码解码为字符串 */
function decodeBytes(buffer: ArrayBuffer | number[], label: string): string {
  const u8 = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : Uint8Array.from(buffer)
  return new TextDecoder(label).decode(u8)
}

/**
 * 获取网页 HTML（自动处理 gbk/gb2312 编码）
 * 平台自适应：Web → axios；原生 → CapacitorHttp（绕过 CORS）
 */
export async function fetchHtml(url: string, opts: FetchOptions = {}): Promise<string> {
  const charset = (opts.charset ?? 'utf-8').toLowerCase()
  const isTextCharset = charset === 'utf-8' || charset === 'utf8'
  const headers = buildHeaders(opts)
  const timeout = opts.timeout ?? 15000

  // ===== Web 端：axios（开发期可配 vite server.proxy 解决跨域）=====
  if (Capacitor.getPlatform() === 'web') {
    try {
      return await axiosFetch(url, opts, isTextCharset, charset)
    } catch (err) {
      // 跨域 / 网络失败时，若配置了 CORS 代理则重试一次（仅外部跨域；原生 APP 不受影响）
      if (WEB_CORS_PROXY && isCrossOrigin(url)) {
        try {
          return await axiosFetch(WEB_CORS_PROXY + encodeURIComponent(url), opts, isTextCharset, charset)
        } catch {
          /* 代理仍失败，抛出原始错误 */
        }
      }
      throw err
    }
  }

  // ===== 原生端：CapacitorHttp（原生请求，绕过 CORS）=====
  const nativeOpts = {
    url,
    headers,
    connectTimeout: timeout,
    readTimeout: timeout,
    ...(opts.method === 'POST' ? { method: 'POST', data: opts.data } : {}),
  }
  if (isTextCharset) {
    const resp = await CapacitorHttp.get({ ...nativeOpts, responseType: 'text' as const })
    return typeof resp.data === 'string' ? resp.data : String(resp.data)
  }
  const resp = await CapacitorHttp.get({ ...nativeOpts, responseType: 'arraybuffer' as const })
  const label = charset === 'gbk' || charset === 'gb2312' ? 'gbk' : charset
  return decodeBytes(resp.data as ArrayBuffer | number[], label)
}
