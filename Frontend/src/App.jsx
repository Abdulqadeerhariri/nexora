import { useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/home/header/Header.jsx'
import Sidebar from './components/home/sidebar/Sidebar.jsx'
import { PostsProvider } from './context/PostsContext.jsx'
import { useAuth } from './context/useAuth.js'
import AuthPage from './pages/Auth/AuthPage.jsx'
import Explore from './pages/Explore/Explore.jsx'
import Home from './pages/Home/Home.jsx'
import Notifications from './pages/Notifications/Notifications.jsx'
import Profile from './pages/Profile/Profile.jsx'
import Saved from './pages/Saved/Saved.jsx'
import Settings from './pages/Settings/Settings.jsx'
import Videos from './pages/Videos/Videos.jsx'
import ProductRoute from './router/ProductRoute.jsx'
import PublicRoute from './router/publicRoute.jsx'

const pageTitles = {
  '/': 'Home',
  '/videos': 'Videos',
  '/profile': 'Profile',
  '/settings': 'Settings',
  '/explore': 'Explore',
  '/notifications': 'Notifications',
  '/saved': 'Saved Posts',
}

const authPages = {
  '/login': 'Login',
  '/signup': 'Sign Up',
  '/forgot-password': 'Forgot Password',
  '/verify-email': 'Email Verification',
  '/verify-reset-otp': 'Verify Reset OTP',
  '/reset-password': 'Reset Password',
}

const mainClassNames = {
  Videos: 'video-main',
  Profile: 'profile-main',
  Settings: 'settings-main',
  Explore: 'explore-main',
  Notifications: 'notifications-main',
  'Saved Posts': 'saved-main',
}

function AppLayout({ activePage }) {
  return (
    <div className="app-shell">
      <Header activePage={activePage} />
      <div className="page-layout">
        <Sidebar activePage={activePage} />
        <main className={['main-content', mainClassNames[activePage]].filter(Boolean).join(' ')}>
          <PostsProvider>
            <Outlet />
          </PostsProvider>
        </main>
      </div>
    </div>
  )
}

function App() {
  const { pathname } = useLocation()
  const { loading } = useAuth()
  const authPage = authPages[pathname]
  const activePage = pageTitles[pathname] ?? 'Home'

  useEffect(() => {
    document.title = `NEXORA | ${authPage ?? activePage}`
  }, [activePage, authPage])

  if (loading) {
    return (
      <main className="app-loading-screen" role="status" aria-live="polite">
        <div className="app-loading-brand">
          <img src="/nexora.svg" alt="" />
          <span>NEXORA</span>
        </div>
        <span className="app-loading-spinner" aria-hidden="true" />
        <span className="app-loading-message">Loading...</span>
      </main>
    )
  }

  return (
    <Routes>
      <Route element={<ProductRoute />}>
        <Route element={<AppLayout activePage={activePage} />}>
          <Route index element={<Home />} />
          <Route path="videos" element={<Videos />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
          <Route path="explore" element={<Explore />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="saved" element={<Saved />} />
        </Route>
      </Route>
      <Route element={<PublicRoute />}>
        <Route path="login" element={<AuthPage page="Login" />} />
        <Route path="signup" element={<AuthPage page="Sign Up" />} />
        <Route path="register" element={<Navigate to="/signup" replace />} />
        <Route path="verify-email" element={<AuthPage page="Email Verification" />} />
      </Route>
      <Route path="forgot-password" element={<AuthPage page="Forgot Password" />} />
      <Route path="verify-reset-otp" element={<AuthPage page="Verify Reset OTP" />} />
      <Route path="reset-password" element={<AuthPage page="Reset Password" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
