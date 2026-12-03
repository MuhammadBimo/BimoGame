// Kipas kartu berwarna untuk beranda dan daftar game.
import { Card } from './Card'

const SAMPLE = ['r:7:1', 'y:skip:1', 'x:burst:1', 'g:3:1', 'b:reverse:1']

export function HeroCards({ width = 112 }) {
  return (
    <div className="fan relative inline-grid" aria-hidden="true">
      {SAMPLE.map((code, i) => (
        <div key={code} className="col-start-1 row-start-1" style={{ '--angle': `${(i - 2) * 15}deg` }}>
          <Card code={code} width={width} />
        </div>
      ))}
    </div>
  )
}
