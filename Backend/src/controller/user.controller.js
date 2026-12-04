const userModel = require('../models/user.model')
const profileModel = require('../models/profile.model')
const profileService = require('../service/profile.service')
const { randomUUID } = require('crypto')

async function getUserProfile(req, res) {
    const user = req.user
    const profile = await profileModel.findOne({ user: user._id }).select('profilePic coverPic bio')

    return res.status(200).json({
        message: 'User profile fetched successfully.',
        user: {
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            verify: user.verify,
            profilePic: profile?.profilePic || null,
            coverPic: profile?.coverPic || null,
            bio: profile?.bio || '',
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        }
    })
}

async function getCurrentUserProfile(req, res) {
    try {
        const profile = await profileModel.findOne({ user: req.user._id })

        return res.status(200).json({
            message: 'Profile fetched successfully.',
            profile: profile || null
        })
    } catch (error) {
        console.error('Get profile error:', error.message)
        return res.status(500).json({
            message: 'Unable to fetch your profile. Please try again.'
        })
    }
}

async function updateUserProfile(req, res) {
    const { fullName, bio } = req.body || {}

    if (typeof fullName !== 'string' || !fullName.trim()) {
        return res.status(400).json({
            message: 'A non-empty full name is required.'
        })
    }

    if (bio !== undefined && typeof bio !== 'string') {
        return res.status(400).json({
            message: 'Bio must be a string.'
        })
    }

    if (typeof bio === 'string' && bio.trim().length > 500) {
        return res.status(400).json({
            message: 'Bio cannot be longer than 500 characters.'
        })
    }

    try {
        const user = req.user
        user.fullName = fullName.trim()
        await user.save()

        let profile
        if (typeof bio === 'string') {
            profile = await profileModel.findOneAndUpdate(
                { user: user._id },
                { $set: { bio: bio.trim() } },
                { new: true, upsert: true, setDefaultsOnInsert: true }
            )
        } else {
            profile = await profileModel.findOne({ user: user._id })
        }

        return res.status(200).json({
            message: 'User profile updated successfully.',
            user: {
                _id: user._id,
                fullName: user.fullName,
                email: user.email,
                verify: user.verify,
                bio: profile?.bio || '',
                createdAt: user.createdAt,
                updatedAt: user.updatedAt
            }
        })
    } catch (error) {
        console.error('Update user profile error:', error.message)
        return res.status(500).json({
            message: 'Unable to update your profile. Please try again.'
        })
    }
}

async function updateProfileImage(req, res, { fieldName, urlField, fileIdField, label }) {
    const files = Object.values(req.files || {}).flat()
    const image = req.files?.[fieldName]?.[0]

    if (
        files.length !== 1 ||
        !image?.buffer ||
        !image.mimetype?.startsWith('image/')
    ) {
        return res.status(400).json({
            message: `Upload exactly one valid ${label} image.`
        })
    }

    let uploadedFile
    try {
        const extension = image.originalname?.match(/\.[a-z\d]{1,10}$/i)?.[0].toLowerCase() || ''
        uploadedFile = await profileService.uploadProfilePic(
            image.buffer,
            `${fieldName}-${randomUUID()}${extension}`,
            image.mimetype
        )

        if (!uploadedFile?.url || !uploadedFile?.fileId) {
            throw new Error('Image upload did not return its URL and file ID.')
        }

        const previousProfile = await profileModel.findOne({ user: req.user._id })
        const oldFileId = previousProfile?.[fileIdField]
        const profile = await profileModel.findOneAndUpdate(
            { user: req.user._id },
            { $set: { [urlField]: uploadedFile.url, [fileIdField]: uploadedFile.fileId } },
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        )

        let warning
        if (oldFileId && oldFileId !== uploadedFile.fileId) {
            try {
                await profileService.deleteProfilePic(oldFileId)
            } catch (cleanupError) {
                warning = `The ${label} was updated, but the previous image could not be removed from storage.`
                console.error(`Old ${label} cleanup error:`, cleanupError.message)
            }
        } else if (previousProfile?.[urlField] && !oldFileId) {
            warning = `The ${label} was updated, but the previous image could not be removed because its storage ID is unavailable.`
        }

        const response = {
            message: `${label[0].toUpperCase()}${label.slice(1)} updated successfully.`,
            profile
        }
        if (warning) response.warning = warning
        return res.status(200).json(response)
    } catch (error) {
        if (uploadedFile?.fileId) {
            try {
                await profileService.deleteProfilePic(uploadedFile.fileId)
            } catch (cleanupError) {
                console.error(`New ${label} cleanup error:`, cleanupError.message)
            }
        }

        console.error(`Update ${label} error:`, error.message)
        return res.status(500).json({
            message: `Unable to update your ${label}. Please try again.`
        })
    }
}

async function deleteProfileImage(req, res, { urlField, fileIdField, label }) {
    try {
        const profile = await profileModel.findOne({ user: req.user._id })
        if (!profile?.[urlField]) {
            return res.status(404).json({
                message: `No ${label} image found.`
            })
        }

        const fileId = profile[fileIdField]
        profile[urlField] = undefined
        profile[fileIdField] = undefined
        await profile.save()

        let warning
        if (fileId) {
            try {
                await profileService.deleteProfilePic(fileId)
            } catch (cleanupError) {
                warning = `The ${label} was removed from your profile, but could not be deleted from storage.`
                console.error(`Delete ${label} storage error:`, cleanupError.message)
            }
        } else {
            warning = `The ${label} was removed from your profile, but could not be deleted from storage because its storage ID is unavailable.`
        }

        const response = {
            message: `${label[0].toUpperCase()}${label.slice(1)} deleted successfully.`
        }
        if (warning) response.warning = warning
        return res.status(200).json(response)
    } catch (error) {
        console.error(`Delete ${label} error:`, error.message)
        return res.status(500).json({
            message: `Unable to delete your ${label}. Please try again.`
        })
    }
}

async function updateProfilePicture(req, res) {
    return updateProfileImage(req, res, {
        fieldName: 'profilePic',
        urlField: 'profilePic',
        fileIdField: 'profilePicFileId',
        label: 'profile picture'
    })
}

async function deleteProfilePicture(req, res) {
    return deleteProfileImage(req, res, {
        urlField: 'profilePic',
        fileIdField: 'profilePicFileId',
        label: 'profile picture'
    })
}

async function updateProfileCoverPicture(req, res) {
    return updateProfileImage(req, res, {
        fieldName: 'coverPic',
        urlField: 'coverPic',
        fileIdField: 'coverPicFileId',
        label: 'cover picture'
    })
}

async function deleteProfileCoverPicture(req, res) {
    return deleteProfileImage(req, res, {
        urlField: 'coverPic',
        fileIdField: 'coverPicFileId',
        label: 'cover picture'
    })
}

async function searchUsers(req, res) {
    try {
        const { fullName } = req.body

        const user = await userModel.findOne({ fullName })
        if (!user) {
            return res.status(400).json({
                message: "Please enter a valid user name"
            })
        }
        if (typeof fullName !== 'string') {
            return res.status(400).json({
                message: "Invalid user name"
            })
        }

        return res.status(200).json({
            message: "user found successfully",
            user
        })
    } catch (error) {
        return res.status(500).json({
            message: error.message
        })
    }
}

async function getAllUsers(req, res) {
    try {
        const allUsers = await userModel
            .find({})
            .select('_id fullName email verify createdAt')
            .sort({ createdAt: -1, _id: -1 })
            .lean()

        const profiles = await profileModel
            .find({ user: { $in: allUsers.map((user) => user._id) } })
            .select('user profilePic')
            .lean()

        const profileByUserId = new Map(
            profiles.map((profile) => [String(profile.user), profile.profilePic || ''])
        )

        const users = allUsers.map((user) => ({
            ...user,
            profilePic: profileByUserId.get(String(user._id)) || '',
        }))

        return res.status(200).json({
            message: 'Users fetched successfully.',
            allUsers: users,
        })
    } catch (error) {
        console.error('Get all users error:', error.message)
        return res.status(500).json({
            message: 'Unable to fetch users. Please try again.'
        })
    }
}






module.exports = {
    getUserProfile,
    getCurrentUserProfile,
    updateUserProfile,
    updateProfilePicture,
    deleteProfilePicture,
    updateProfileCoverPicture,
    deleteProfileCoverPicture,
    searchUsers,
    getAllUsers
}