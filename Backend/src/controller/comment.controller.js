const commentModel = require('../models/comment.model')
const postModel = require('../models/post.model')
const notificationModel = require('../models/notification.model')
const profileModel = require('../models/profile.model')
const mongoose = require('mongoose')

async function getComments(req, res) {
    const { postId } = req.params

    if (!mongoose.Types.ObjectId.isValid(postId)) {
        return res.status(400).json({
            message: 'A valid post ID is required.'
        })
    }

    try {
        const post = await postModel.findById(postId).select('_id')
        if (!post) {
            return res.status(404).json({
                message: 'Post not found.'
            })
        }

        const comments = await commentModel.find({ post: postId })
            .populate('user', 'fullName')
            .sort({ createdAt: -1, _id: -1 })
            .lean()
        const userIds = comments.map(comment => comment.user?._id).filter(Boolean)
        const profiles = await profileModel.find({ user: { $in: userIds } })
            .select('user profilePic')
            .lean()
        const profilePicByUserId = new Map(
            profiles.map(profile => [profile.user.toString(), profile.profilePic || null])
        )

        return res.status(200).json({
            comments: comments.map(comment => ({
                ...comment,
                user: comment.user && {
                    ...comment.user,
                    profilePic: profilePicByUserId.get(comment.user._id.toString()) || null
                }
            }))
        })
    } catch (error) {
        console.error('Get comments error:', error.message)
        return res.status(500).json({
            message: 'Unable to fetch comments. Please try again.'
        })
    }
}

async function createComment(req, res) {
    const { postId } = req.params
    const userId = req.user._id
    const text = req.body?.text

    if (!mongoose.Types.ObjectId.isValid(postId)) {
        return res.status(400).json({
            message: 'A valid post ID is required.'
        })
    }

    if (typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({
            message: 'Comment text is required.'
        })
    }

    if (text.trim().length > 2200) {
        return res.status(400).json({
            message: 'Comment cannot exceed 2200 characters.'
        })
    }

    try {
        const post = await postModel.findById(postId).select('_id user').sort({ createdAt: -1 })
        if (!post) {
            return res.status(404).json({
                message: 'Post not found.'
            })
        }

        const comment = await commentModel.create({
            user: userId,
            post: post._id,
            text: text.trim()
        })

        const updatedPost = await postModel.findByIdAndUpdate(
            post._id,
            { $inc: { commentsCount: 1 } },
            { new: true, projection: 'commentsCount' }
        )

        let notificationCreated = false
        let notificationError
        if (post.user.toString() !== userId.toString()) {
            try {
                await commentNotification(post, userId, comment)
                notificationCreated = true
            } catch (error) {
                notificationError = 'Unable to create comment notification.'
                console.error('Create comment notification error:', error.message)
            }
        }

        return res.status(201).json({
            message: 'Comment created successfully.',
            comment,
            commentsCount: updatedPost?.commentsCount ?? 0,
            notificationCreated,
            ...(notificationError && { notificationError })
        })
    } catch (error) {
        console.error('Comment post error:', error.message)
        return res.status(500).json({
            message: 'Unable to comment the post. Please try again.'
        })
    }
}

async function updateComment(req, res) {
    const { commentId } = req.params
    const userId = req.user._id
    const text = req.body?.text

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
        return res.status(400).json({
            message: 'A valid comment ID is required.'
        })
    }

    if (typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({
            message: 'Comment text is required.'
        })
    }

    if (text.trim().length > 2200) {
        return res.status(400).json({
            message: 'Comment cannot exceed 2200 characters.'
        })
    }

    try {
        const comment = await commentModel.findById(commentId)
        if (!comment) {
            return res.status(404).json({
                message: 'Comment not found.'
            })
        }

        if (comment.user.toString() !== userId.toString()) {
            return res.status(403).json({
                message: 'You are not allowed to update this comment.'
            })
        }

        comment.text = text.trim()
        await comment.save()

        return res.status(200).json({
            message: 'Comment updated successfully.',
            comment
        })
    } catch (error) {
        console.error('Comment update error:', error.message)
        return res.status(500).json({
            message: 'Unable to update the comment. Please try again.'
        })
    }
}

async function deleteComment(req, res) {
    const { commentId } = req.params
    const userId = req.user._id

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
        return res.status(400).json({
            message: 'A valid comment ID is required.'
        })
    }

    try {
        const comment = await commentModel.findById(commentId)
        if (!comment) {
            return res.status(404).json({
                message: 'Comment not found.'
            })
        }

        if (comment.user.toString() !== userId.toString()) {
            return res.status(403).json({
                message: 'You are not allowed to delete this comment.'
            })
        }

        const deletion = await commentModel.deleteOne({ _id: comment._id, user: userId })
        if (!deletion.deletedCount) {
            return res.status(404).json({
                message: 'Comment not found.'
            })
        }

        const updatedPost = await postModel.findOneAndUpdate(
            { _id: comment.post, commentsCount: { $gt: 0 } },
            { $inc: { commentsCount: -1 } },
            { new: true, projection: 'commentsCount' }
        )

        let notificationDeleted = true
        try {
            await notificationModel.deleteOne({
                comment: comment._id,
                type: 'comment'
            })
        } catch (error) {
            notificationDeleted = false
            console.error('Delete comment notification error:', error.message)
        }

        return res.status(200).json({
            message: 'Comment deleted successfully.',
            commentsCount: updatedPost?.commentsCount ?? 0,
            notificationDeleted,
            ...(!notificationDeleted && {
                notificationError: 'Unable to delete the comment notification.'
            })
        })
    } catch (error) {
        console.error('Comment delete error:', error.message)
        return res.status(500).json({
            message: 'Unable to delete the comment. Please try again.'
        })
    }
}

async function commentNotification(post, senderId, comment) {
    return notificationModel.create({
        sender: senderId,
        recipient: post.user,
        type: 'comment',
        post: post._id,
        comment: comment._id,
        message: `commented on your post: ${comment.text}`
    })
}


module.exports = {
    getComments,
    createComment,
    updateComment,
    deleteComment,
    commentNotification
}