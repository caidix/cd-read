import { useState, useRef, useCallback, useEffect, type MutableRefObject } from 'react'
import { toast } from '@/components/Toast'

interface UseAutoReadSleepParams {
  mode: 'scroll' | 'page'
  ttsOpen: boolean
  /** 镜像 ref（异步回调读最新值） */
  scrollRef: MutableRefObject<HTMLDivElement | null>
  loadingRef: MutableRefObject<boolean>
  currentIndexRef: MutableRefObject<number>
  chaptersRef: MutableRefObject<unknown[]>
  pagesRef: MutableRefObject<number>
  pageIndexRef: MutableRefObject<number>
  autoReadSecondsRef: MutableRefObject<number>
  loadChapter: (i: number) => void
  goPage: (delta: number) => void
  closeTts: () => void
}

/** 自动阅读 + 睡眠定时（从 Reader.tsx 整段搬家，逻辑不变） */
export function useAutoReadSleep({
  mode,
  ttsOpen,
  scrollRef,
  loadingRef,
  currentIndexRef,
  chaptersRef,
  pagesRef,
  pageIndexRef,
  autoReadSecondsRef,
  loadChapter,
  goPage,
  closeTts,
}: UseAutoReadSleepParams) {
  const [autoRead, setAutoRead] = useState(false)
  const autoReadRaf = useRef<number | null>(null)
  const autoReadTimer = useRef<number | null>(null)
  const [sleepLeft, setSleepLeft] = useState<number | null>(null)
  const [sleepPreset, setSleepPreset] = useState<number | null>(null)
  const sleepTimerRef = useRef<number | null>(null)

  const stopAutoRead = useCallback(() => {
    if (autoReadRaf.current != null) {
      cancelAnimationFrame(autoReadRaf.current)
      autoReadRaf.current = null
    }
    if (autoReadTimer.current != null) {
      clearInterval(autoReadTimer.current)
      autoReadTimer.current = null
    }
    setAutoRead(false)
  }, [])

  const startAutoRead = useCallback(() => {
    if (typeof window === 'undefined') return
    if (ttsOpen) {
      toast('听书时无法自动阅读')
      return
    }
    if (loadingRef.current) {
      toast('章节加载中，请稍候')
      return
    }
    if (mode === 'scroll' && !scrollRef.current) {
      toast('阅读区域尚未就绪，请稍候')
      return
    }
    setAutoRead(true)
    if (mode === 'scroll') {
      const node = scrollRef.current!
      let last = performance.now()
      const tick = (now: number) => {
        const dt = (now - last) / 1000
        last = now
        const el = scrollRef.current
        if (!el) {
          stopAutoRead()
          return
        }
        if (loadingRef.current) {
          autoReadRaf.current = requestAnimationFrame(tick)
          return
        }
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2
        if (atBottom) {
          if (currentIndexRef.current < chaptersRef.current.length - 1) {
            loadChapter(currentIndexRef.current + 1)
            last = performance.now()
            autoReadRaf.current = requestAnimationFrame(tick)
            return
          }
          stopAutoRead()
          toast('已读完本书')
          return
        }
        el.scrollTop += (el.clientHeight / autoReadSecondsRef.current) * dt
        autoReadRaf.current = requestAnimationFrame(tick)
      }
      autoReadRaf.current = requestAnimationFrame(tick)
    } else {
      const autoFlip = () => {
        const ci = currentIndexRef.current
        const pi = pageIndexRef.current
        const pg = pagesRef.current
        if (pi < pg - 1) {
          goPage(1)
        } else if (ci < chaptersRef.current.length - 1) {
          loadChapter(ci + 1)
        } else {
          stopAutoRead()
          toast('已读完本书')
        }
      }
      autoReadTimer.current = window.setInterval(
        autoFlip,
        Math.max(1, autoReadSecondsRef.current) * 1000,
      )
    }
  }, [mode, ttsOpen, scrollRef, loadingRef, currentIndexRef, chaptersRef, pagesRef, pageIndexRef, autoReadSecondsRef, loadChapter, goPage, stopAutoRead])

  const toggleAutoRead = useCallback(() => {
    if (autoRead) stopAutoRead()
    else startAutoRead()
  }, [autoRead, stopAutoRead, startAutoRead])

  const finishSleep = useCallback(() => {
    stopAutoRead()
    closeTts()
    toast('已到睡眠时间，已为你暂停')
  }, [stopAutoRead, closeTts])

  const startSleep = (mins: number) => {
    if (sleepTimerRef.current != null) clearInterval(sleepTimerRef.current)
    setSleepLeft(mins * 60)
    sleepTimerRef.current = window.setInterval(() => {
      setSleepLeft((s) => {
        if (s == null) return null
        if (s <= 1) {
          if (sleepTimerRef.current != null) {
            clearInterval(sleepTimerRef.current)
            sleepTimerRef.current = null
          }
          finishSleep()
          setSleepPreset(null)
          return null
        }
        return s - 1
      })
    }, 1000)
  }

  const stopSleep = () => {
    if (sleepTimerRef.current != null) clearInterval(sleepTimerRef.current)
    sleepTimerRef.current = null
    setSleepLeft(null)
    setSleepPreset(null)
  }

  const applySleep = (mins: number | null) => {
    if (mins == null) stopSleep()
    else {
      startSleep(mins)
      setSleepPreset(mins)
    }
  }

  /* 卸载时清理计时器 */
  useEffect(() => {
    return () => {
      if (autoReadRaf.current != null) cancelAnimationFrame(autoReadRaf.current)
      if (autoReadTimer.current != null) clearInterval(autoReadTimer.current)
      if (sleepTimerRef.current != null) clearInterval(sleepTimerRef.current)
    }
  }, [])

  return {
    autoRead,
    stopAutoRead,
    startAutoRead,
    toggleAutoRead,
    sleepLeft,
    sleepPreset,
    applySleep,
    stopSleep,
  }
}
