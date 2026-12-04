import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import axios from 'axios'
import Avatar from '../../components/common/Avatar.jsx'
import { useAuth } from '../../context/useAuth.js'
import './Explore.css'

function getUserId(value) {
  if (!value) return ''
  if (typeof value === 'string') return value
  return String(value._id || value.id || '')
}

function Explore() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const searchTerm = searchParams.get('search')?.trim().toLowerCase() || ''
  const [people, setPeople] = useState([])
  const [followingIds, setFollowingIds] = useState(() => new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [pendingUserId, setPendingUserId] = useState('')

  useEffect(() => {
    let isCurrent = true

    async function loadExploreData() {
      setLoading(true)
      setError('')
      setActionError('')

      try {
        const [usersResponse, followingResponse] = await Promise.all([
          axios.get('http://localhost:3000/api/user/all-users', {
            withCredentials: true,
          }),
          axios.get('http://localhost:3000/api/follow/all-following', {
            withCredentials: true,
          }),
        ])

        if (!isCurrent) return

        const allUsers = Array.isArray(usersResponse.data?.allUsers)
          ? usersResponse.data.allUsers
          : []
        const allFollowing = Array.isArray(followingResponse.data?.allFollowing)
          ? followingResponse.data.allFollowing
          : []

        setPeople(allUsers)
        setFollowingIds(
          new Set(
            allFollowing
              .map((item) => getUserId(item?.following))
              .filter(Boolean)
          )
        )
      } catch (requestError) {
        if (isCurrent) {
          console.error('Could not load explore data:', requestError.response?.data || requestError.message)
          setError(requestError.response?.data?.message || 'Unable to load users right now.')
        }
      } finally {
        if (isCurrent) {
          setLoading(false)
        }
      }
    }

    loadExploreData()

    return () => {
      isCurrent = false
    }
  }, [user])

  const handleFollowToggle = async (userId) => {
    if (!userId || pendingUserId) return

    const isCurrentlyFollowing = followingIds.has(userId)
    setPendingUserId(userId)
    setActionError('')

    try {
      if (isCurrentlyFollowing) {
        await axios.delete(`http://localhost:3000/api/follow/${userId}/unfollow`, {
          withCredentials: true,
        })
        setFollowingIds((prev) => {
          const next = new Set(prev)
          next.delete(userId)
          return next
        })
      } else {
        await axios.post(
          `http://localhost:3000/api/follow/${userId}/follow`,
          {},
          {
            withCredentials: true,
          }
        )
        setFollowingIds((prev) => new Set(prev).add(userId))
      }
    } catch (requestError) {
      console.error('Could not update follow status:', requestError.response?.data || requestError.message)
      setActionError(
        requestError.response?.data?.message ||
          (isCurrentlyFollowing
            ? 'Unable to unfollow user. Please try again.'
            : 'Unable to follow user. Please try again.')
      )
    } finally {
      setPendingUserId('')
    }
  }

  const currentUserId = getUserId(user)
  const visiblePeople = useMemo(() => {
    const users = people.filter((person) => {
      if (!getUserId(person)) return false
      if (!searchTerm) return true

      const fullName = person?.fullName?.toLowerCase() || ''
      const email = person?.email?.toLowerCase() || ''
      return fullName.includes(searchTerm) || email.includes(searchTerm)
    })

    return [...users].sort((a, b) => {
      const aIsCurrent = getUserId(a) === currentUserId ? 0 : 1
      const bIsCurrent = getUserId(b) === currentUserId ? 0 : 1
      if (aIsCurrent !== bIsCurrent) return aIsCurrent - bIsCurrent
      return (a?.fullName || '').localeCompare(b?.fullName || '')
    })
  }, [currentUserId, people, searchTerm])

  return (
    <section className="explore-page" aria-labelledby="explore-heading">
      <div className="explore-header">
        <h1 id="explore-heading">Explore</h1>
        <p>{searchTerm ? `Search results for "${searchParams.get('search')?.trim()}".` : 'Discover people on NEXORA.'}</p>
      </div>

      {loading ? (
        <div className="explore-loading" role="status" aria-live="polite">
          <span className="explore-loading-spinner" aria-hidden="true" />
          <span>Loading people...</span>
        </div>
      ) : null}

      {!loading && error ? (
        <p className="explore-status explore-status-error" role="alert">
          {error}
        </p>
      ) : null}

      {!loading && !error && actionError ? (
        <p className="explore-status explore-status-error" role="alert">
          {actionError}
        </p>
      ) : null}

      {!loading && !error && visiblePeople.length === 0 ? (
        <p className="explore-status">
          {searchTerm ? 'No people match your search.' : 'No people to show right now.'}
        </p>
      ) : null}

      {!loading && !error && visiblePeople.length > 0 ? (
        <div className="explore-people-grid">
          {visiblePeople.map((person) => {
            const personId = getUserId(person)
            const name = person?.fullName || 'Unknown user'
            const isCurrentUser = personId === currentUserId
            const isFollowingUser = followingIds.has(personId)
            const isPending = pendingUserId === personId
            const subtitle = isCurrentUser
              ? 'Active now'
              : person?.email
                ? `@${person.email.split('@')[0]}`
                : 'NEXORA member'

            return (
              <article
                className={`explore-person-card${isCurrentUser ? ' is-current-user' : ''}`}
                key={personId}
              >
                <div className="explore-person-media">
                  <Avatar
                    src={person?.profilePic || ''}
                    name={name}
                    alt={`${name} profile picture`}
                  />
                  {isCurrentUser ? <span className="explore-current-badge">You</span> : null}
                </div>
                <div className="explore-person-info">
                  <h2 className="explore-person-name">{name}</h2>
                  <p className="explore-person-subtitle">{subtitle}</p>
                </div>
                <button
                  type="button"
                  className={`explore-follow-button${isCurrentUser ? ' is-current' : ''}${isFollowingUser ? ' is-following' : ''}`}
                  onClick={() => handleFollowToggle(personId)}
                  disabled={isCurrentUser || isPending}
                >
                  {isCurrentUser
                    ? 'Your profile'
                    : isPending
                      ? isFollowingUser
                        ? 'Unfollowing...'
                        : 'Following...'
                      : isFollowingUser
                        ? 'Unfollow'
                        : 'Follow'}
                </button>
              </article>
            )
          })}
        </div>
      ) : null}
    </section>
  )
}

export default Explore
