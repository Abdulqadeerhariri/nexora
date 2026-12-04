import { useEffect, useState } from 'react'
import Icon from '../../components/home/Icon.jsx'
import PostCard from '../../components/home/PostCard.jsx'
import AboutCard from '../../components/profile/AboutCard.jsx'
import FriendsCard from '../../components/profile/FriendsCard.jsx'
import ProfileHeader from '../../components/profile/ProfileHeader.jsx'
import { useAuth } from '../../context/useAuth.js'
import { usePosts } from '../../context/usePosts.js'
import './Profile.css'

const postFilters = [
  { id: 'all', label: 'All Posts', icon: 'grid' },
  { id: 'photo', label: 'Photo Posts', icon: 'photo' },
  { id: 'video', label: 'Video Posts', icon: 'play' },
]

function ProfilePage() {
  const { user } = useAuth()
  const { profilePosts, profileLoading, profileError, profileLoaded, fetchMyPosts } = usePosts()
  const [activeFilter, setActiveFilter] = useState('all')
  const sortedPosts = (user ? [...profilePosts] : [])
    .filter((post) => activeFilter === 'all' || post.type === activeFilter)
    .sort((postA, postB) => Date.parse(postB.createdAt) - Date.parse(postA.createdAt))

  useEffect(() => {
    if (user && !profileLoaded) {
      fetchMyPosts()
    }
  }, [fetchMyPosts, profileLoaded, user])



  return (
    <section className="profile-page" aria-label="Profile">
      <ProfileHeader />
      <section className="card profile-posts-section">
        <nav className="profile-post-tabs" aria-label="Filter profile posts">
          {postFilters.map((filter) => (
            <button
              className={`profile-post-tab${activeFilter === filter.id ? ' selected' : ''}`}
              key={filter.id}
              onClick={() => setActiveFilter(filter.id)}
              aria-pressed={activeFilter === filter.id}
            >
              <Icon name={filter.icon} size={16} />
              {filter.label}
            </button>
          ))}
        </nav>
        {user && profileError && <p role="alert">{profileError}</p>}
        <div className="profile-post-feed" aria-live="polite">
          {user && profileLoading && !profileLoaded ? (
            <div className="profile-empty-state">
              <div className="feed-loader" role="status" aria-live="polite">
                <span className="feed-loader-spinner" aria-hidden="true" />
                <span>Loading your posts...</span>
              </div>
            </div>
          ) : sortedPosts.length ? (
            sortedPosts.map((post) => (
              <PostCard
                key={post._id}
                post={{
                  ...post,
                  user: {
                    ...(post.user || {}),
                    fullName: post.user?.fullName ?? user?.fullName,
                    profilePic: post.user?.profilePic ?? user?.profilePic ?? null,
                  },
                  avatar: post.user?.profilePic ?? user?.profilePic ?? undefined,
                }}
              />
            ))
          ) : (!user || !profileError) && (
            <p className="profile-empty-state">No posts to show yet.</p>
          )}
        </div>
      </section>
      <aside className="profile-right-column" aria-label="Profile information">
        <AboutCard />
        <FriendsCard />
      </aside>
    </section>
  )
}

export default ProfilePage
