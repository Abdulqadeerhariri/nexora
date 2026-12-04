import axios from 'axios'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { FiCheck, FiHeart, FiMessageCircle, FiTrash2, FiUserPlus } from 'react-icons/fi'
import './Notifications.css'

const FILTERS = ['All', 'Likes', 'Comments', 'Follows', 'Mentions']

function getNotificationIcon(type) {
  if (type === 'like') return <FiHeart size={15} />
  if (type === 'comment') return <FiMessageCircle size={15} />
  if (type === 'follow') return <FiUserPlus size={15} />
  return <span className="notification-mention-icon">@</span>
}

function formatNotificationTime(createdAt) {
  if (!createdAt) return ''

  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return ''

  const diffMs = Date.now() - date.getTime()
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour

  if (diffMs < minute) return 'Just now'
  if (diffMs < hour) return `${Math.floor(diffMs / minute)} min ago`
  if (diffMs < day) return `${Math.floor(diffMs / hour)} hours ago`
  if (diffMs < 2 * day) return 'Yesterday'
  if (diffMs < 7 * day) return `${Math.floor(diffMs / day)} days ago`

  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function mapNotification(notification) {
  const senderName = notification?.sender?.fullName || 'Someone'
  const type = notification?.type || 'like'
  const commentText = notification?.comment?.text || notification?.message || ''
  const post = notification?.post

  let action = 'interacted with your content.'
  let target = ''

  if (type === 'like') {
    action = 'liked your post.'
  } else if (type === 'comment') {
    action = 'commented:'
    target = commentText ? `"${commentText}"` : ''
  } else if (type === 'follow') {
    action = 'started following you.'
  } else if (type === 'mention') {
    action = 'mentioned you in a comment:'
    target = commentText ? `"${commentText}"` : ''
  }

  return {
    id: notification._id,
    type,
    avatar:
      notification?.sender?.profilePic ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(senderName)}&background=0D8ABC&color=fff`,
    user: senderName,
    action,
    target,
    time: formatNotificationTime(notification?.createdAt),
    thumbnail: post?.mediaUrl || null,
    isUnread: !notification?.isRead,
  }
}

function filterToType(filter) {
  if (filter === 'Likes') return 'like'
  if (filter === 'Comments') return 'comment'
  if (filter === 'Follows') return 'follow'
  if (filter === 'Mentions') return 'mention'
  return null
}

export default function Notifications({ notifications: notificationsProp } = {}) {
  const [activeFilter, setActiveFilter] = useState('All')
  const [notifications, setNotifications] = useState(
    Array.isArray(notificationsProp) ? notificationsProp : [],
  )
  const [isLoading, setIsLoading] = useState(!Array.isArray(notificationsProp))
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const [markingId, setMarkingId] = useState(null)

  const hasProvidedNotifications = Array.isArray(notificationsProp)

  useEffect(() => {
    if (hasProvidedNotifications) return undefined

    let cancelled = false

    const fetchNotifications = async () => {
      setIsLoading(true)
      setError('')
      try {
        const response = await axios.get('http://localhost:3000/api/notification/all-notification', {
          withCredentials: true,
        })

        if (cancelled) return

        const payload = response.data?.notification ?? response.data?.notifications ?? []
        setNotifications(Array.isArray(payload) ? payload.map(mapNotification) : [])
      } catch (fetchError) {
        if (cancelled) return
        console.error('Could not load notifications:', fetchError.response?.data || fetchError.message)
        setError(fetchError.response?.data?.message || 'Unable to load notifications. Please try again.')
        setNotifications([])
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    fetchNotifications()

    return () => {
      cancelled = true
    }
  }, [hasProvidedNotifications])

  const visibleNotifications = useMemo(() => {
    const type = filterToType(activeFilter)
    if (!type) return notifications
    return notifications.filter((notification) => notification.type === type)
  }, [activeFilter, notifications])

  const handleMarkAsRead = useCallback(
    async (notificationId) => {
      if (!notificationId || markingId) return

      setMarkingId(notificationId)
      try {
        if (!hasProvidedNotifications) {
          await axios.patch(
            `http://localhost:3000/api/notification/${notificationId}/read`,
            {},
            { withCredentials: true },
          )
        }

        setNotifications((current) =>
          current.map((notification) =>
            notification.id === notificationId ? { ...notification, isUnread: false } : notification,
          ),
        )
      } catch (markError) {
        console.error('Could not mark notification as read:', markError.response?.data || markError.message)
      } finally {
        setMarkingId(null)
      }
    },
    [hasProvidedNotifications, markingId],
  )

  const handleDeleteNotification = useCallback(
    async (notificationId) => {
      if (!notificationId || deletingId) return

      setDeletingId(notificationId)
      try {
        if (!hasProvidedNotifications) {
          await axios.delete(`http://localhost:3000/api/notification/${notificationId}`, {
            withCredentials: true,
          })
        }

        setNotifications((current) =>
          current.filter((notification) => notification.id !== notificationId),
        )
      } catch (deleteError) {
        console.error('Could not delete notification:', deleteError.response?.data || deleteError.message)
      } finally {
        setDeletingId(null)
      }
    },
    [deletingId, hasProvidedNotifications],
  )

  return (
    <section className="notifications-page" aria-labelledby="notifications-title">
      <h1 id="notifications-title">Notifications</h1>
      <div className="notifications-card ui-card">
        <div className="notification-filters" role="tablist" aria-label="Notification filters">
          {FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              role="tab"
              aria-selected={activeFilter === filter}
              className={['notification-filter', activeFilter === filter ? 'active' : ''].filter(Boolean).join(' ')}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="notification-list">
          {isLoading ? (
            <p className="notification-loading" role="status" aria-live="polite">
              <span className="app-loading-spinner" aria-hidden="true" />
              Loading notifications...
            </p>
          ) : error ? (
            <p className="notification-empty notification-empty-error">{error}</p>
          ) : visibleNotifications.length === 0 ? (
            <p className="notification-empty">No notifications yet.</p>
          ) : (
            visibleNotifications.map((notification) => (
              <article
                key={notification.id}
                className={['notification-row', notification.isUnread ? 'is-unread' : ''].filter(Boolean).join(' ')}
              >
                <div className="notification-avatar-wrap">
                  <img
                    className="notification-avatar"
                    src={notification.avatar}
                    alt={notification.user}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.onerror = null
                      event.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(notification.user || 'User')}&background=0D8ABC&color=fff`
                    }}
                  />
                  <span className={`notification-type-badge ${notification.type}`} aria-hidden="true">
                    {getNotificationIcon(notification.type)}
                  </span>
                </div>

                <div className="notification-message">
                  <p>
                    <strong>{notification.user}</strong> {notification.action}
                    {notification.target ? <span> {notification.target}</span> : null}
                  </p>
                  <div className="notification-meta">
                    <span className="notification-time">{notification.time}</span>
                    {notification.isUnread ? <span className="notification-unread-pill">New</span> : null}
                  </div>
                </div>

                <div className="notification-actions">
                  <button
                    type="button"
                    className="notification-action-btn notification-action-read"
                    aria-label={notification.isUnread ? 'Mark notification as read' : 'Notification read'}
                    title={notification.isUnread ? 'Mark as read' : 'Read'}
                    disabled={!notification.isUnread || markingId === notification.id}
                    onClick={() => handleMarkAsRead(notification.id)}
                  >
                    <FiCheck size={16} />
                    <span>{markingId === notification.id ? 'Saving...' : notification.isUnread ? 'Mark read' : 'Read'}</span>
                  </button>

                  <button
                    type="button"
                    className="notification-action-btn notification-action-delete"
                    aria-label="Delete notification"
                    title="Delete notification"
                    disabled={deletingId === notification.id}
                    onClick={() => handleDeleteNotification(notification.id)}
                  >
                    <FiTrash2 size={16} />
                    <span>{deletingId === notification.id ? 'Deleting...' : 'Delete'}</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  )
}
