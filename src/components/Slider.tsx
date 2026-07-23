import { cx } from '@/lib/utils'

interface SliderProps {
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  className?: string
  'aria-label'?: string
}

/** 轻量滑块（基于原生 range，可访问、零依赖） */
export function Slider({ value, min, max, step = 1, onChange, className, ...rest }: SliderProps) {
  return (
    <input
      type="range"
      className={cx('slider', className)}
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onChange(Number(e.target.value))}
      {...rest}
    />
  )
}
