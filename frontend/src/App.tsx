import { Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import PatientPage from './pages/PatientPage'
import StatsPage from './pages/StatsPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/thong-ke" element={<StatsPage />} />
      <Route path="/patient/:patientId" element={<PatientPage />} />
    </Routes>
  )
}
