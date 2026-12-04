const express = require('express')
const followController = require('../controller/follow.controller')
const authMiddleware = require('../middleware/auth.middleware')


const followRouter = express.Router()

followRouter.post(
    '/:userId/follow',
    authMiddleware.authUserMiddleware,
    followController.followUser
)

followRouter.delete(
    '/:userId/unfollow',
    authMiddleware.authUserMiddleware,
    followController.unfollowUser
)

followRouter.get(
    '/all-follower',
    authMiddleware.authUserMiddleware,
    followController.getUserFollowers
)

followRouter.get(
    '/all-following',
    authMiddleware.authUserMiddleware,
    followController.getUserFollowing
)


module.exports = followRouter