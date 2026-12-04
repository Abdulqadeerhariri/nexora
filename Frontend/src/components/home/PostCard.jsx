import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import Icon from './Icon.jsx'
import Avatar from '../common/Avatar.jsx'
import { useAuth } from '../../context/useAuth.js'
import { usePosts } from '../../context/usePosts.js'
import './PostCard.css'

function Comment({
  comment,
  isOwner,
  isEditing,
  isUpdating,
  isDeleting,
  editingText,
  onEdit,
  onDelete,
  onEditingTextChange,
  onCancelEdit,
  onSaveEdit,
}) {
  const name = comment.user?.fullName || comment.name || 'Unknown user'
  const avatar = comment.user?.profilePic || comment.avatar
  const message = comment.text ?? comment.message
  const time = comment.createdAt ? new Date(comment.createdAt).toLocaleString() : comment.time

  return (
    <div className="comment-row">
      <Avatar className="avatar avatar-xs" src={avatar} name={name} alt="" />
      <div className="comment-body">
        {isEditing ? (
          <form className="comment-edit-form" onSubmit={onSaveEdit}>
            <input
              type="text"
              value={editingText}
              maxLength={2200}
              aria-label="Edit comment"
              onChange={(event) => onEditingTextChange(event.target.value)}
              autoFocus
            />
            <div className="comment-edit-actions">
              <button type="submit" disabled={isUpdating || !editingText.trim()}>Save</button>
              <button type="button" disabled={isUpdating} onClick={onCancelEdit}>Cancel</button>
            </div>
          </form>
        ) : (
          <>
            <div className="comment-bubble"><strong>{name}</strong>{message}</div>
            <div className="comment-meta">
              <span>{time}</span>
              {isOwner && (
                <>
                  <button type="button" onClick={onEdit}>Edit</button>
                  <button type="button" disabled={isDeleting} onClick={onDelete}>
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function PostCard({ post, onSaveToggle }) {
  const { user } = useAuth()
  const { removePost, updatePost } = usePosts()
  const [isLiked, setIsLiked] = useState(Boolean(post.isLiked))
  const [likesCount, setLikesCount] = useState(post.likesCount ?? post.likes ?? 0)
  const [isLiking, setIsLiking] = useState(false)
  const [likeError, setLikeError] = useState('')

  const [isSaved, setIsSaved] = useState(Boolean(post.isSaved))
  const [savesCount, setSavesCount] = useState(post.savesCount ?? post.saves ?? 0)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [caption, setCaption] = useState(post.caption || '')
  const [isDeleted, setIsDeleted] = useState(false)
  const menuRef = useRef(null)

  const [isCommentInputVisible, setIsCommentInputVisible] = useState(false)
  const [comments, setComments] = useState([])
  const [commentsCount, setCommentsCount] = useState(post.commentsCount ?? post.commentCount ?? 0)
  const [commentText, setCommentText] = useState('')
  const [isCommenting, setIsCommenting] = useState(false)
  const [commentsError, setCommentsError] = useState('')
  const [commentsLoaded, setCommentsLoaded] = useState(
    (post.commentsCount ?? post.commentCount ?? 0) === 0
  )
  const [visibleCommentsCount, setVisibleCommentsCount] = useState(1)
  const [editingCommentId, setEditingCommentId] = useState(null)
  const [editingCommentText, setEditingCommentText] = useState('')
  const [isUpdatingComment, setIsUpdatingComment] = useState(false)
  const [deletingCommentId, setDeletingCommentId] = useState(null)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCaption(post.caption || '')
  }, [post._id, post.caption])

  useEffect(() => {
    if (!isMenuOpen) return
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isMenuOpen])

  useEffect(() => {
    if (!post._id || commentsCount === 0 || commentsLoaded) return

    let cancelled = false
    axios.get(`http://localhost:3000/api/comment/${post._id}`, { withCredentials: true })
      .then((response) => {
        if (!cancelled) {
          setComments(Array.isArray(response.data?.comments) ? response.data.comments : [])
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error('Could not fetch post comments:', error.response?.data || error.message)
          setCommentsError(error.response?.data?.message || 'Unable to load comments. Please try again.')
        }
      })
      .finally(() => {
        if (!cancelled) setCommentsLoaded(true)
      })

    return () => {
      cancelled = true
    }
  }, [post._id, commentsCount, commentsLoaded])

  const authorId = post.user?._id || post.user
  const isOwner = Boolean(user?._id && authorId && String(authorId) === String(user._id))

  const handleDeletePost = async () => {
    setIsMenuOpen(false)
    if (!window.confirm('Delete this post?')) return
    try {
      await axios.delete(`http://localhost:3000/api/post/${post._id}`, { withCredentials: true })
      setIsDeleted(true)
      removePost(post._id)
    } catch (error) {
      console.error('Could not delete post:', error.response?.data || error.message)
      window.alert(error.response?.data?.message || 'Unable to delete post. Please try again.')
    }
  }

  const handleUpdatePost = async () => {
    setIsMenuOpen(false)
    const nextCaption = window.prompt('Update caption', caption)
    if (nextCaption === null) return
    try {
      await axios.patch(
        `http://localhost:3000/api/post/${post._id}`,
        { caption: nextCaption },
        { withCredentials: true }
      )
      setCaption(nextCaption)
      updatePost(post._id, { caption: nextCaption })
    } catch (error) {
      console.error('Could not update post:', error.response?.data || error.message)
      window.alert(error.response?.data?.message || 'Unable to update post. Please try again.')
    }
  }

  const toggleLike = async () => {
    if (isLiking) return

    const previousLiked = isLiked
    const previousCount = likesCount

    setIsLiked(!previousLiked)
    setLikesCount(
      previousLiked ? previousCount - 1 : previousCount + 1
    )

    setIsLiking(true)
    setLikeError('')


    try {
      const response = await axios.post(
        `http://localhost:3000/api/like/${post._id}/like`,
        {},
        { withCredentials: true }
      )

      setIsLiked(response.data.isLiked)
      setLikesCount(response.data.likesCount)

    } catch (error) {
      console.error(
        'Could not toggle post like:',
        error.response?.data || error.message
      )

      setIsLiked(previousLiked)
      setLikesCount(previousCount)

      setLikeError(
        error.response?.data?.message ||
        'Unable to update like. Please try again.'
      )
    } finally {
      setIsLiking(false)
    }
  }

  const toggleSave = async () => {
    if (isSaving) return

    const previousSaved = isSaved
    const previousCount = savesCount

    setIsSaved(!previousSaved)
    setSavesCount(
      previousSaved ? previousCount - 1 : previousCount + 1
    )

    setIsSaving(true)
    setSaveError('')


    try {
      const response = await axios.post(
        `http://localhost:3000/api/save/${post._id}`,
        {},
        { withCredentials: true }
      )

      setIsSaved(response.data.isSaved)
      setSavesCount(response.data.savesCount)
      if (onSaveToggle) {
        onSaveToggle(response.data.isSaved, post._id)
      }

    } catch (error) {
      console.error(
        'Could not toggle post save:',
        error.response?.data || error.message
      )

      setIsSaved(previousSaved)
      setSavesCount(previousCount)

      setSaveError(
        error.response?.data?.message ||
        'Unable to update save. Please try again.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const makePostsComment = async (event) => {
    event.preventDefault()
    const text = commentText.trim()
    if (!text || isCommenting) return

    setIsCommenting(true)
    setCommentsError('')
    try {
      const response = await axios.post(
        `http://localhost:3000/api/comment/${post._id}/create-comment`,
        { text },
        { withCredentials: true }
      )
      const newComment = {
        ...response.data.comment,
        user: {
          _id: user?._id,
          fullName: user?.fullName,
          profilePic: currentUserAvatar,
        },
      }
      const nextCount = response.data.commentsCount ?? commentsCount + 1
      setComments((currentComments) => [newComment, ...currentComments])
      setCommentsCount(nextCount)
      setCommentsLoaded(true)
      setCommentText('')
      setVisibleCommentsCount((count) => Math.max(count, 1))
      updatePost(post._id, { commentsCount: nextCount })
    } catch (error) {
      console.error('Could not comment on post:', error.response?.data || error.message)
      setCommentsError(error.response?.data?.message || 'Unable to create comment. Please try again.')
    } finally {
      setIsCommenting(false)
    }
  }

  const handleUpdateComment = async (event, commentId) => {
    event.preventDefault()
    const text = editingCommentText.trim()
    if (!text || isUpdatingComment) return

    setIsUpdatingComment(true)
    setCommentsError('')
    try {
      const response = await axios.patch(
        `http://localhost:3000/api/comment/${commentId}`,
        { text },
        { withCredentials: true }
      )
      setComments((currentComments) => currentComments.map((comment) => (
        comment._id === commentId ? { ...comment, ...response.data.comment, text } : comment
      )))
      setCommentsLoaded(true)
      setEditingCommentId(null)
      setEditingCommentText('')
    } catch (error) {
      console.error('Could not update comment:', error.response?.data || error.message)
      setCommentsError(error.response?.data?.message || 'Unable to update comment. Please try again.')
    } finally {
      setIsUpdatingComment(false)
    }
  }

  const handleDeleteComment = async (commentId) => {
    setDeletingCommentId(commentId)
    setCommentsError('')
    try {
      const response = await axios.delete(
        `http://localhost:3000/api/comment/${commentId}`,
        { withCredentials: true }
      )
      const nextCount = response.data.commentsCount ?? Math.max(0, commentsCount - 1)
      setComments((currentComments) => currentComments.filter((comment) => comment._id !== commentId))
      setCommentsCount(nextCount)
      setCommentsLoaded(true)
      setVisibleCommentsCount((count) => Math.max(1, count - 1))
      updatePost(post._id, { commentsCount: nextCount })
    } catch (error) {
      console.error('Could not delete comment:', error.response?.data || error.message)
      setCommentsError(error.response?.data?.message || 'Unable to delete comment. Please try again.')
    } finally {
      setDeletingCommentId(null)
    }
  }

  const authorName = post.user?.fullName || 'Unknown user'
  const authorAvatar = post.user?.profilePic || post.user?.avatar || post.avatar
  const currentUserAvatar = post.currentUserAvatar || user?.profilePic

  if (isDeleted) return null

  return (
    <article className="card post-card">
      <header className="post-header">
        <Avatar className="avatar avatar-sm" src={authorAvatar} name={authorName} alt="" />
        <div className="post-author">
          <strong>{authorName}</strong>
          <div className="post-meta">{post.createdAt ? new Date(post.createdAt).toLocaleString() : post.time}<span>·</span><Icon name="globe" size={11} /></div>
        </div>
        <div className="post-menu" ref={menuRef}>
          <button
            className="more-button"
            type="button"
            aria-label="More post options"
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <Icon name="more" size={18} />
          </button>
          {isMenuOpen && isOwner && (
            <div className="post-menu-dropdown" role="menu">
              <button type="button" className="post-menu-item" role="menuitem" onClick={handleUpdatePost}>
                Update
              </button>
              <button type="button" className="post-menu-item post-menu-item-danger" role="menuitem" onClick={handleDeletePost}>
                Delete
              </button>
            </div>
          )}
        </div>
      </header>
      {caption && <p className="post-copy">{caption}</p>}
      <div className={`post-media${post.imageClass ? ` ${post.imageClass}` : ''}`}>
        {post.type === 'video' ? (
          <>
            <video
              className="post-media-bg"
              src={post.mediaUrl}
              aria-hidden="true"
              tabIndex={-1}
              muted
              autoPlay
              loop
              playsInline
              preload="metadata"
            />
            <video className="post-image" src={post.mediaUrl} controls playsInline preload="metadata" />
          </>
        ) : (
          <>
            <img
              className="post-media-bg"
              src={post.mediaUrl || post.image}
              alt=""
              aria-hidden="true"
            />
            <img
              className="post-image"
              src={post.mediaUrl || post.image}
              alt={caption || post.imageAlt || ''}
            />
          </>
        )}
        {post.type !== 'video' && post.isVideo && (
          <span className="post-video-indicator" aria-label="Video post">
            <Icon name="playCircle" size={42} />
            {post.duration && <span>{post.duration}</span>}
          </span>
        )}
      </div>
      <div className="post-stats">
        <span className="reaction-count">
          <span className="reaction-icons">
            <Icon name="like" size={17} fill="#2563eb" className="reaction-like" />
          </span>
          {likesCount}
        </span>
        <span className="post-stat">{commentsCount} {commentsCount === 1 ? 'Comment' : 'Comments'}</span>
        <span className="post-stat">{savesCount} Save</span>
      </div>
      <div className="post-actions">
        <button
          className={`post-action${isLiked ? ' liked' : ''}`}
          type="button"
          aria-pressed={isLiked}
          disabled={isLiking}
          onClick={toggleLike}
        >
          <Icon name="like" size={16} fill={isLiked ? 'currentColor' : 'none'} />
          {isLiked ? 'Liked' : 'Like'}
        </button>
        <button
          className="post-action"
          type="button"
          aria-expanded={isCommentInputVisible}
          onClick={() => setIsCommentInputVisible((visible) => !visible)}
        >
          <Icon name="comment" size={16} />Comment
        </button>
        <button className={`post-action${isSaved ? ' saved' : ''}`}
          type="button"
          aria-pressed={isSaved}
          disabled={isSaving}
          onClick={toggleSave}
        ><Icon name="bookmark" size={16} fill={isSaved ? 'currentColor' : 'none'} />{isSaved ? 'Saved' : 'Save'}</button>
        <button className="post-action"><Icon name="share" size={16} />Share</button>
      </div>
      {likeError && <p className="post-like-error" role="alert">{likeError}</p>}
      {saveError && <p className="post-like-error" role="alert">{saveError}</p>}
      {(commentsCount > 0 || isCommentInputVisible) && (
        <div className="comments">
          {comments.slice(0, visibleCommentsCount).map((comment) => {
            const commentId = comment._id
            const isCommentOwner = String(comment.user?._id || comment.user) === String(user?._id)
            return (
              <Comment
                key={commentId}
                comment={comment}
                isOwner={isCommentOwner}
                isEditing={editingCommentId === commentId}
                isUpdating={isUpdatingComment}
                isDeleting={deletingCommentId === commentId}
                editingText={editingCommentText}
                onEdit={() => {
                  setEditingCommentId(commentId)
                  setEditingCommentText(comment.text || '')
                }}
                onDelete={() => handleDeleteComment(commentId)}
                onEditingTextChange={setEditingCommentText}
                onCancelEdit={() => {
                  setEditingCommentId(null)
                  setEditingCommentText('')
                }}
                onSaveEdit={(event) => handleUpdateComment(event, commentId)}
              />
            )
          })}
          {!commentsLoaded && <p className="comments-status">Loading comments...</p>}
          {commentsLoaded && !commentsError && commentsCount > comments.length && (
            <p className="comments-status">Some comments could not be loaded.</p>
          )}
          {visibleCommentsCount < comments.length && (
            <button
              className="view-comments"
              type="button"
              onClick={() => setVisibleCommentsCount((count) => count + 3)}
            >
              See more...
            </button>
          )}
          {isCommentInputVisible && (
            <form className="comment-input-row" onSubmit={makePostsComment}>
              <Avatar className="avatar avatar-xs" src={currentUserAvatar} name={user?.fullName} alt="" />
              <div className="comment-input">
                <input
                  type="text"
                  value={commentText}
                  maxLength={2200}
                  placeholder="Write a comment..."
                  aria-label="Write a comment"
                  onChange={(event) => setCommentText(event.target.value)}
                />
                <Icon name="smile" size={15} />
              </div>
              <button
                className="send-button"
                type="submit"
                aria-label="Send comment"
                disabled={isCommenting || !commentText.trim()}
              >
                <Icon name="send" size={14} />
              </button>
            </form>
          )}
          {commentsError && <p className="comments-error" role="alert">{commentsError}</p>}
        </div>
      )}
    </article>
  )
}

export default PostCard
