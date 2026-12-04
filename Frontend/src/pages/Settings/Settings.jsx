import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import Icon from '../../components/home/Icon.jsx'
import Avatar from '../../components/common/Avatar.jsx'
import { useAuth } from '../../context/useAuth.js'
import './Settings.css'
import { useNavigate } from 'react-router-dom'



const settingsSections = [
  { id: 'account', label: 'Account', description: 'Edit your profile information', icon: 'user' },
  { id: 'security', label: 'Security', description: 'Password and security settings', icon: 'shield' },
  { id: 'privacy', label: 'Privacy', description: 'Control your privacy', icon: 'lock' },
  { id: 'notifications', label: 'Notifications', description: 'Manage notifications', icon: 'bell' },
  { id: 'appearance', label: 'Appearance', description: 'Light or dark mode', icon: 'palette' },
  { id: 'help', label: 'Help & Support', description: 'Get help and support', icon: 'help' },
]

function AccountSettings() {
  const { user, setUser } = useAuth()
  const [profilePic, setProfilePic] = useState(user?.profilePic || null)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const fileInputRef = useRef(null)

  const [fullNameInput, setFullNameInput] = useState(user?.fullName || '')
  const [bioInput, setBioInput] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)
  const [userUpdateError, setUserUpdateError] = useState('')

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfilePic(user?.profilePic || null)
  }, [user?.profilePic])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFullNameInput(user?.fullName || '')
  }, [user?.fullName])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBioInput(user?.bio || '')
  }, [user?.bio])

  useEffect(() => {
    let isMounted = true

    const getProfile = async () => {
      try {
        const response = await axios.get(
          'http://localhost:3000/api/user/profile',
          { withCredentials: true }
        )
        const nextProfilePic = response.data?.profile?.profilePic || null
        if (isMounted) {
          setProfilePic(nextProfilePic)
          setUser((prev) => (prev ? {
            ...prev,
            profilePic: nextProfilePic,
            bio: response.data?.profile?.bio || ''
          } : prev))
        }
      } catch (error) {
        console.error('Could not fetch your profile:', error.response?.data || error.message)
      }
    }

    if (user) {
      getProfile()
    }

    return () => {
      isMounted = false
    }
  }, [setUser, user?._id])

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

  const handleDeletePhoto = async () => {
    if (!profilePic || isUploadingAvatar) return

    setAvatarError('')
    setIsUploadingAvatar(true)

    try {
      await axios.delete(
        'http://localhost:3000/api/user/profile-picture',
        { withCredentials: true }
      )
      setProfilePic(null)
      setUser((prev) => (prev ? { ...prev, profilePic: null } : prev))
    } catch (error) {
      console.error('Could not delete profile picture:', error.response?.data || error.message)
      setAvatarError(error.response?.data?.message || 'Unable to delete profile picture. Please try again.')
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const handleUpdateUser = async () => {
    setUserUpdateError('')
    setIsUpdating(true)

    try {
      const response = await axios.patch(
        'http://localhost:3000/api/user/update-user',
        {
          fullName: fullNameInput,
          bio: bioInput
        },
        { withCredentials: true }
      )

      const updatedUser = response.data?.user
      if (updatedUser) {
        setUser((prev) => (prev ? { ...prev, ...updatedUser } : updatedUser))
      }
    } catch (error) {
      console.error('Could not update user profile:', error.response?.data || error.message)
      setUserUpdateError(error.response?.data?.message || 'Unable to update profile. Please try again.')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <section className="settings-panel" aria-labelledby="account-settings-heading">
      <div className="settings-panel-heading">
        <div>
          <h2 id="account-settings-heading">Account Information</h2>
          <p>Update your personal information and profile details.</p>
          <p className='account-note'>You can update your profile name, bio, and image.</p>
        </div>
      </div>
      <div className="settings-avatar-row">
        <Avatar
          src={profilePic}
          name={user?.fullName}
          alt={user?.fullName ? `${user.fullName} profile picture` : 'Profile picture'}
        />
        <div>
          <strong>Profile Photo</strong>
          <span>{profilePic ? 'Change or remove your profile photo.' : 'No profile photo yet. Add one to personalize your account.'}</span>
          {isUploadingAvatar && <span>Updating photo...</span>}
          {avatarError && <span className="settings-avatar-error" role="alert">{avatarError}</span>}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarChange}
          hidden
        />
        <button
          type="button"
          className="change-photo-button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploadingAvatar}
        >
          {profilePic ? 'Change Photo' : 'Add Photo'}
        </button>
        <button
          type="button"
          className="delete-photo-button"
          onClick={handleDeletePhoto}
          disabled={!profilePic || isUploadingAvatar}
        >
          Delete Photo
        </button>
      </div>
      <form
        className="account-form"
        onSubmit={(event) => {
          event.preventDefault()
          handleUpdateUser()
        }}
      >
        <label>
          <span>Full Name</span>
          <input
            type="text"
            placeholder='change your full name...'
            value={fullNameInput}
            onChange={(e) => setFullNameInput(e.target.value)}
            name='userName'
            required
          />
        </label>
        <label>
          <span>Username</span>
          <input type="text" defaultValue={user?.email?.split('@')[0] || ''} key={user?.email || 'username'} />
        </label>
        <label className="account-form-wide">
          <span>Bio</span>
          <textarea
            rows="3"
            maxLength={500}
            value={bioInput}
            onChange={(event) => setBioInput(event.target.value)}
            placeholder="Tell people about yourself"
          />
        </label>
        {userUpdateError && (
          <p className="settings-avatar-error account-form-wide" role="alert">{userUpdateError}</p>
        )}
        <button type="submit" className="save-settings-button" disabled={isUpdating}>
          {isUpdating ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </section>
  )
}

function PreferenceSettings({ section, theme, onThemeChange, onChangePassword }) {
  return (
    <section className="settings-panel" aria-labelledby="settings-section-heading">
      <div className="settings-panel-heading">
        <div>
          <h2 id="settings-section-heading">{section.label}</h2>
          <p>{section.description}.</p>
        </div>
      </div>
      <div className="settings-preference-list">
        {section.id === 'security' && (
          <>
            <div className="settings-preference"><div><strong>Password</strong><span>Keep your account secure with a strong password.</span></div><button type="button" className="settings-secondary-button" onClick={onChangePassword}>Change Password</button></div>
            <div className="settings-preference"><div><strong>Two-factor authentication</strong><span>Add an extra layer of security to your account.</span></div><button type="button" className="settings-toggle" aria-label="Enable two-factor authentication" /></div>
          </>
        )}
        {section.id === 'privacy' && (
          <>
            <div className="settings-preference"><div><strong>Private account</strong><span>Only approved followers can see your posts.</span></div><button type="button" className="settings-toggle" aria-label="Make account private" /></div>
            <div className="settings-preference"><div><strong>Activity status</strong><span>Let people see when you are active.</span></div><button type="button" className="settings-toggle is-on" aria-label="Show activity status" /></div>
          </>
        )}
        {section.id === 'notifications' && (
          <>
            <div className="settings-preference"><div><strong>Likes and comments</strong><span>Get notified about activity on your posts.</span></div><button type="button" className="settings-toggle is-on" aria-label="Enable likes and comments notifications" /></div>
            <div className="settings-preference"><div><strong>New followers</strong><span>Get notified when someone follows you.</span></div><button type="button" className="settings-toggle is-on" aria-label="Enable new follower notifications" /></div>
          </>
        )}
        {section.id === 'appearance' && (
          <div className="settings-preference">
            <div>
              <strong>Color theme</strong>
              <span>Choose the look that works best for you.</span>
            </div>
            <select aria-label="Color theme" value={theme} onChange={(event) => onThemeChange(event.target.value)}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
        )}
        {section.id === 'help' && (
          <>
            <div className="settings-preference"><div><strong>Help Center</strong><span>Find answers to common questions.</span></div><button type="button" className="settings-secondary-button">Visit Help Center</button></div>
            <div className="settings-preference"><div><strong>Contact Support</strong><span>Reach out to our support team.</span></div><button type="button" className="settings-secondary-button">Contact Us</button></div>
          </>
        )}
      </div>
    </section>
  )
}

function Settings() {
  const [activeSection, setActiveSection] = useState('account')
  const section = settingsSections.find((item) => item.id === activeSection)
  const { setUser } = useAuth()
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || localStorage.getItem('nexora-theme') || 'light')

  const navigate = useNavigate()

  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleThemeChange = (nextTheme) => {
    setTheme(nextTheme)
    if (nextTheme === 'dark') {
      document.documentElement.dataset.theme = 'dark'
    } else {
      delete document.documentElement.dataset.theme
    }
    localStorage.setItem('nexora-theme', nextTheme)
  }

  const getLogoutUser = async () => {
    setIsLoading(true)
    setErrorMessage('')

    try {
      await axios.get('http://localhost:3000/api/auth/logout', {
        withCredentials: true,
      })

      setUser(null)
      setErrorMessage('')
      navigate('/login', { replace: true })
    } catch (error) {
      console.error('Could not logout user:', error.response?.data || error.message)
      setErrorMessage(error.response?.data?.message || 'Unable to log out right now. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="settings-page" aria-label="Settings">
      <h1>Settings</h1>
      <div className="settings-layout">
        <nav className="settings-nav card" aria-label="Settings sections">
          {settingsSections.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`settings-nav-item${activeSection === item.id ? ' active' : ''}`}
              onClick={() => setActiveSection(item.id)}
              aria-current={activeSection === item.id ? 'page' : undefined}
            >
              <Icon name={item.icon} size={17} />
              <span>
                <strong>{item.label}</strong>
                <small>{item.description}</small>
              </span>
            </button>
          ))}
          <div className="settings-nav-divider" />
          <button
            type="button"
            className="settings-nav-item settings-logout"
            onClick={getLogoutUser}
            disabled={isLoading}
          >
            <Icon name="logout" size={17} />
            <span>
              <strong>Logout</strong>
              <small>{isLoading ? 'Signing out...' : 'Sign out from your account'}</small>
            </span>
          </button>
          {errorMessage ? (
            <p className="settings-logout-error" role="alert">
              {errorMessage}
            </p>
          ) : null}
        </nav>
        <div className="settings-content">
          {section?.id === 'account' ? (
            <AccountSettings />
          ) : (
            <PreferenceSettings
              section={section}
              theme={theme}
              onThemeChange={handleThemeChange}
              onChangePassword={() => navigate('/forgot-password')}
            />
          )}
        </div>
      </div>
    </section>
  )
}

export default Settings