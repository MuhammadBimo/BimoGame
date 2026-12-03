// Maskot BimoGame: jelly yang sama dengan karakter pemain.
import { Avatar } from '@/components/art/Avatar'

export function Mascot({ className = '' }) {
  return <Avatar name="BimoGame" variant={0} mood="idle" className={`aspect-square h-auto ${className}`} />
}
