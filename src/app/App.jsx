import { MotionConfig } from 'motion/react'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import HomePage from '@/pages/HomePage'
import RoomPage from '@/pages/RoomPage'
import NotFoundPage from '@/pages/NotFoundPage'

const SoloPage = lazy(() => import('@/pages/SoloPage'))

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/room/:code" element={<RoomPage />} />
          <Route path="/solo" element={<Suspense fallback={null}><SoloPage /></Suspense>} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  )
}
