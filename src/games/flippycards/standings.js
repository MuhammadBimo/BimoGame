// Peringkat: pemenang paling atas, lalu kartu tersisa paling sedikit. Jumlah sama = peringkat sama.
export function rankPlayers(players, winner) {
  const score = (p) => (p.id === winner ? -1 : p.cardCount)
  const sorted = [...players].sort((a, b) => score(a) - score(b))
  return sorted.map((p) => ({ ...p, rank: sorted.findIndex((other) => score(other) === score(p)) + 1 }))
}

// Ekspresi di layar akhir.
export function finalMood(player, ranked, winner) {
  if (player.id === winner) return 'happy'
  if (player.rank === ranked.at(-1).rank) return 'cry'
  return player.rank === 2 ? 'think' : 'angry'
}
