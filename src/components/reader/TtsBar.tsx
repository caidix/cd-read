import { IconPlayerPlay, IconPlayerPause, IconX } from '@tabler/icons-react'

interface TtsBarProps {
  idx: number
  total: number
  rate: number
  playing: boolean
  onChangeRate: () => void
  onToggle: () => void
  onClose: () => void
}

/** 听书控制条 */
export function TtsBar({
  idx,
  total,
  rate,
  playing,
  onChangeRate,
  onToggle,
  onClose,
}: TtsBarProps) {
  return (
    <div className="tts-bar">
      <div className="tts-progress">
        <span className="tts-time">{idx + 1}</span>
        <div className="progress">
          <div
            className="progress-fill"
            style={{ width: `${total > 1 ? (idx / (total - 1)) * 100 : 100}%` }}
          />
        </div>
        <span className="tts-time">{total}</span>
      </div>
      <div className="tts-controls">
        <button className="tts-btn" onClick={onChangeRate} aria-label="语速">
          {rate.toFixed(1)}x
        </button>
        <button className="tts-play" onClick={onToggle} aria-label={playing ? '暂停' : '播放'}>
          {playing ? <IconPlayerPause size={22} stroke={1.5} /> : <IconPlayerPlay size={22} stroke={1.5} />}
        </button>
        <button className="tts-btn" onClick={onClose} aria-label="关闭">
          <IconX size={20} stroke={1.5} />
        </button>
      </div>
    </div>
  )
}
