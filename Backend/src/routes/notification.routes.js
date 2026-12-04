const express = require('express')
const authMiddleware = require('../middleware/auth.middleware')
const notificationController = require('../controller/notification.controller')


const notificationRouter = express.Router()


notificationRouter.get(
    '/all-notification',
    authMiddleware.authUserMiddleware,
    notificationController.getAllNotificatios
)

notificationRouter.get(
    '/like-notifications',
    authMiddleware.authUserMiddleware,
    notificationController.getLikeNotifications
)

notificationRouter.get(
    '/comment-notifications',
    authMiddleware.authUserMiddleware,
    notificationController.getCommentNotifications
)

notificationRouter.get(
    '/follow-notifications',
    authMiddleware.authUserMiddleware,
    notificationController.getFollowNotifications
)

notificationRouter.get(
    '/unread-count',
    authMiddleware.authUserMiddleware,
    notificationController.getUnreadNotificationCount
)

notificationRouter.patch(
    '/:notificationId/read',
    authMiddleware.authUserMiddleware,
    notificationController.markNotificationAsRead
)

notificationRouter.delete(
    '/all',
    authMiddleware.authUserMiddleware,
    notificationController.deleteAllNotification
)

notificationRouter.delete(
    '/:notificationId',
    authMiddleware.authUserMiddleware,
    notificationController.deleteNotification
)


module.exports = notificationRouter