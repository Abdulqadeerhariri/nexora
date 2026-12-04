const express = require('express')
const authMiddleware = require('../middleware/auth.middleware')
const userController = require('../controller/user.controller')
const multer = require('multer')

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { files: 1 }
})

const userRouter = express.Router()


userRouter.get(
    '/get-user',
    authMiddleware.authUserMiddleware,
    userController.getUserProfile
)

userRouter.get(
    '/profile',
    authMiddleware.authUserMiddleware,
    userController.getCurrentUserProfile
)

userRouter.patch(
    '/update-user',
    authMiddleware.authUserMiddleware,
    userController.updateUserProfile
)

userRouter.patch(
    '/profile-picture',
    authMiddleware.authUserMiddleware,
    upload.fields([{ name: 'profilePic', maxCount: 1 }]),
    userController.updateProfilePicture
)

userRouter.delete(
    '/profile-picture',
    authMiddleware.authUserMiddleware,
    userController.deleteProfilePicture
)

userRouter.patch(
    '/cover-picture',
    authMiddleware.authUserMiddleware,
    upload.fields([{ name: 'coverPic', maxCount: 1 }]),
    userController.updateProfileCoverPicture
)

userRouter.delete(
    '/cover-picture',
    authMiddleware.authUserMiddleware,
    userController.deleteProfileCoverPicture
)

userRouter.get(
    '/search-users',
    authMiddleware.authUserMiddleware,
    userController.searchUsers
)

userRouter.get(
    '/all-users',
    authMiddleware.authUserMiddleware,
    userController.getAllUsers
)

module.exports = userRouter