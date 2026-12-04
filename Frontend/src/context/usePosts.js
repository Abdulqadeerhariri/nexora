import { useContext } from 'react'
import { PostsContext } from './posts-context.js'

export const usePosts = () => useContext(PostsContext)
