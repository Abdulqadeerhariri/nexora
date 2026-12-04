const express = require('express')
const authMiddleware = require('../middleware/auth.middleware')
const saveController = require('../controller/save.controller')


const saveRouter = express.Router()


saveRouter.post(
    '/:postId',
    authMiddleware.authUserMiddleware,
    saveController.savePost
)

saveRouter.get(
    '/saved-posts',
    authMiddleware.authUserMiddleware,
    saveController.allSavedPost
)

saveRouter.delete(
    '/:saveId',
    authMiddleware.authUserMiddleware,
    saveController.deleteSave
)


module.exports = saveRouter