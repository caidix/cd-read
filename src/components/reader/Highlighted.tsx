import type { ReactNode } from 'react'
import { escapeRegExp } from '@/lib/readerUtils'
import type { Annotation } from '@/types'

interface HighlightedProps {
  text: string
  anns: Annotation[]
}

/** 在段落中按批注文本包裹高亮 */
export function Highlighted({ text, anns }: HighlightedProps): ReactNode {
  if (!anns.length) return text
  const uniq = Array.from(new Set(anns.map((a) => a.text)))
  const re = new RegExp(`(${uniq.map(escapeRegExp).join('|')})`, 'g')
  const parts = text.split(re)
  return parts.map((part, i) => {
    const ann = anns.find((a) => a.text === part)
    if (ann) {
      return (
        <mark key={i} className={ann.type === 'mint' ? 'hl-mint' : 'hl-primary'}>
          {part}
        </mark>
      )
    }
    return part
  })
}
