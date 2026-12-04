const likeModel = require('../models/like.model')
const postModel = require('../models/post.model')
const notificationModel = require('../models/notification.model')
const mongoose = require('mongoose')



async function likePost(req, res) {
    const { postId } = req.params
    const userId = req.user._id

    if (!mongoose.Types.ObjectId.isValid(postId)) {
        return res.status(400).json({
            message: 'A valid post ID is required.'
        })
    }

    try {
        const post = await postModel.findById(postId).select('_id user')
        if (!post) {
            return res.status(404).json({
                message: 'Post not found.'
            })
        }

        const likeFilter = {
            user: userId,
            post: post._id
        }
        const isAlreadyLiked = await likeModel.findOne(likeFilter)

        if (isAlreadyLiked) {
            await likeModel.deleteOne(likeFilter)
            await postModel.updateOne(
                { _id: post._id, likesCount: { $gt: 0 } },
                { $inc: { likesCount: -1 } }
            )
            const updatedPost = await postModel.findById(post._id).select('likesCount')
            let notificationDeleted = true
            try {
                await notificationModel.deleteOne({
                    sender: userId,
                    recipient: post.user,
                    type: 'like',
                    post: post._id
                })
            } catch (error) {
                notificationDeleted = false
                console.error('Delete like notification error:', error.message)
            }

            return res.status(200).json({
                message: 'Post unliked successfully.',
                isLiked: false,
                likesCount: updatedPost.likesCount,
                notificationDeleted,
                ...(!notificationDeleted && {
                    notificationError: 'Unable to remove the like notification.'
                })
            })
        }

        const like = await likeModel.create(likeFilter)
        const updatedPost = await postModel.findByIdAndUpdate(
            post._id,
            { $inc: { likesCount: 1 } },
            { new: true, projection: 'likesCount' }
        )

        let notificationCreated = false
        let notificationError
        if (post.user.toString() !== userId.toString()) {
            try {
                await likeNotification(post, userId)
                notificationCreated = true
            } catch (error) {
                notificationError = 'Unable to create like notification.'
                console.error('Create like notification error:', error.message)
            }
        }

        return res.status(200).json({
            message: 'Post liked successfully.',
            like,
            isLiked: true,
            likesCount: updatedPost.likesCount,
            notificationCreated,
            ...(notificationError && { notificationError })
        })
    } catch (error) {
        console.error('Like post error:', error.message)
        return res.status(500).json({
            message: 'Unable to like or unlike the post. Please try again.'
        })
    }
}

async function likeNotification(post, senderId) {
    return notificationModel.create({
        sender: senderId,
        recipient: post.user,
        type: 'like',
        post: post._id,
        message: 'liked your post.'
    })
}


module.exports = {
    likePost,
    likeNotification
}