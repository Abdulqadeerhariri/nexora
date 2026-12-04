const notificationModel = require('../models/notification.model')
const profileModel = require('../models/profile.model')
const mongoose = require('mongoose')

async function attachSenderProfilePics(notifications) {
    const userIds = [...new Set(
        notifications
            .map(notification => notification.sender?._id?.toString() || notification.sender?.toString())
            .filter(Boolean)
    )]

    if (userIds.length === 0) return notifications

    const profiles = await profileModel.find({ user: { $in: userIds } }).select('user profilePic').lean()
    const profilePicByUserId = new Map(
        profiles.map(profile => [profile.user.toString(), profile.profilePic || null])
    )

    return notifications.map(notification => {
        const senderId = notification.sender?._id?.toString() || notification.sender?.toString()
        const profilePic = senderId ? (profilePicByUserId.get(senderId) ?? null) : null

        return {
            ...notification,
            sender: notification.sender ? { ...notification.sender, profilePic } : notification.sender
        }
    })
}


async function getAllNotificatios(req, res) {
    try {
        const notification = await notificationModel.find({
            recipient: req.user._id
        })
            .populate('sender', 'fullName')
            .populate('recipient', 'fullName')
            .populate('post', 'type mediaUrl')
            .populate('comment', 'text')
            .sort({ createdAt: -1 })
            .lean()

        const notificationWithProfilePics = await attachSenderProfilePics(notification)

        return res.status(200).json({
            message: "all notificatios loaded successfully",
            notification: notificationWithProfilePics
        })
    } catch (error) {
        console.error("Failed to load notificatios ", error.message)
        return res.status(500).json({
            message: "error to load notificatios"
        })
    }
}

async function getNotificationsByType(req, res, type) {
    try {
        const notifications = await notificationModel.find({
            recipient: req.user._id,
            type
        })
            .populate('sender', 'fullName')
            .populate('recipient', 'fullName')
            .populate('post', 'type mediaUrl')
            .populate('comment', 'text')
            .sort({ createdAt: -1 })
            .lean()

        const notificationsWithProfilePics = await attachSenderProfilePics(notifications)

        return res.status(200).json({
            message: `${type} notifications loaded successfully.`,
            notifications: notificationsWithProfilePics
        })
    } catch (error) {
        console.error(`Failed to load ${type} notifications:`, error.message)
        return res.status(500).json({
            message: `Unable to load ${type} notifications. Please try again.`
        })
    }
}

async function getLikeNotifications(req, res) {
    return getNotificationsByType(req, res, 'like')
}

async function getCommentNotifications(req, res) {
    return getNotificationsByType(req, res, 'comment')
}

async function getFollowNotifications(req, res) {
    return getNotificationsByType(req, res, 'follow')
}

async function getUnreadNotificationCount(req, res) {
    try {
        const unreadCount = await notificationModel.countDocuments({
            recipient: req.user._id,
            isRead: false
        })

        return res.status(200).json({
            message: 'Unread notification count loaded successfully.',
            unreadCount
        })
    } catch (error) {
        console.error('Failed to load unread notification count:', error.message)
        return res.status(500).json({
            message: 'Unable to load unread notification count. Please try again.'
        })
    }
}

async function markNotificationAsRead(req, res) {
    const { notificationId } = req.params
    const userId = req.user._id

    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
        return res.status(400).json({
            message: 'A valid notification ID is required.'
        })
    }

    try {
        const notification = await notificationModel.findOneAndUpdate(
            { _id: notificationId, recipient: userId },
            { isRead: true },
            { new: true }
        )

        if (!notification) {
            return res.status(404).json({
                message: 'Notification not found.'
            })
        }

        return res.status(200).json({
            message: 'Notification marked as read.',
            notification
        })
    } catch (error) {
        console.error('Failed to mark notification as read:', error.message)
        return res.status(500).json({
            message: 'Unable to mark notification as read. Please try again.'
        })
    }
}

async function deleteNotification(req, res) {
    const { notificationId } = req.params
    const userId = req.user._id

    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
        return res.status(400).json({
            message: 'A valid notification ID is required.'
        })
    }

    try {
        const notification = await notificationModel.findOneAndDelete({
            _id: notificationId,
            recipient: userId
        })

        if (!notification) {
            return res.status(404).json({
                message: 'Notification not found.'
            })
        }

        return res.status(200).json({
            message: 'Notification deleted successfully.'
        })
    } catch (error) {
        console.error('Failed to delete notification:', error.message)
        return res.status(500).json({
            message: 'Unable to delete notification. Please try again.'
        })
    }
}

async function deleteAllNotification(req, res) {
    const userId = req.user._id

    try {
        const result = await notificationModel.deleteMany({ recipient: userId })

        return res.status(200).json({
            message: 'All notifications deleted successfully.',
            deletedCount: result.deletedCount
        })
    } catch (error) {
        console.error('Failed to delete all notifications:', error.message)
        return res.status(500).json({
            message: 'Unable to delete notifications. Please try again.'
        })
    }
}


module.exports = {
    getAllNotificatios,
    getLikeNotifications,
    getCommentNotifications,
    getFollowNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    deleteNotification,
    deleteAllNotification
}