import { BrowserRouter, Route, Routes } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import PlayPage from '@/pages/PlayPage'
import EntryPage from '@/pages/EntryPage'
import GamesPage from '@/pages/GamesPage'
import HomePage from '@/pages/HomePage'
import JellyPreviewPage from '@/pages/JellyPreviewPage'
import NotFoundPage from '@/pages/NotFoundPage'
import RoomPage from '@/pages/RoomPage'
import RulesPage from '@/pages/RulesPage'
import StatusPage from '@/pages/StatusPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/games" element={<GamesPage />} />
          <Route path="/create" element={<EntryPage mode="create" />} />
          <Route path="/join" element={<EntryPage mode="join" />} />
          <Route path="/room/:code" element={<RoomPage />} />
          <Route path="/solo" element={<PlayPage />} />
          <Route path="/cara-main" element={<RulesPage />} />
          <Route path="/pratinjau/jelly-swap" element={<JellyPreviewPage />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
