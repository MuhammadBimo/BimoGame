import { motion } from 'motion/react'
import { Avatar } from '@/components/art/Avatar'

const MEDALS = ['bg-[#ffd75e]', 'bg-[#d8dde8]', 'bg-[#eab08a]']

export function Ranking({ ranked, you, moodOf, winner, title = 'Peringkat', className = '' }) {
  return (
    <section aria-label={title} className={`rounded-3xl border-[3px] border-plum-800 bg-cream-50 p-3 text-left text-plum-900 ${className}`}>
      <h3 className="mb-2 text-center text-base">{title}</h3>
      <ol className="flex flex-col gap-1.5">
        {ranked.map((player) => (
          <motion.li layout key={player.id} transition={{ type: 'spring', stiffness: 420, damping: 32 }} className={`flex items-center gap-2 rounded-2xl px-2 py-1 ${player.id === you ? 'bg-sakura-100' : ''}`}>
            <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold ${MEDALS[player.rank - 1] ?? 'bg-cream-200'}`}>{player.rank}</span>
            <Avatar name={player.nickname} variant={player.variant} mood={moodOf(player)} className="size-9" />
            <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{player.nickname}{player.id === you && player.nickname !== 'Kamu' && ' (kamu)'}</span>
            <span className="shrink-0 text-xs font-extrabold">{player.id === winner ? 'Menang' : `${player.cardCount} kartu`}</span>
          </motion.li>
        ))}
      </ol>
    </section>
  )
}
