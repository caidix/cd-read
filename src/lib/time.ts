import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

/** 相对时间：刚刚 / 3 分钟前 / 2 天前 */
export function fromNow(ts: number): string {
  return dayjs(ts).fromNow()
}

/** 绝对日期：2026/07/23 */
export function formatDate(ts: number): string {
  return dayjs(ts).format('YYYY/MM/DD')
}
