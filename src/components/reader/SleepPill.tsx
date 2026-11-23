import { IconClock, IconX } from '@tabler/icons-react'
import { formatSleep } from '@/lib/readerUtils'

interface SleepPillProps {
  seconds: number
  onStop: () => void
}

/** 睡眠定时胶囊 */
export function SleepPill({ seconds, onStop }: SleepPillProps) {
  return (
    <div
      className="sleep-pill"
      style={{
        position: 'absolute',
        top: 'max(14px, env(safe-area-inset-top, 0))',
        right: 16,
        zIndex: 25,
      }}
      onClick={onStop}
    >
      <IconClock size={14} stroke={1.5} />
      <span className="sp-time">{formatSleep(seconds)}</span>
      <span className="sp-x">
        <IconX size={12} stroke={1.5} />
      </span>
    </div>
  )
}
