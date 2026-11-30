import { useCallback, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

interface CompareSliderProps {
  before: string
  after: string
  beforeLabel?: string
  afterLabel?: string
}

export function CompareSlider({
  before,
  after,
  beforeLabel = 'Original',
  afterLabel = 'Fitted',
}: CompareSliderProps) {
  const [position, setPosition] = useState(55)
  const frameRef = useRef<HTMLDivElement | null>(null)

  const moveTo = useCallback((clientX: number) => {
    const frame = frameRef.current
    if (!frame) return
    const bounds = frame.getBoundingClientRect()
    if (bounds.width === 0) return
    const percent = ((clientX - bounds.left) / bounds.width) * 100
    setPosition(Math.min(100, Math.max(0, percent)))
  }, [])

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    moveTo(event.clientX)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.buttons === 0) return
    moveTo(event.clientX)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setPosition((value) => Math.max(0, value - step))
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      setPosition((value) => Math.min(100, value + step))
    }
    if (event.key === 'Home') setPosition(0)
    if (event.key === 'End') setPosition(100)
  }

  return (
    <div
      className="compare"
      ref={frameRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
    >
      <img className="compare__image" src={after} alt={`${afterLabel} result`} draggable={false} />
      <div className="compare__before" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
        <img className="compare__image" src={before} alt={beforeLabel} draggable={false} />
      </div>

      <span className="compare__tag compare__tag--left">{beforeLabel}</span>
      <span className="compare__tag compare__tag--right">{afterLabel}</span>

      <div
        className="compare__handle"
        style={{ left: `${position}%` }}
        role="slider"
        tabIndex={0}
        aria-label="Compare original and fitted photo"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        onKeyDown={handleKeyDown}
      >
        <span className="compare__grip" aria-hidden="true" />
      </div>
    </div>
  )
}
