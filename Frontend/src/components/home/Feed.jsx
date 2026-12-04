import { useEffect } from 'react'
import Composer from './Composer.jsx'
import PostCard from './PostCard.jsx'
import Stories from './Stories.jsx'
import { usePosts } from '../../context/usePosts.js'

function Feed() {
  const { homePosts, homeLoading, homeError, homeLoaded, fetchHomePosts } = usePosts()

  useEffect(() => {
    if (!homeLoaded) {
      fetchHomePosts()
    }
  }, [fetchHomePosts, homeLoaded])

  return (
    <section className="feed-column" aria-label="News feed">
      <Composer />
      <div className="feed-stories-mobile">
        <Stories />
      </div>
      {homeError && <p role="alert">{homeError}</p>}
      {homeLoading && !homeLoaded ? (
        <div className="feed-loader" role="status" aria-live="polite">
          <span className="feed-loader-spinner" aria-hidden="true" />
          <span>Loading posts...</span>
        </div>
      ) : (
        homePosts.map((post) => <PostCard key={post._id} post={post} />)
      )}
    </section>
  )
}

export default Feed
