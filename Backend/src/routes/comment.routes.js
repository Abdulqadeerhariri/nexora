const express = require('express')
const authMiddleware = require('../middleware/auth.middleware')
const commentController = require('../controller/comment.controller')


const commentRouter = express.Router()

commentRouter.get(
    '/:postId',
    authMiddleware.authUserMiddleware,
    commentController.getComments
)

commentRouter.post(
    '/:postId/create-comment',
    authMiddleware.authUserMiddleware,
    commentController.createComment
)

commentRouter.patch(
    '/:commentId',
    authMiddleware.authUserMiddleware,
    commentController.updateComment
)

commentRouter.delete(
    '/:commentId',
    authMiddleware.authUserMiddleware,
    commentController.deleteComment
)


module.exports = commentRouter