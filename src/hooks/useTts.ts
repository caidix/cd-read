import { useState, useEffect, useRef, useCallback } from 'react'
import { useReaderStore } from '@/store/useReaderStore'
import { splitSentences } from '@/lib/readerUtils'
import { toast } from '@/components/Toast'

interface UseTtsParams {
  /** 当前章节正文（作为续读 effect 触发源 + 段落派生源） */
  content: string
  /** 章节是否加载中 */
  loading: boolean
  /** 语速（来自 useReaderStore） */
  ttsRate: number
  /** 更新 store（用于改语速） */
  update: (patch: { ttsRate: number }) => void
}

/** 从正文派生段落（与 Reader 中 paragraphs 定义一致） */
function toParagraphs(content: string): string[] {
  return content.split(/\n{2,}/).filter((p) => p.trim().length > 0)
}

/** TTS 听书状态与操作（从 Reader.tsx 整段搬家，逻辑不变） */
export function useTts({ content, loading, ttsRate, update }: UseTtsParams) {
  const [ttsOpen, setTtsOpen] = useState(false)
  const [ttsPlaying, setTtsPlaying] = useState(false)
  const [ttsSentences, setTtsSentences] = useState<string[]>([])
  const [ttsIdx, setTtsIdx] = useState(0)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const ttsSentencesRef = useRef<string[]>([])
  const ttsRateRef = useRef(1)
  /** 选区朗读标记：speakText 设置后跳过下一次自动启动 effect，避免整章重播覆盖选区 */
  const skipNextAutoStartRef = useRef(false)
  const ttsOpenRef = useRef(ttsOpen)
  ttsOpenRef.current = ttsOpen
  const voicesRef = useRef(voices)
  voicesRef.current = voices

  useEffect(() => {
    ttsRateRef.current = ttsRate
  }, [ttsRate])

  const speakSentence = useCallback((i: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const synth = window.speechSynthesis
    synth.cancel()
    const sent = ttsSentencesRef.current[i]
    if (!sent) {
      setTtsPlaying(false)
      return
    }
    const u = new SpeechSynthesisUtterance(sent)
    u.lang = 'zh-CN'
    u.rate = ttsRateRef.current
    const vuri = useReaderStore.getState().ttsVoice
    if (vuri) {
      const v = voicesRef.current.find((x) => x.voiceURI === vuri)
      if (v) u.voice = v
    }
    u.onend = () => {
      if (i + 1 < ttsSentencesRef.current.length) {
        setTtsIdx(i + 1)
        speakSentence(i + 1)
      } else {
        setTtsPlaying(false)
      }
    }
    synth.speak(u)
  }, [])

  const startTts = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast('当前环境不支持听书')
      return
    }
    const sents = splitSentences(toParagraphs(content).join('\n'))
    if (sents.length === 0) return
    ttsSentencesRef.current = sents
    setTtsSentences(sents)
    setTtsIdx(0)
    setTtsOpen(true)
    // 朗读启动统一交给下方 effect，避免双启动
  }, [content])

  /** 朗读指定文本（供"听此段"使用） */
  const speakText = useCallback((text: string) => {
    const sents = splitSentences(text)
    ttsSentencesRef.current = sents
    setTtsSentences(sents)
    setTtsIdx(0)
    // 仅在 ttsOpen 从 false→true 时标记（否则 effect 不触发，标记会残留误伤后续续读）
    if (!ttsOpenRef.current) skipNextAutoStartRef.current = true
    setTtsOpen(true)
    setTtsPlaying(true)
    speakSentence(0)
  }, [speakSentence])

  const toggleTts = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const synth = window.speechSynthesis
    if (ttsPlaying) {
      synth.pause()
      setTtsPlaying(false)
    } else if (synth.paused) {
      synth.resume()
      setTtsPlaying(true)
    } else {
      speakSentence(ttsIdx)
      setTtsPlaying(true)
    }
  }, [ttsPlaying, speakSentence, ttsIdx])

  const changeRate = useCallback(() => {
    const next = [1, 1.5, 2, 0.5][([1, 1.5, 2, 0.5].indexOf(ttsRate) + 1) % 4]
    // 同步 ref 后再重播，否则当前句仍用旧速率（store 更新是异步的）
    ttsRateRef.current = next
    update({ ttsRate: next })
    if (ttsPlaying) speakSentence(ttsIdx)
  }, [ttsRate, ttsPlaying, speakSentence, ttsIdx, update])

  const closeTts = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setTtsOpen(false)
    setTtsPlaying(false)
  }, [])

  /* 章节内容变化时，若正在听书则续读到新章节 */
  useEffect(() => {
    // 选区朗读（speakText）自己启动了播放，跳过本次 effect 避免整章重播覆盖
    if (skipNextAutoStartRef.current) {
      skipNextAutoStartRef.current = false
      return
    }
    if (ttsOpen && !loading && content) {
      const sents = splitSentences(toParagraphs(content).join('\n'))
      ttsSentencesRef.current = sents
      setTtsSentences(sents)
      setTtsIdx(0)
      setTtsPlaying(true)
      speakSentence(0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, ttsOpen, loading])

  /* 语音列表枚举 */
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const synth = window.speechSynthesis
    const load = () => setVoices(synth.getVoices())
    load()
    if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', load)
    return () => {
      if (typeof synth.removeEventListener === 'function') synth.removeEventListener('voiceschanged', load)
    }
  }, [])

  return {
    ttsOpen,
    ttsPlaying,
    ttsSentences,
    ttsIdx,
    voices,
    startTts,
    speakText,
    toggleTts,
    changeRate,
    closeTts,
  }
}
