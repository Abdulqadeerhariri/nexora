import { useEffect, useState } from 'react'
import axios from 'axios'
import Icon from '../../components/home/Icon.jsx'
import Avatar from '../../components/common/Avatar.jsx'
import './Saved.css'

function Saved() {
  const [activeType, setActiveType] = useState('photo')
  const [savedItems, setSavedItems] = useState([])
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [removingPostId, setRemovingPostId] = useState(null)

  useEffect(() => {
    let isCurrent = true

    const getAllSavedPosts = async () => {
      setIsLoading(true)
      setErrorMessage('')
      try {
        const response = await axios.get('http://localhost:3000/api/save/saved-posts', {
          withCredentials: true,
        })
        if (isCurrent) {
          setSavedItems(Array.isArray(response.data?.savedPosts) ? response.data.savedPosts : [])
        }
      } catch (error) {
        if (isCurrent) {
          console.error('Could not fetch saved posts:', error.response?.data || error.message)
          setErrorMessage(error.response?.data?.message || 'Unable to load saved posts. Please try again.')
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false)
        }
      }
    }

    getAllSavedPosts()

    return () => {
      isCurrent = false
    }
  }, [])

  const handleUnsave = async (postId) => {
    if (!postId || removingPostId) return

    setRemovingPostId(postId)
    setErrorMessage('')
    try {
      await axios.post(`http://localhost:3000/api/save/${postId}`, {}, {
        withCredentials: true,
      })
      setSavedItems((prev) => prev.filter((item) => item.post?._id !== postId))
    } catch (error) {
      console.error('Could not unsave post:', error.response?.data || error.message)
      setErrorMessage(error.response?.data?.message || 'Unable to unsave post. Please try again.')
    } finally {
      setRemovingPostId(null)
    }
  }

  const visibleItems = savedItems.filter((item) => {
    const postType = item.post?.type === 'video' ? 'video' : 'photo'
    return postType === activeType
  })

  const formatPostTime = (value) => {
    if (!value) return 'Saved post'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return 'Saved post'
    return date.toLocaleString()
  }

  return (
    <section className="saved-page" aria-label="Saved Posts">
      <header className="saved-page-heading">
        <div>
          <h1>Saved Posts</h1>
          <p>Your saved photos and videos, all in one place.</p>
        </div>
      </header>
      <nav className="saved-type-tabs" aria-label="Saved post type">
        {['photo', 'video'].map((type) => (
          <button
            type="button"
            className={`saved-type-tab${activeType === type ? ' active' : ''}`}
            key={type}
            onClick={() => setActiveType(type)}
            aria-pressed={activeType === type}
          >
            <Icon name={type === 'photo' ? 'photo' : 'play'} size={13} />
            {type === 'photo' ? 'Photos' : 'Videos'}
          </button>
        ))}
      </nav>

      {errorMessage && <p className="saved-error-state" role="alert">{errorMessage}</p>}

      <div className="saved-post-grid" aria-live="polite">
        {isLoading ? (
          <div className="feed-loader" role="status" aria-live="polite">
            <span className="feed-loader-spinner" aria-hidden="true" />
            <span>Loading saved posts...</span>
          </div>
        ) : visibleItems.length ? (
          visibleItems.map((item) => {
            const post = item.post
            if (!post) return null

            const author = post.user || {}
            const authorName = author.fullName || 'Unknown user'
            const authorImage = author.profilePicUrl || author.profilePic || author.avatar
            const isVideo = post.type === 'video'
            const mediaSrc = post.mediaUrl || post.imgUrl || post.video
            const isRemoving = removingPostId === post._id

            return (
              <article className="saved-post-card" key={item._id || post._id}>
                <div className="saved-post-image-wrap">
                  {isVideo ? (
                    <video
                      className="saved-post-media"
                      src={mediaSrc}
                      controls
                      playsInline
                      preload="metadata"
                    />
                  ) : (
                    <img
                      src={mediaSrc}
                      alt={post.caption || 'Saved post'}
                      loading="lazy"
                    />
                  )}
                  <button
                    type="button"
                    className="saved-post-unsave"
                    aria-label="Unsave post"
                    title="Unsave post"
                    onClick={() => handleUnsave(post._id)}
                    disabled={isRemoving}
                  >
                    <Icon name="bookmark" size={13} fill="white" />
                  </button>
                </div>

                <div className="saved-post-info">
                  <div className="saved-post-author">
                    <Avatar className="avatar avatar-xs" src={authorImage} name={authorName} alt={authorName} loading="lazy" />
                    <div>
                      <strong>{authorName}</strong>
                      <span>{formatPostTime(post.createdAt)}</span>
                    </div>
                  </div>

                  <p>{post.caption?.trim() || 'No caption'}</p>

                  <div className="saved-post-stats" aria-label="Post stats">
                    <span><Icon name="like" size={11} /> {post.likesCount ?? 0}</span>
                    <span><Icon name="comment" size={11} /> {post.commentsCount ?? 0}</span>
                    <span><Icon name="save" size={11} /> {post.savesCount ?? 0}</span>
                    <span className="saved-post-kind">{isVideo ? 'Video' : 'Photo'}</span>
                  </div>
                </div>
              </article>
            )
          })
        ) : (
          <p className="saved-empty-state">No saved {activeType}s to show.</p>
        )}
      </div>
    </section>
  )
}

export default Saved
