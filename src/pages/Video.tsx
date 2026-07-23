import { IconDeviceTv } from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'
import { StateView } from '@/components/StateView'

/**
 * 影视页（预留架构，当前为空白页）
 * 未来扩展：视频源聚合、video.js / hls.js 播放器、视频缓存与进度记忆。
 * 架构已通过 SourceConfig.video 类型预留，新增视频源零代码改动。
 */
export function Video() {
  return (
    <div className="page">
      <AppBar title="影视" />
      <div className="page-body no-scrollbar">
        <StateView type="empty" text="影视聚合功能即将上线，纯净追剧敬请期待" />
      </div>
    </div>
  )
}
