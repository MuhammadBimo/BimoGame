import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import ChessPage from '@/pages/ChessPage'
import FlippyCardsPage from '@/pages/FlippyCardsPage'
import HomePage from '@/pages/HomePage'
import JellyPreviewPage from '@/pages/JellyPreviewPage'
import NotFoundPage from '@/pages/NotFoundPage'
import RoomPage from '@/pages/RoomPage'
import RulesPage from '@/pages/RulesPage'
import StatusPage from '@/pages/StatusPage'
import UndercoverPage from '@/pages/UndercoverPage'

const PlayPage = lazy(() => import('@/pages/PlayPage'))
const ChessPlayPage = lazy(() => import('@/pages/ChessPlayPage'))
const ChessRoomPage = lazy(() => import('@/pages/ChessRoomPage'))

// tautan lama tetap berfungsi
function Moved({ to }) {
  const { search } = useLocation()
  return <Navigate to={to + search} replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* layar permainan Chess penuh, tanpa kerangka situs */}
        <Route path="/chess/main" element={<Suspense fallback={<p role="status" className="chess-loading">Menyiapkan papan…</p>}><ChessPlayPage /></Suspense>} />
        <Route path="/chess/room/:code" element={<Suspense fallback={<p role="status" className="chess-loading">Membuka room…</p>}><ChessRoomPage /></Suspense>} />
        <Route element={<AppShell />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/flippycards" element={<FlippyCardsPage />} />
          <Route path="/flippycards/main" element={<Suspense fallback={<p role="status" className="py-16 text-center font-extrabold">Menyiapkan arena…</p>}><PlayPage /></Suspense>} />
          <Route path="/flippycards/cara-main" element={<RulesPage />} />
          <Route path="/chess" element={<ChessPage />} />
          <Route path="/undercover" element={<UndercoverPage />} />
          <Route path="/room/:code" element={<RoomPage />} />
          <Route path="/pratinjau/jelly-swap" element={<JellyPreviewPage />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="/games" element={<Moved to="/" />} />
          <Route path="/create" element={<Moved to="/flippycards" />} />
          <Route path="/join" element={<Moved to="/flippycards?mode=join" />} />
          <Route path="/solo" element={<Moved to="/flippycards" />} />
          <Route path="/cara-main" element={<Moved to="/flippycards/cara-main" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
