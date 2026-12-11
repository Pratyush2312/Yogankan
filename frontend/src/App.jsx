import './App.css'
import JudgePanel from './components/JudgePanel'
import Login from './components/Login'
import { Route, Routes, useLocation } from 'react-router'
import Admin from './components/Admin'
import Landing from './components/Landing'
import AdminLogin from './components/AdminLogin'
import { Toaster } from 'react-hot-toast'
import { AnimatePresence } from 'framer-motion'
import ProtectedRoute from './routes/ProtectedRoutes';

function App() {
  const location = useLocation()
  return (
    <>
      <AnimatePresence mode="wait">
        <Toaster />
        <Routes location={location} key={location.pathname}>
          {/* Public routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<AdminLogin />} />

          {/* Protected judge route */}
          <Route element={<ProtectedRoute allowedRoles={["judge"]} />}>
            <Route path="/judge" element={<JudgePanel />} />
          </Route>

          {/* Protected admin route */}
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin/panel" element={<Admin />} />
          </Route>

          <Route path="/unauthorized" element={<h1>403 - Access Denied</h1>} />
        </Routes>
      </AnimatePresence>
    </>
  );
}

export default App
