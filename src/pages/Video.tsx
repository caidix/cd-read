import { IconDeviceTv } from '@tabler/icons-react'
import { AppBar } from '@/components/AppBar'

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
        <div className="state-view">
          <div className="state-icon">
            <IconDeviceTv size={48} stroke={1.5} />
          </div>
          <div className="state-text">影视聚合功能即将上线</div>
          <div className="empty-hint" style={{ padding: '8px 32px' }}>
            本 APP 已为多视频源预留完整架构，后续新增视频源即可直接追剧。
            <br />
            当前专注纯净小说阅读体验。
          </div>
        </div>
      </div>
    </div>
  )
}
