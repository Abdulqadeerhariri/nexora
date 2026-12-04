const storyModel = require('../models/story.model')
const postService = require('../service/post.service')
const mongoose = require('mongoose')
const { randomUUID } = require('crypto')



async function createStory(req, res) {
    const photo = req.files?.photo?.[0]
    const video = req.files?.video?.[0]

    if ((!photo && !video) || (photo && video)) {
        return res.status(400).json({
            message: 'Upload exactly one photo or video.'
        })
    }

    const file = photo || video
    const expectedMimeType = photo ? 'image/' : 'video/'
    if (!file.mimetype?.startsWith(expectedMimeType)) {
        return res.status(400).json({
            message: `The uploaded file must be a ${photo ? 'photo' : 'video'}.`
        })
    }

    let uploadedMedia
    try {
        const extension = file.originalname?.match(/\.[a-z\d]{1,10}$/i)?.[0].toLowerCase() || ''
        uploadedMedia = await postService.uploadMedia(
            file.buffer,
            `story-${randomUUID()}${extension}`,
            file.mimetype
        )

        const story = await storyModel.create({
            user: req.user._id,
            type: photo ? 'photo' : 'video',
            mediaUrl: uploadedMedia.url,
            mediaFileId: uploadedMedia.fileId
        })

        return res.status(201).json({
            message: 'Story created successfully.',
            story
        })
    } catch (error) {
        if (uploadedMedia?.fileId) {
            try {
                await postService.deleteMedia(uploadedMedia.fileId)
            } catch (cleanupError) {
                console.error('Create story cleanup error:', cleanupError.message)
            }
        }

        console.error('Create story error:', error.message)
        return res.status(500).json({
            message: 'Unable to create story. Please try again.'
        })
    }
}

async function deleteStory(req, res) {
    const { storyId } = req.params
    const userId = req.user._id

    if(!mongoose.Types.ObjectId.isValid(storyId)) {
        return res.status(400).json({
            message: "a valid story ID is required"
        })
    }

    try {
        const story = await storyModel.findById(storyId)
        if(!story) {
            return res.status(404).json({
                message: "Story not found"
            })
        }

        if(story.user.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "you are not allowed to delete story"
            })
        }

        await storyModel.deleteOne({ _id: story._id, user: userId })
        return res.status(200).json({
            message: "Story deleted successfully."
        })
    } catch (error) {
        console.error('Delete story error:', error.message)
        return res.status(500).json({
            message: 'Unable to delete the story. Please try again.'
        })
    }

}

async function getAllStory(req, res) {
    try {
        const allStories = await storyModel.find({}).sort({ createdAt: -1})
        return res.status(200).json({
            message: "All stories feteched successfully.",
            allStories
        })
    } catch (error) {
        console.error("Failed to load all stories")
        return res.status(500).json({
            message: "Unable to load all stories. Please try again."
        })
    }
}

async function deleteExpireStories(req, res) {
    try {
        const expiredStories = await storyModel.find({
            user: req.user._id,
            expiresAt: { $lte: new Date() }
        })

        if (expiredStories.length === 0) {
            return res.status(200).json({
                message: 'No expired stories found.',
                deletedCount: 0
            })
        }

        let deletedCount = 0
        let failedCount = 0

        for (const story of expiredStories) {
            try {
                if (story.mediaFileId) {
                    await postService.deleteMedia(story.mediaFileId)
                }

                await storyModel.deleteOne({
                    _id: story._id,
                    user: req.user._id
                })
                deletedCount += 1
            } catch (error) {
                failedCount += 1
                console.error(`Expired story cleanup error (${story._id}):`, error.message)
            }
        }

        if (failedCount > 0) {
            return res.status(500).json({
                message: 'Some expired stories could not be deleted. Please try again.',
                deletedCount,
                failedCount
            })
        }

        return res.status(200).json({
            message: 'Expired stories deleted successfully.',
            deletedCount
        })
    } catch (error) {
        console.error('Delete expired stories error:', error.message)
        return res.status(500).json({
            message: 'Unable to delete expired stories. Please try again.'
        })
    }
}

async function getUserStories(req, res) {
    const { userId } = req.params
    if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({
            message: 'A valid user ID is required.'
        })
    }

    try {
        const stories = await storyModel.find({
            user: userId,
            expiresAt: { $gt: new Date() }
        }).sort({ createdAt: -1 })

        return res.status(200).json({
            message: 'User stories fetched successfully.',
            stories
        })
    } catch (error) {
        console.error('Get user stories error:', error.message)
        return res.status(500).json({
            message: 'Unable to get user stories. Please try again.'
        })
    }

}

async function getSingleStory(req, res) {
    const { storyId } = req.params

    if(!mongoose.Types.ObjectId.isValid(storyId)) {
        return res.status(404).json({
            message: "A valid story ID is required."
        })
    }

    try {
        const story = await storyModel.findById(storyId)
        if(!story) {
            return res.status(400).json({
                message: "Story not found"
            })
        }

        return res.status(200).json({
            message: "Story fetched successfully",
            story
        })
    } catch (error) {
        console.error('Get user stories error:', error.message)
        return res.status(500).json({
            message: 'Unable to get user stories. Please try again.'
        })
    }

}

// async function viewStory(req, res) {
//     const { storyId } = req.params
//     const userId = req.user._id

//     if (!mongoose.Types.ObjectId.isValid(storyId)) {
//         return res.status(400).json({
//             message: 'A valid story ID is required.'
//         })
//     }

//     try {
//         const now = new Date()
//         const result = await storyModel.updateOne(
//             {
//                 _id: storyId,
//                 expiresAt: { $gt: now },
//                 viewers: { $ne: userId }
//             },
//             { $addToSet: { viewers: userId } }
//         )

//         if (result.modifiedCount === 1) {
//             return res.status(200).json({
//                 message: 'Story view recorded.',
//                 viewed: true
//             })
//         }

//         const story = await storyModel.findOne({
//             _id: storyId,
//             expiresAt: { $gt: now }
//         }).select('viewers')

//         if (!story) {
//             return res.status(404).json({
//                 message: 'Story not found or has expired.'
//             })
//         }

//         return res.status(200).json({
//             message: 'You have already viewed this story.',
//             viewed: false
//         })
//     } catch (error) {
//         console.error('Record story view error:', error.message)
//         return res.status(500).json({
//             message: 'Unable to record story view. Please try again.'
//         })
//     }
// }




module.exports = {
    createStory,
    deleteStory,
    getAllStory,
    deleteExpireStories,
    getUserStories,
    getSingleStory
}