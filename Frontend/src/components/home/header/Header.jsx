import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import Icon from '../Icon.jsx'
import Avatar from '../../common/Avatar.jsx'
import { useAuth } from '../../../context/useAuth.js'
import './Header.css'

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 30 30" fill="none" aria-hidden="true">
      <path d="M3 4.5C3 2.8 5.1 2 6.3 3.2L24.8 22c1.3 1.3.4 3.5-1.4 3.5h-4.2L3 9.3V4.5Z" fill="currentColor" />
      <path d="M3 13.2 13.6 24c1 1 2.8.3 2.8-1.1V18L3 4.8v8.4Z" fill="currentColor" opacity=".72" />
      <path d="M19 3.8h5.6c1 0 1.8.8 1.8 1.8v6.8c0 1.6-1.9 2.4-3 1.2L19 9V3.8Z" fill="currentColor" opacity=".9" />
    </svg>
  )
}

function Header({ activePage }) {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [unreadCount, setUnreadCount] = useState(0)
  const [search, setSearch] = useState(
    () => new URLSearchParams(location.search).get('search') || ''
  )

  const navigateToSearch = (value) => {
    const searchTerm = value.trim()
    const destination = searchTerm
      ? `/explore?search=${encodeURIComponent(searchTerm)}`
      : '/explore'
    navigate(destination, { replace: true })
  }

  const handleSearch = (event) => {
    event.preventDefault()
    navigateToSearch(search)
  }

  const handleSearchChange = (event) => {
    const value = event.target.value
    setSearch(value)
    navigateToSearch(value)
  }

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
  }, [user, activePage])

  return (
    <header className="topbar">
      <Link className="brand" to="/" aria-label="NEXORA home">
        <BrandMark />
        <span>NEXORA</span>
      </Link>
      <form className="search-field" role="search" onSubmit={handleSearch}>
        <input
          aria-label="Search people"
          name="search"
          placeholder="Search people or users..."
          value={search}
          onChange={handleSearchChange}
        />
        <button type="submit" aria-label="Search people">
          <Icon name="search" size={16} />
        </button>
      </form>
      <div className="header-actions" aria-label="Quick navigation">
        <Link className={`icon-button${activePage === 'Home' ? ' is-current' : ''}`} to="/" aria-label="Home">
          <Icon name="home" size={19} className={activePage === 'Home' ? 'filled' : ''} fill={activePage === 'Home' ? 'currentColor' : 'none'} />
        </Link>
        <Link className={`icon-button${activePage === 'Videos' ? ' is-current' : ''}`} to="/videos" aria-label="Videos">
          <Icon name="video" size={18} />
        </Link>
        <Link
          className={`icon-button${activePage === 'Notifications' ? ' is-current' : ''}`}
          to="/notifications"
          aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        >
          <Icon name="bell" size={18} />
          {user && unreadCount > 0 ? <span className="notification-dot">{unreadCount > 99 ? '99+' : unreadCount}</span> : null}
        </Link>
        <Link className={`profile-menu${activePage === 'Profile' ? ' is-profile-current' : ''}`} to="/profile" aria-label="Your profile">
          <Avatar src={user?.profilePic} name={user?.fullName} alt="" className="avatar avatar-xs" />
          <span aria-hidden="true">⌄</span>
        </Link>
      </div>
    </header>
  )
}

export default Header
