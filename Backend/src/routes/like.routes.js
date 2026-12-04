const express = require('express')
const authMiddleware = require('../middleware/auth.middleware')
const likeController = require('../controller/like.controller')


const likeRouter = express.Router()


likeRouter.post(
    '/:postId/like',
    authMiddleware.authUserMiddleware,
    likeController.likePost
)

module.exports = likeRouter