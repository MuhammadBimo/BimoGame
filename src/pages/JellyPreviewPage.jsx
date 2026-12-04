// Halaman pratinjau konsep karakter Jelly Swap. Tidak ditautkan di menu.
import { useEffect, useRef, useState } from 'react'
import { EXPRESSIONS } from '@/characters/jellyswap/expressions'
import { JellyVillain } from '@/characters/jellyswap/JellyVillain'
import { PreviewCard } from '@/characters/jellyswap/PreviewCard'
import { LAUGHS, playLaugh } from '@/characters/jellyswap/voice'
import { Button } from '@/components/ui/Button'

const IDLE = ['smirk', 'scheming', 'suspicious', 'wink', 'grin']
const FACE_FOR = { laugh1: 'laugh', laugh2: 'grin' }

export default function JellyPreviewPage() {
  const [expression, setExpression] = useState('smirk')
  const [alive, setAlive] = useState(true)
  const [laughing, setLaughing] = useState(null)
  const level = useRef(null)
  const timer = useRef(null)

  // mode hidup: ekspresi berganti sendiri dengan jeda tidak tetap
  useEffect(() => {
    if (!alive || laughing) return
    const next = setTimeout(() => setExpression((now) => {
      const choices = IDLE.filter((name) => name !== now)
      return choices[Math.floor(Math.random() * choices.length)]
    }), 1800 + Math.random() * 2200)
    return () => clearTimeout(next)
  }, [alive, laughing, expression])

  useEffect(() => () => clearTimeout(timer.current), [])

  const laugh = async (name) => {
    clearTimeout(timer.current)
    const voice = await playLaugh(name)
    level.current = voice.level
    setLaughing(name)
    setExpression(FACE_FOR[name])
    timer.current = setTimeout(() => {
      level.current = null
      setLaughing(null)
      setExpression('victory')
    }, voice.duration * 1000 + 150)
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8">
      <div>
        <h1 className="text-3xl">Pratinjau karakter Jelly Swap</h1>
        <p>Semua ekspresi dan tawa karakter yang dipakai di beranda dan permainan.</p>
      </div>

      <section className="grid items-center gap-6 rounded-jelly bg-[#2b0d45] p-5 text-white md:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col items-center gap-3">
          <button type="button" data-silent onClick={() => laugh('laugh1')} aria-label="Colek Jelly Swap" className="w-full max-w-sm cursor-pointer">
            <JellyVillain expression={expression} followCursor={alive && !laughing} mouthLevel={level} bouncing={Boolean(laughing)} className="w-full" />
          </button>
          <p className="font-display text-xl" role="status">{EXPRESSIONS[expression].label}</p>
          <label className="flex items-center gap-2 font-extrabold">
            <input type="checkbox" checked={alive} onChange={(e) => setAlive(e.target.checked)} className="size-5 accent-sakura-500" />
            Mode hidup (ganti ekspresi sendiri dan melirik kursor)
          </label>
        </div>
        <div className="mx-auto w-full max-w-[17rem]">
          <PreviewCard expression={expression} />
        </div>
      </section>

      <section aria-labelledby="tawa">
        <h2 id="tawa" className="text-2xl">Tawa</h2>
        <p className="mt-1">Dua rekaman yang dipakai bergantian di permainan.</p>
        <div className="mt-4 flex flex-wrap gap-4">
          {Object.entries(LAUGHS).map(([name, info]) => (
            <Button key={name} data-silent variant={laughing === name ? 'sakura' : 'peri'} onClick={() => laugh(name)}>
              {info.label}
            </Button>
          ))}
        </div>
      </section>

      <section aria-labelledby="ekspresi">
        <h2 id="ekspresi" className="text-2xl">Tujuh ekspresi</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(EXPRESSIONS).map(([name, info]) => (
            <li key={name}>
              <button type="button" onClick={() => { setAlive(false); setExpression(name) }} aria-pressed={expression === name} className="press flex w-full flex-col items-center gap-1 rounded-3xl border-[3px] border-plum-800 bg-[#e9dcff] p-3">
                <JellyVillain expression={name} className="w-full" />
                <span className="text-sm font-extrabold">{info.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
