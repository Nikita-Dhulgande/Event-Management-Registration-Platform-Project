import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Dashboard from './pages/dashboard/Dashboard'
import EventList from './pages/events/EventList'
import CreateEvent from './pages/events/CreateEvent'
import EventDetail from './pages/events/EventDetail'
import PublicEvent from './pages/public/PublicEvent'
import NotFound from './pages/NotFound'

function AppLayout() {
  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <Navbar/>
      <main className="app-main"><Outlet/></main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: { borderRadius: '10px', fontSize: '14px' },
            success: { iconTheme: { primary: '#6366f1', secondary: '#fff' } },
          }}
        />
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login/>}/>
          <Route path="/register" element={<Register/>}/>
          <Route path="/event/:slug" element={<PublicEvent/>}/>
          <Route path="/e/:slug" element={<PublicEvent/>}/>

          {/* Protected routes */}
          <Route element={<ProtectedRoute><AppLayout/></ProtectedRoute>}>
            <Route path="/dashboard" element={<Dashboard/>}/>
            <Route path="/events" element={<EventList/>}/>
            <Route path="/events/new" element={<CreateEvent/>}/>
            <Route path="/events/:id" element={<EventDetail/>}/>
          </Route>

          {/* Redirects */}
          <Route path="/" element={<Navigate to="/dashboard" replace/>}/>
          <Route path="*" element={<NotFound/>}/>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
