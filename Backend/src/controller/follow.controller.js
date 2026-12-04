const followModel = require('../models/follow.model')
const userModel = require('../models/user.model')
const notificationModel = require('../models/notification.model')
const mongoose = require('mongoose')


async function followUser(req, res) {
    const { userId } = req.params
    const followerId = req.user?._id

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({
            message: 'A valid user ID is required.'
        })
    }

    const followingId = new mongoose.Types.ObjectId(userId)
    if (followerId.toString() === followingId.toString()) {
        return res.status(400).json({
            message: 'You cannot follow yourself.'
        })
    }

    try {
        const userToFollow = await userModel.findById(followingId).select('_id')
        if (!userToFollow) {
            return res.status(404).json({
                message: 'User not found.'
            })
        }

        const followResult = await followModel.findOneAndUpdate(
            { follower: followerId, following: userToFollow._id },
            { $setOnInsert: { follower: followerId, following: userToFollow._id } },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true,
                includeResultMetadata: true
            }
        )
        const follow = followResult.value

        let notificationCreated = false
        let notificationError
        try {
            const notificationResult = await followNotification(userToFollow._id, followerId)
            notificationCreated = notificationResult.upsertedCount === 1
        } catch (error) {
            notificationError = 'Unable to create follow notification.'
            console.error('Create follow notification error:', error.message)
        }

        return res.status(200).json({
            message: 'User followed successfully.',
            follow,
            notificationCreated,
            ...(notificationError && { notificationError })
        })
    } catch (error) {
        console.error('Follow user error:', error.message)
        return res.status(500).json({
            message: 'Unable to follow user. Please try again.'
        })
    }

}

async function unfollowUser(req, res) {
    const { userId } = req.params
    const followerId = req.user?._id

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({
            message: 'A valid user ID is required.'
        })
    }

    const followingId = new mongoose.Types.ObjectId(userId)
    if (followerId.toString() === followingId.toString()) {
        return res.status(400).json({
            message: 'You cannot unfollow yourself.'
        })
    }

    try {
        const userToUnfollow = await userModel.findById(followingId).select('_id')
        if (!userToUnfollow) {
            return res.status(404).json({
                message: 'User not found.'
            })
        }

        const deletion = await followModel.deleteOne({
            follower: followerId,
            following: userToUnfollow._id
        })

        let notificationDeleted = deletion.deletedCount === 0
        let notificationError
        if (deletion.deletedCount > 0) {
            try {
                await notificationModel.deleteMany({
                    sender: followerId,
                    recipient: userToUnfollow._id,
                    type: 'follow'
                })
                notificationDeleted = true
            } catch (error) {
                notificationError = 'Unable to delete follow notification.'
                console.error('Delete follow notification error:', error.message)
            }
        }

        return res.status(200).json({
            message: 'User unfollowed successfully.',
            notificationDeleted,
            ...(notificationError && { notificationError })
        })
    } catch (error) {
        console.error('Unfollow user error:', error.message)
        return res.status(500).json({
            message: 'Unable to unfollow user. Please try again.'
        })
    }
}

async function getUserFollowers(req, res) {
    try {
        const userId = req.user._id

        const allFollower = await followModel
            .find({ following: userId })
            .populate('follower', 'fullName')
            .sort({ createdAt: -1, _id: -1 })

        return res.status(200).json({
            message: "All followers fetched successfully",
            allFollower
        })
    } catch (error) {
        console.error('Get user followers error:', error.message)
        return res.status(500).json({
            message: 'Unable to fetch followers. Please try again.'
        })
    }
}

async function getUserFollowing(req, res) {
    try {
        const userId = req.user._id

        const allFollowing = await followModel
            .find({ follower: userId })
            .populate('following', 'fullName')
            .sort({ createdAt: -1, _id: -1 })

        return res.status(200).json({
            message: "All following fetched successfully",
            allFollowing
        })
    } catch (error) {
        console.error('Get user following error:', error.message)
        return res.status(500).json({
            message: 'Unable to fetch following. Please try again.'
        })
    }
}

async function followNotification(recipientId, senderId) {
    return notificationModel.updateOne(
        {
            sender: senderId,
            recipient: recipientId,
            type: 'follow'
        },
        {
            $setOnInsert: {
                sender: senderId,
                recipient: recipientId,
                type: 'follow',
                message: 'started following you.'
            }
        },
        {
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true
        }
    )
}


module.exports = {
    followUser,
    unfollowUser,
    getUserFollowers,
    getUserFollowing,
    followNotification
}