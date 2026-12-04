import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import Icon from '../Icon.jsx'
import { useAuth } from '../../../context/useAuth.js'
import './Sidebar.css'

const navigation = [
  { label: 'Home', icon: 'home', href: '/' },
  { label: 'Videos', icon: 'video', href: '/videos' },
  { label: 'Explore', icon: 'search', href: '/explore' },
  { label: 'Notifications', icon: 'bell', href: '/notifications' },
  { label: 'Saved Posts', icon: 'bookmark', href: '/saved' },
  { label: 'Profile', icon: 'user', href: '/profile' },
  { label: 'Settings', icon: 'settings', href: '/settings' },
]

function Sidebar({ activePage }) {
  const { user } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!user) return undefined

    let cancelled = false

    const fetchUnreadCount = async () => {
      try {
        const response = await axios.get('http://localhost:3000/api/notification/unread-count', {
          withCredentials: true,
        })

        if (!cancelled) {
          setUnreadCount(Number(response.data?.unreadCount) || 0)
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Could not load unread notification count:', error.response?.data || error.message)
        }
      }
    }

    fetchUnreadCount()

    return () => {
      cancelled = true
    }
  }, [activePage, user])

  return (
    <aside className="sidebar">
      <nav className="side-nav" aria-label="Main navigation">
        {navigation.map((item) => (
          item.href ? (
            <Link
              key={item.label}
              className={`nav-item${activePage === item.label ? ' active' : ''}`}
              to={item.href}
              aria-current={activePage === item.label ? 'page' : undefined}
            >
              <Icon name={item.icon} size={19} className={activePage === item.label && item.label === 'Home' ? 'filled' : ''} fill={activePage === item.label && item.label === 'Home' ? 'currentColor' : 'none'} />
              <span>{item.label}</span>
              {item.label === 'Notifications' && user && unreadCount > 0 ? (
                <span className="nav-count" aria-label={`${unreadCount} unread notifications`}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </Link>
          ) : (
            <button key={item.label} className="nav-item">
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.label === 'Notifications' && user && unreadCount > 0 ? (
                <span className="nav-count" aria-label={`${unreadCount} unread notifications`}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </button>
          )
        ))}
      </nav>
    </aside>
  )
}

export default Sidebar
