import { useCallback, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { useAuth } from './useAuth.js'
import { PostsContext } from './posts-context.js'

export function PostsProvider({ children }) {
  const { user } = useAuth()

  const [homePosts, setHomePosts] = useState([])
  const [homeLoaded, setHomeLoaded] = useState(false)
  const [homeLoading, setHomeLoading] = useState(false)
  const [homeError, setHomeError] = useState('')

  const [profilePosts, setProfilePosts] = useState([])
  const [profileLoaded, setProfileLoaded] = useState(false)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')

  const [uploadState, setUploadState] = useState({
    isSubmitting: false,
    progress: null,
    errorMessage: '',
    successMessage: '',
  })

  useEffect(() => {
    if (!user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHomePosts([])
      setHomeLoaded(false)
      setHomeLoading(false)
      setHomeError('')
      setProfilePosts([])
      setProfileLoaded(false)
      setProfileLoading(false)
      setProfileError('')
      setUploadState({
        isSubmitting: false,
        progress: null,
        errorMessage: '',
        successMessage: '',
      })
    }
  }, [user])

  const fetchHomePosts = useCallback(
    async ({ force = false } = {}) => {
      if (!user) return
      if (homeLoaded && !force) return

      setHomeLoading(true)
      setHomeError('')
      try {
        const response = await axios.get('http://localhost:3000/api/post/all-posts', {
          withCredentials: true,
        })
        setHomePosts(Array.isArray(response.data?.allPosts) ? response.data.allPosts : [])
        setHomeLoaded(true)
      } catch (error) {
        console.error('Could not fetch posts:', error.response?.data || error.message)
        setHomeError(error.response?.data?.message || 'Unable to load posts. Please try again.')
      } finally {
        setHomeLoading(false)
      }
    },
    [homeLoaded, user],
  )

  const fetchMyPosts = useCallback(
    async ({ force = false } = {}) => {
      if (!user) return
      if (profileLoaded && !force) return

      setProfileLoading(true)
      setProfileError('')
      try {
        const response = await axios.get('http://localhost:3000/api/post/my-posts', {
          withCredentials: true,
        })
        setProfilePosts(Array.isArray(response.data?.userPosts) ? response.data.userPosts : [])
        setProfileLoaded(true)
      } catch (error) {
        console.error('Could not fetch posts:', error.response?.data || error.message)
        setProfileError(error.response?.data?.message || 'Unable to load posts. Please try again.')
      } finally {
        setProfileLoading(false)
      }
    },
    [profileLoaded, user],
  )

  const addHomePost = useCallback((post) => {
    setHomePosts((prev) => [post, ...prev.filter((item) => item._id !== post._id)])
    setHomeLoaded(true)
  }, [])

  const addProfilePost = useCallback((post) => {
    setProfilePosts((prev) => [post, ...prev.filter((item) => item._id !== post._id)])
    setProfileLoaded(true)
  }, [])

  const removePost = useCallback((postId) => {
    setHomePosts((prev) => prev.filter((item) => item._id !== postId))
    setProfilePosts((prev) => prev.filter((item) => item._id !== postId))
  }, [])

  const updatePost = useCallback((postId, updates) => {
    setHomePosts((prev) => prev.map((item) => (item._id === postId ? { ...item, ...updates } : item)))
    setProfilePosts((prev) => prev.map((item) => (item._id === postId ? { ...item, ...updates } : item)))
  }, [])

  const clearUploadStatus = useCallback(() => {
    setUploadState((prev) => ({ ...prev, errorMessage: '', successMessage: '' }))
  }, [])

  const createPost = useCallback(
    async ({ caption, file }) => {
      if (!file) {
        setUploadState((prev) => ({
          ...prev,
          errorMessage: 'Select a photo or video to post.',
          successMessage: '',
        }))
        return { ok: false }
      }

      setUploadState({
        isSubmitting: true,
        progress: 0,
        errorMessage: '',
        successMessage: '',
      })

      try {
        const formData = new FormData()
        formData.append('caption', (caption || '').trim())
        formData.append(file.type.startsWith('image/') ? 'photo' : 'video', file)

        const response = await axios.post('http://localhost:3000/api/post/create-post', formData, {
          withCredentials: true,
          onUploadProgress: ({ loaded, total }) => {
            if (total) {
              setUploadState((prev) => ({
                ...prev,
                progress: Math.round((loaded / total) * 100),
              }))
            }
          },
        })

        const createdPost = response.data?.post
        if (createdPost) {
          const enrichedUser =
            createdPost.user && typeof createdPost.user === 'object' && createdPost.user.fullName
              ? createdPost.user
              : { _id: user?._id, fullName: user?.fullName }
          const enrichedPost = {
            ...createdPost,
            user: {
              ...enrichedUser,
              profilePic: enrichedUser.profilePic ?? user?.profilePic ?? null,
            },
            likesCount: createdPost.likesCount ?? 0,
            commentsCount: createdPost.commentsCount ?? 0,
            savesCount: createdPost.savesCount ?? 0,
            isLiked: Boolean(createdPost.isLiked),
            isSaved: Boolean(createdPost.isSaved),
          }

          setHomePosts((prev) => [enrichedPost, ...prev.filter((item) => item._id !== enrichedPost._id)])
          setProfilePosts((prev) => [enrichedPost, ...prev.filter((item) => item._id !== enrichedPost._id)])
        }

        setUploadState({
          isSubmitting: false,
          progress: null,
          errorMessage: '',
          successMessage: 'Post created successfully.',
        })
        return { ok: true, post: createdPost }
      } catch (error) {
        console.error('Could not create post:', error.response?.data || error.message)
        setUploadState({
          isSubmitting: false,
          progress: null,
          errorMessage: error.response?.data?.message || 'Could not publish your post. Please try again.',
          successMessage: '',
        })
        return { ok: false, error }
      }
    },
    [user],
  )

  const value = useMemo(
    () => ({
      homePosts,
      homeLoaded,
      homeLoading,
      homeError,
      fetchHomePosts,
      addHomePost,
      removePost,
      updatePost,
      profilePosts,
      profileLoaded,
      profileLoading,
      profileError,
      fetchMyPosts,
      addProfilePost,
      uploadState,
      createPost,
      clearUploadStatus,
    }),
    [
      addHomePost,
      addProfilePost,
      clearUploadStatus,
      createPost,
      fetchHomePosts,
      fetchMyPosts,
      homeError,
      homeLoaded,
      homeLoading,
      homePosts,
      profileError,
      profileLoaded,
      profileLoading,
      profilePosts,
      removePost,
      updatePost,
      uploadState,
    ],
  )

  return <PostsContext.Provider value={value}>{children}</PostsContext.Provider>
}
