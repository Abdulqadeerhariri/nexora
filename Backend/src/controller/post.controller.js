const postModel = require('../models/post.model')
const likeModel = require('../models/like.model')
const saveModel = require('../models/save.model')
const profileModel = require('../models/profile.model')
const postService = require('../service/post.service')
const { randomUUID } = require('crypto')

async function attachProfilePics(posts) {
    const userIds = [...new Set(
        posts
            .map(post => post.user?._id || post.user)
            .filter(Boolean)
            .map(id => id.toString())
    )]

    if (userIds.length === 0) {
        return posts
    }

    const profiles = await profileModel.find({ user: { $in: userIds } }).select('user profilePic').lean()
    const profilePicByUserId = new Map(
        profiles.map(profile => [profile.user.toString(), profile.profilePic || null])
    )

    return posts.map(post => {
        const postObject = typeof post.toObject === 'function' ? post.toObject() : { ...post }
        const userId = (postObject.user?._id || postObject.user || '').toString()
        const profilePic = userId ? (profilePicByUserId.get(userId) ?? null) : null

        if (postObject.user && typeof postObject.user === 'object') {
            return {
                ...postObject,
                user: {
                    ...postObject.user,
                    profilePic
                }
            }
        }

        return {
            ...postObject,
            profilePic
        }
    })
}

async function addPostStatuses(posts, userId) {
    const postIds = posts.map(post => post._id)
    const [likedPostIds, savedPostIds] = await Promise.all([
        likeModel.find({
            user: userId,
            post: { $in: postIds }
        }).distinct('post'),
        saveModel.find({
            user: userId,
            post: { $in: postIds }
        }).distinct('post')
    ])
    const likedPostIdSet = new Set(likedPostIds.map(postId => postId.toString()))
    const savedPostIdSet = new Set(savedPostIds.map(postId => postId.toString()))

    const postsWithStatus = posts.map(post => ({
        ...(typeof post.toObject === 'function' ? post.toObject() : post),
        isLiked: likedPostIdSet.has(post._id.toString()),
        isSaved: savedPostIdSet.has(post._id.toString())
    }))

    return attachProfilePics(postsWithStatus)
}


async function createPost(req, res) {
    const photo = req.files?.photo?.[0]
    const video = req.files?.video?.[0]

    if ((!photo && !video) || (photo && video)) {
        return res.status(400).json({
            message: 'Upload exactly one photo or video.'
        })
    }

    const file = photo || video
    const expectedMimeType = photo ? 'image/' : 'video/'
    if (!file.mimetype?.startsWith(expectedMimeType)) {
        return res.status(400).json({
            message: `The uploaded file must be a ${photo ? 'photo' : 'video'}.`
        })
    }

    const caption = req.body?.caption
    if (caption !== undefined && typeof caption !== 'string') {
        return res.status(400).json({
            message: 'Caption must be text.'
        })
    }

    if (caption?.trim().length > 2200) {
        return res.status(400).json({
            message: 'Caption must be 2200 characters or fewer.'
        })
    }

    let uploadedMedia
    try {
        const extension = file.originalname?.match(/\.[a-z\d]{1,10}$/i)?.[0].toLowerCase() || ''
        uploadedMedia = await postService.uploadMedia(
            file.buffer,
            `post-${randomUUID()}${extension}`,
            file.mimetype
        )

        const post = await postModel.create({
            user: req.user._id,
            type: photo ? 'photo' : 'video',
            caption: caption?.trim() || '',
            mediaUrl: uploadedMedia.url,
            mediaFileId: uploadedMedia.fileId
        })

        const authorProfile = await profileModel.findOne({ user: req.user._id }).select('profilePic').lean()
        const postWithAuthor = {
            ...post.toObject(),
            user: {
                _id: req.user._id,
                fullName: req.user.fullName,
                profilePic: authorProfile?.profilePic || null
            },
            isLiked: false,
            isSaved: false
        }

        return res.status(201).json({
            message: 'Post created successfully.',
            post: postWithAuthor
        })
    } catch (error) {
        if (uploadedMedia?.fileId) {
            try {
                await postService.deleteMedia(uploadedMedia.fileId)
            } catch (cleanupError) {
                console.error('Create post media cleanup error:', cleanupError.message)
            }
        }

        console.error('Create post error:', error.message)
        return res.status(500).json({
            message: 'Unable to create post. Please try again.'
        })
    }
}

async function getAllPosts(req, res) {
    try {
        const posts = await postModel.find({})
            .populate('user', 'fullName')
            .sort({ createdAt: -1, _id: -1 })
        const allPosts = await addPostStatuses(posts, req.user._id)

        return res.status(200).json({
            message: "Posts fetched successfully",
            allPosts
        })
    } catch (error) {
        console.error('Get all posts error:', error.message)
        return res.status(500).json({
            message: 'Unable to fetch posts. Please try again.'
        })
    }
}

async function updatePost(req, res) {
    try {
        const { postId } = req.params;
        const { caption } = req.body

        const post = await postModel.findById(postId)

        if (!post) {
            return res.status(401).json({
                message: "post not found"
            })
        }

        if (post.user.toString() !== req.user.id) {
            return res.status(401).json({
                message: "You are not allowed to update this post"
            })
        }

        post.caption = caption
        await post.save()

        return res.status(200).json({
            message: "post updated successfully"
        })


    } catch (error) {
        return res.status(500).json({
            message: error.message
        })
    }
}

async function deletePost(req, res) {
    try {
        const { postId } = req.params

        const post = await postModel.findById(postId)
        if (!post) {
            return res.status(401).json({
                message: "post not found"
            })
        }

        if (post.user.toString() !== req.user.id) {
            return res.status(401).json({
                message: "You are not allowed to delete this post"
            })
        }

        await postModel.findByIdAndDelete(postId)

        return res.status(200).json({
            message: "post deleted successfully"
        })
    } catch (error) {
        return res.status(401).json({
            message: error.message
        })
    }
}

async function getMyPosts(req, res) {
    try {
        const posts = await postModel.find({ user: req.user._id })
            .populate('user', 'fullName')
            .sort({ createdAt: -1, _id: -1 })
        const userPosts = await addPostStatuses(posts, req.user._id)

        return res.status(200).json({
            message: "user posts fetched successfully",
            userPosts
        })
    } catch (error) {
        console.error('Get user posts error:', error.message)
        return res.status(500).json({
            message: 'Unable to fetch your posts. Please try again.'
        })
    }
}



module.exports = {
    createPost,
    getAllPosts,
    updatePost,
    deletePost,
    getMyPosts
}