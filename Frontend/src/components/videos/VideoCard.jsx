import Icon from '../home/Icon.jsx'
import Avatar from '../common/Avatar.jsx'
import './VideoCard.css'

function VideoCard({ video }) {
  const creator = video.user?.fullName || 'Unknown creator'
  const createdAt = video.createdAt
    ? new Date(video.createdAt).toLocaleString()
    : 'Date unavailable'

  return (
    <article className="video-card">
      <div className="video-thumbnail">
        <video
          src={video.mediaUrl}
          controls
          preload="metadata"
          playsInline
          aria-label={video.caption || 'Video post'}
        >
          Your browser does not support video playback.
        </video>
      </div>
      <div className="video-card-content">
        <div className="video-creator">
          <Avatar
            src={video.user?.profilePic || video.user?.avatar || video.avatar}
            name={creator}
            alt=""
            className="avatar video-avatar"
          />
          <div className="video-creator-info">
            <strong>{creator}</strong>
            <span>{createdAt}</span>
          </div>
        </div>
        <h2 className="video-title">{video.caption || 'Video post'}</h2>
        <div className="video-stats" aria-label="Video post statistics">
          <span><Icon name="like" size={13} />{video.likesCount ?? 0} likes</span>
          <span><Icon name="comment" size={13} />{video.commentsCount ?? 0} comments</span>
          <span><Icon name="bookmark" size={13} />{video.savesCount ?? 0} saves</span>
        </div>
      </div>
    </article>
  )
}

export default VideoCard

