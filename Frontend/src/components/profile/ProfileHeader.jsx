import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import Icon from '../home/Icon.jsx'
import Avatar from '../common/Avatar.jsx'
import { useAuth } from '../../context/useAuth.js'
import { usePosts } from '../../context/usePosts.js'

function ProfileHeader() {
  const { user, setUser } = useAuth()
  const { profilePosts, profileLoaded, fetchMyPosts } = usePosts()
  const [followerCount, setFollowerCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [profilePic, setProfilePic] = useState(user?.profilePic || null)
  const [coverPic, setCoverPic] = useState(user?.coverPic || null)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [isUpdatingCover, setIsUpdatingCover] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const [coverError, setCoverError] = useState('')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const fileInputRef = useRef(null)
  const coverInputRef = useRef(null)
  const menuRef = useRef(null)
  const postCount = profileLoaded ? profilePosts.length : 0

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfilePic(user?.profilePic || null)
  }, [user?.profilePic])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCoverPic(user?.coverPic || null)
  }, [user?.coverPic])

  useEffect(() => {
    if (user && !profileLoaded) {
      fetchMyPosts()
    }
  }, [fetchMyPosts, profileLoaded, user])

  useEffect(() => {
    let isMounted = true

    const getMyFollowers = async () => {
      try {
        const response = await axios.get(
          'http://localhost:3000/api/follow/all-follower',
          { withCredentials: true }
        )

        if (isMounted) {
          setFollowerCount(response.data.allFollower?.length ?? 0)
        }
      } catch (error) {
        console.error('Could not fetch your follower count:', error.response?.data || error.message)
      }
    }

    if (user) {
      getMyFollowers()
    }

    return () => {
      isMounted = false
    }
  }, [user])

  useEffect(() => {
    let isMounted = true

    const getMyFollowing = async () => {
      try {
        const response = await axios.get(
          'http://localhost:3000/api/follow/all-following',
          { withCredentials: true }
        )

        if (isMounted) {
          setFollowingCount(response.data.allFollowing?.length ?? 0)
        }
      } catch (error) {
        console.error('Could not fetch your following count:', error.response?.data || error.message)
      }
    }

    if (user) {
      getMyFollowing()
    }

    return () => {
      isMounted = false
    }
  }, [user])

  useEffect(() => {
    let isMounted = true

    const getProfile = async () => {
      try {
        const response = await axios.get(
          'http://localhost:3000/api/user/profile',
          { withCredentials: true }
        )
        const nextProfilePic = response.data?.profile?.profilePic || null
        const nextCoverPic = response.data?.profile?.coverPic || null
        if (isMounted) {
          setProfilePic(nextProfilePic)
          setCoverPic(nextCoverPic)
          setUser((prev) => (prev ? {
            ...prev,
            profilePic: nextProfilePic,
            coverPic: nextCoverPic
          } : prev))
        }
      } catch (error) {
        console.error('Could not fetch your profile:', error.response?.data || error.message)
      }
    }

    if (user?._id) {
      getProfile()
    }

    return () => {
      isMounted = false
    }
  }, [setUser, user?._id])

  useEffect(() => {
    if (!isMenuOpen) return undefined

    const handlePointerDown = (event) => {
      if (menuRef.current?.contains(event.target)) return
      setIsMenuOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [isMenuOpen])

  const handleAvatarClick = () => {
    if (!isUploadingAvatar) {
      fileInputRef.current?.click()
    }
    setIsMenuOpen(false)
  }

  const handleCoverClick = () => {
    if (!isUpdatingCover) {
      coverInputRef.current?.click()
    }
    setIsMenuOpen(false)
  }

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setAvatarError('')
    setIsUploadingAvatar(true)

    try {
      const formData = new FormData()
      formData.append('profilePic', file)

      const response = await axios.patch(
        'http://localhost:3000/api/user/profile-picture',
        formData,
        { withCredentials: true }
      )

      const nextProfilePic = response.data?.profile?.profilePic || null
      setProfilePic(nextProfilePic)
      setUser((prev) => (prev ? { ...prev, profilePic: nextProfilePic } : prev))
    } catch (error) {
      console.error('Could not update profile picture:', error.response?.data || error.message)
      setAvatarError(error.response?.data?.message || 'Unable to update profile picture. Please try again.')
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const handleCoverChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setCoverError('')
    setIsUpdatingCover(true)

    try {
      const formData = new FormData()
      formData.append('coverPic', file)

      const response = await axios.patch(
        'http://localhost:3000/api/user/cover-picture',
        formData,
        { withCredentials: true }
      )

      const nextCoverPic = response.data?.profile?.coverPic || null
      setCoverPic(nextCoverPic)
      setUser((prev) => (prev ? { ...prev, coverPic: nextCoverPic } : prev))
    } catch (error) {
      console.error('Could not update profile cover:', error.response?.data || error.message)
      setCoverError(error.response?.data?.message || 'Unable to update cover. Please try again.')
    } finally {
      setIsUpdatingCover(false)
    }
  }

  const handleDeleteCover = async () => {
    setIsMenuOpen(false)
    setCoverError('')
    setIsUpdatingCover(true)

    try {
      await axios.delete(
        'http://localhost:3000/api/user/cover-picture',
        { withCredentials: true }
      )
      setCoverPic(null)
      setUser((prev) => (prev ? { ...prev, coverPic: null } : prev))
    } catch (error) {
      console.error('Could not delete profile cover:', error.response?.data || error.message)
      setCoverError(error.response?.data?.message || 'Unable to delete cover. Please try again.')
    } finally {
      setIsUpdatingCover(false)
    }
  }

  return (
    <section className="card profile-overview">
      <div className="profile-cover">
        <img
          src={coverPic || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&h=420&q=85'}
          alt={coverPic ? 'Profile cover' : 'Mountain landscape'}
        />
      </div>
      <div className="profile-identity">
        <button
          type="button"
          className="profile-avatar-button"
          onClick={handleAvatarClick}
          aria-label={profilePic ? 'Change profile picture' : 'Add profile picture'}
          disabled={isUploadingAvatar}
        >
          <Avatar
            className="profile-avatar"
            src={profilePic}
            name={user?.fullName}
            alt={user?.fullName ? `${user.fullName} profile picture` : 'Profile picture'}
          />
          <span className="profile-avatar-edit-badge" aria-hidden="true">
            <Icon name="settings" size={12} />
          </span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarChange}
          hidden
        />
        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          onChange={handleCoverChange}
          hidden
        />
        <div className="profile-name-block">
          <h1>
            {user?.fullName ?? 'Your profile'}{' '}
            <span className="verified-badge" aria-label="Verified account">
              <Icon name="check" size={11} />
            </span>
          </h1>
          {user?.bio && <p>{user.bio}</p>}
          {isUploadingAvatar && <p className="profile-avatar-status">Uploading photo...</p>}
          {avatarError && <p className="profile-avatar-status error" role="alert">{avatarError}</p>}
          {isUpdatingCover && <p className="profile-avatar-status">Updating cover...</p>}
          {coverError && <p className="profile-avatar-status error" role="alert">{coverError}</p>}
        </div>
        <div className="profile-controls">
          <div className="profile-more-wrap" ref={menuRef}>
            <button
              className="profile-more-button"
              type="button"
              aria-label="More profile options"
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((current) => !current)}
            >
              <Icon name="more" size={18} />
            </button>

            {isMenuOpen ? (
              <div className="profile-actions-menu" role="menu">
                <button
                  type="button"
                  className="profile-actions-menu-item"
                  role="menuitem"
                  disabled={isUploadingAvatar}
                  onClick={handleAvatarClick}
                >
                  <Icon name="settings" size={14} />
                  <span>{profilePic ? 'Change Photo' : 'Add Photo'}</span>
                </button>
                <button
                  type="button"
                  className="profile-actions-menu-item"
                  role="menuitem"
                  disabled={isUpdatingCover}
                  onClick={handleCoverClick}
                >
                  <Icon name="photo" size={14} />
                  <span>Upload Cover</span>
                </button>
                <button
                  type="button"
                  className="profile-actions-menu-item danger"
                  role="menuitem"
                  disabled={isUpdatingCover || !coverPic}
                  onClick={handleDeleteCover}
                >
                  <Icon name="trash" size={14} />
                  <span>Delete Cover</span>
                </button>
                <button
                  type="button"
                  className="profile-actions-menu-item danger"
                  role="menuitem"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Icon name="trash" size={14} />
                  <span>Delete Profile</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <div className="profile-statistics" aria-label="Profile statistics">
        <div><strong>{postCount}</strong><span>Posts</span></div>
        <div><strong>{followerCount}</strong><span>Followers</span></div>
        <div><strong>{followingCount}</strong><span>Following</span></div>
      </div>
    </section>
  )
}

export default ProfileHeader

