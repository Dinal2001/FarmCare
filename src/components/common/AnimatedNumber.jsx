import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '../../utils/motion'

const DURATION = 700

/** Counts from the previous value to the new one. */
export default function AnimatedNumber({ value, format }) {
  const [shown, setShown] = useState(reducedMotion ? value : 0)
  const from = useRef(shown)

  useEffect(() => {
    if (reducedMotion) {
      setShown(value)
      return undefined
    }
    const start = from.current
    let frame
    let began
    const step = (now) => {
      began ??= now
      const progress = Math.min((now - began) / DURATION, 1)
      const next = progress === 1 ? value : Math.round(start + (value - start) * (1 - (1 - progress) ** 3))
      from.current = next
      setShown(next)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value])

  return format(shown)
}
