import { useEffect, useState } from 'react'
import axios from 'axios'
import { useAuth } from '../../context/useAuth.js'
import PostCard from '../../components/home/PostCard.jsx'
import './Videos.css'

function VideosPage() {
  const { user } = useAuth()
  const [videos, setVideos] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isCurrent = true

    const getVideos = async () => {
      setIsLoading(true)
      setErrorMessage('')

      try {
        const response = await axios.get(
          'http://localhost:3000/api/post/all-posts',
          { withCredentials: true }
        )
        const allPosts = response.data?.allPosts

        if (!Array.isArray(allPosts)) {
          throw new Error('The posts response did not contain a valid post list.')
        }

        if (isCurrent) {
          setVideos(allPosts.filter((post) => post.type === 'video'))
        }
      } catch (error) {
        if (isCurrent) {
          console.error(
            'Could not load video posts:',
            error.response?.data || error.message
          )
          setErrorMessage(
            error.response?.data?.message ||
            'Unable to load videos. Please try again.'
          )
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false)
        }
      }
    }

    if (user) {
      getVideos()
    }

    return () => {
      isCurrent = false
    }
  }, [user])

  return (
    <section className="videos-page" aria-label="Videos">
      <div className="videos-heading-row">
        <h1>Videos</h1>
      </div>
      <nav className="video-tabs" aria-label="Video categories">
        <span className="video-tab selected" aria-current="page">All Videos</span>
      </nav>
      {isLoading ? (
        <div className="feed-loader" role="status" aria-live="polite">
          <span className="feed-loader-spinner" aria-hidden="true" />
          <span>Loading videos...</span>
        </div>
      ) : errorMessage ? (
        <p className="video-feed-message" role="alert">{errorMessage}</p>
      ) : videos.length === 0 ? (
        <p className="video-feed-message">No video posts to show yet.</p>
      ) : (
        <div className="videos-feed">
          {videos.map((video) => (
            <PostCard key={video._id} post={video} />
          ))}
        </div>
      )}
    </section>
  )
}

export default VideosPage
