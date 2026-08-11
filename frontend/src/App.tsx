import { Routes, Route, Navigate } from 'react-router-dom'
import HomePage from './pages/HomePage'
import PatientPage from './pages/PatientPage'
import StatsPage from './pages/StatsPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<StatsPage />} />
      <Route path="/patient" element={<HomePage />} />
      <Route path="/patient/:patientId" element={<PatientPage />} />
    </Routes>
  )
}
