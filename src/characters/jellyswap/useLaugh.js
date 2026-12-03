// Memutar tawa sambil menggerakkan mulut karakter selama suaranya berlangsung.
import { useCallback, useEffect, useRef, useState } from 'react'
import { playLaugh } from './voice'

export function useLaugh() {
  const level = useRef(null)
  const [laughing, setLaughing] = useState(false)
  const timer = useRef(null)
  const run = useRef(0)

  useEffect(
    () => () => {
      run.current += 1
      clearTimeout(timer.current)
    },
    [],
  )

  const laugh = useCallback(async (name) => {
    const mine = ++run.current
    const voice = await playLaugh(name)
    if (mine !== run.current) return
    clearTimeout(timer.current)
    level.current = voice.level
    setLaughing(true)
    timer.current = setTimeout(() => {
      level.current = null
      setLaughing(false)
    }, voice.duration * 1000 + 120)
  }, [])

  return { level, laughing, laugh }
}
