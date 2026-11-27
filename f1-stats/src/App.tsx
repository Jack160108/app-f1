import { Navigate, Route, Routes } from 'react-router-dom'
import CalendarPage from './pages/CalendarPage'
import RaceDetailPage from './pages/RaceDetailPage'
import { getDefaultYear } from './lib/season'

// Tabella delle route: ogni URL corrisponde a una "vista".
//   /                     -> reindirizza all'anno corrente
//   /2026                 -> calendario della stagione
//   /2026/gp/1234         -> dettaglio del Gran Premio con meeting_key 1234
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={`/${getDefaultYear()}`} replace />} />
      <Route path="/:year" element={<CalendarPage />} />
      <Route path="/:year/gp/:meetingKey" element={<RaceDetailPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
