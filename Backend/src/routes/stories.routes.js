const express = require('express')
const authMiddleware = require('../middleware/auth.middleware')
const storiesController = require('../controller/stories.controller')
const multer = require('multer')

const upload = multer({
    storage: multer.memoryStorage()
})


const storiesRouter = express.Router()



storiesRouter.post(
    '/create-story',
    authMiddleware.authUserMiddleware,
    upload.fields([
        { name: 'photo', maxCount: 1 },
        { name: 'video', maxCount: 1 }
    ]),
    storiesController.createStory
)

storiesRouter.delete(
    '/expired',
    authMiddleware.authUserMiddleware,
    storiesController.deleteExpireStories
)

storiesRouter.delete(
    '/:storyId',
    authMiddleware.authUserMiddleware,
    storiesController.deleteStory
)

storiesRouter.get(
    '/all-story',
    authMiddleware.authUserMiddleware,
    storiesController.getAllStory
)

storiesRouter.get(
    '/:userId/stories',
    authMiddleware.authUserMiddleware,
    storiesController.getUserStories
)

storiesRouter.get(
    '/:storyId',
    authMiddleware.authUserMiddleware,
    storiesController.getSingleStory
)


module.exports = storiesRouter