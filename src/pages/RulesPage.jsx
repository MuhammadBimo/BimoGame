import { Bot } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { HowToPlay } from '@/games/flippycards/HowToPlay'

export default function RulesPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-8">
      <h1 className="text-3xl sm:text-4xl">Cara main FlippyCards</h1>
      <div className="rounded-jelly border-[3px] border-plum-800 bg-cream-50 p-5 shadow-lip">
        <HowToPlay />
      </div>
      <div><Button as={Link} to="/flippycards" variant="matcha" icon={Bot}>Main FlippyCards</Button></div>
    </div>
  )
}
