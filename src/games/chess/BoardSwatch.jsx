// Pratinjau kecil tema papan (4x4 petak + bingkai), tanpa 3D.
import { boardTheme } from './boardThemes'

export function BoardSwatch({ theme }) {
  const { swatch, inlay } = boardTheme(theme)
  const style = { '--sw-light': swatch.light, '--sw-dark': swatch.dark, '--sw-frame': swatch.frame, '--sw-inlay': inlay }
  return (
    <span className="board-swatch" style={style} aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => <i key={i} />)}
    </span>
  )
}
