const express = require('express')
const postController = require('../controller/post.controller')
const authMiddleware = require('../middleware/auth.middleware')
const multer = require('multer')


const upload = multer({
    storage: multer.memoryStorage()
})


const postRouter = express.Router()


// POST API --> http://localhost:3000/api/post/create-post
postRouter.post(
    '/create-post', 
    authMiddleware.authUserMiddleware,
    upload.fields([
        { name: 'photo', maxCount: 1 },
        { name: 'video', maxCount: 1 }
    ]),
    postController.createPost
)

postRouter.get(
    '/all-posts',
    authMiddleware.authUserMiddleware,
    postController.getAllPosts
)

postRouter.get(
    '/my-posts',
    authMiddleware.authUserMiddleware,
    postController.getMyPosts
)

postRouter.patch(
    '/:postId',
    authMiddleware.authUserMiddleware,
    postController.updatePost
)

postRouter.delete(
    '/:postId',
    authMiddleware.authUserMiddleware,
    postController.deletePost
)

module.exports = postRouter