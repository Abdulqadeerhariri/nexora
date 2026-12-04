import { useRef, useState } from 'react'
import Icon from './Icon.jsx'
import Avatar from '../common/Avatar.jsx'
import './Composer.css'
import { usePosts } from '../../context/usePosts.js'
import { useAuth } from '../../context/useAuth.js'

function Composer() {
  const { user } = useAuth()
  const [selectedFile, setSelectedFile] = useState(null)
  const fileInputRef = useRef(null)
  const [postCaption, setPostCaption] = useState('')
  const [localError, setLocalError] = useState('')
  const { uploadState, createPost, clearUploadStatus } = usePosts()

  const isSubmitting = uploadState.isSubmitting
  const uploadProgress = uploadState.progress
  const errorMessage = localError || uploadState.errorMessage
  const successMessage = uploadState.successMessage

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null
    setSelectedFile(file)
    setLocalError('')
    clearUploadStatus()
  }

  const handleRemoveFile = () => {
    setSelectedFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError('')
    clearUploadStatus()

    if (!selectedFile) {
      setLocalError('Select a photo or video to post.')
      return
    }

    const result = await createPost({ caption: postCaption, file: selectedFile })
    if (result?.ok) {
      setPostCaption('')
      setSelectedFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <section className="card composer" aria-label="Create a post">
      <form onSubmit={handleSubmit}>
        <div className="composer-top">
          <Avatar
            className="avatar avatar-md"
            src={user?.profilePic}
            name={user?.fullName}
            alt=""
          />
          <input
            type="text"
            name="caption"
            maxLength={2200}
            className="composer-prompt"
            value={postCaption}
            onChange={(e) => setPostCaption(e.target.value)}
            placeholder="write a caption for the current post."
            disabled={isSubmitting}
          />
        </div>
        <div className="composer-bottom">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            id="inputFile"
            className="composer-file-input"
            onChange={handleFileChange}
            disabled={isSubmitting}
          />
          <button
            type="button"
            className="composer-upload-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSubmitting}
          >
            <span className="composer-upload-icon">
              <Icon name="photo" size={16} />
            </span>
            <span>Photo/Video</span>
          </button>
          {selectedFile && (
            <div className="composer-selected-file">
              <span className="composer-selected-file-name" title={selectedFile.name}>
                {selectedFile.name}
              </span>
              <button
                type="button"
                className="composer-remove-file"
                onClick={handleRemoveFile}
                aria-label="Remove selected file"
                disabled={isSubmitting}
              >
                &times;
              </button>
            </div>
          )}
          <button type="submit" className="post-button" disabled={isSubmitting}>
            {isSubmitting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>

      {errorMessage && (
        <p className="composer-message composer-message-error" role="alert">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p className="composer-message composer-message-success" role="status">
          {successMessage}
        </p>
      )}

      {isSubmitting && (
        <div
          className="create-post-upload"
          role="status"
          aria-label={uploadProgress === null ? 'Uploading post' : `Uploading post: ${uploadProgress}%`}
        >
          <span className="create-post-loader" aria-hidden="true" />
          <div className="create-post-upload-details">
            <span>{uploadProgress === null ? 'Uploading post…' : `Uploading post… ${uploadProgress}%`}</span>
            <div className="create-post-progress-track">
              <span
                className={`create-post-progress-fill${uploadProgress === null ? ' is-indeterminate' : ''}`}
                style={uploadProgress === null ? undefined : { width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default Composer
