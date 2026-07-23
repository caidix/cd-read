import { create } from 'zustand'

interface ToastState {
  message: string | null
  show: (message: string, duration?: number) => void
  hide: () => void
}

let timer: ReturnType<typeof setTimeout> | null = null

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  show: (message, duration = 2000) => {
    set({ message })
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => set({ message: null }), duration)
  },
  hide: () => set({ message: null }),
}))

/** 全局轻量 Toast（替代原生 alert） */
export function toast(message: string, duration?: number) {
  useToastStore.getState().show(message, duration)
}

/** 渲染在 App 根部的 Toast 容器 */
export function ToastHost() {
  const message = useToastStore((s) => s.message)
  if (!message) return null
  return (
    <div className="toast-host" role="status" aria-live="polite">
      <div className="toast pr-scale-in">{message}</div>
    </div>
  )
}
