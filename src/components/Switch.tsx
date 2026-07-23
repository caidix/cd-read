import { cx } from '@/lib/utils'

interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  'aria-label'?: string
}

/** 轻量开关：主色调滑块，无厚重立体感 */
export function Switch({ checked, onChange, disabled, ...rest }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      className={cx('switch', checked && 'switch-on')}
      onClick={() => !disabled && onChange(!checked)}
      {...rest}
    >
      <span className="switch-knob" />
    </button>
  )
}
