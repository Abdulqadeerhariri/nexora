const saveModel = require('../models/save.model')
const postModel = require('../models/post.model')
const profileModel = require('../models/profile.model')
const mongoose = require('mongoose')


async function savePost(req, res) {
    const { postId } = req.params
    const userId = req.user._id

    if (!mongoose.Types.ObjectId.isValid(postId)) {
        return res.status(404).json({
            message: "a valid post ID is required"
        })
    }

    try {
        const post = await postModel.findById(postId).select('_id savesCount')
        if (!post) {
            return res.status(404).json({
                message: "post not found"
            })
        }

        const existingSaves = await saveModel.find({ user: userId, post: post._id }).select('_id')
        if (existingSaves.length) {
            const deletion = await saveModel.deleteMany({ user: userId, post: post._id })
            const updatedPost = await postModel.findByIdAndUpdate(
                post._id,
                { $inc: { savesCount: -Math.min(deletion.deletedCount, post.savesCount) } },
                { new: true, projection: 'savesCount' }
            )

            return res.status(200).json({
                message: "Post removed from saved posts.",
                isSaved: false,
                savesCount: updatedPost.savesCount
            })
        }

        const save = await saveModel.create({
            user: userId,
            post: post._id
        })

        const updatedPost = await postModel.findByIdAndUpdate(
            post._id,
            { $inc: { savesCount: 1 } },
            { new: true, projection: 'savesCount' }
        )

        return res.status(200).json({
            message: "Post saved successfully",
            save,
            isSaved: true,
            savesCount: updatedPost.savesCount
        })
    } catch (error) {
        console.error('post save error:', error.message)
        return res.status(500).json({
            message: 'Unable to save the post. Please try again.'
        })
    }

}

async function deleteSave(req, res) {
    const { saveId } = req.params
    const userId = req.user._id

    if (!mongoose.Types.ObjectId.isValid(saveId)) {
        return res.status(404).json({
            message: "a valid post ID is required"
        })
    }

    try {
        const save = await saveModel.findById(saveId)
        if (!save) {
            return res.status(400).json({
                message: "post not found"
            })
        }

        if (save.user.toString() !== userId.toString()) {
            return res.status(404).json({
                message: "you are not allowed to delete saved post"
            })
        }

        const deletion = await saveModel.deleteOne({ _id: save._id, user: userId })
        if (!deletion.deletedCount) {
            return res.status(404).json({
                message: 'Save post not found.'
            })
        }

        await postModel.updateOne(
            { _id: save.post, savesCount: { $gt: 0 } },
            { $inc: { savesCount: -1 } }
        )

        return res.status(200).json({
            message: "saved post deleted successfully"
        })
    } catch (error) {
        console.error('save post error:', error.message)
        return res.status(500).json({
            message: 'Unable to delete the save post. Please try again.'
        })
    }
}


async function allSavedPost(req, res) {
    try {
        const savedPosts = await saveModel
            .find({ user: req.user._id })
            .populate({
                path: 'post',
                populate: {
                    path: 'user',
                    select: 'fullName'
                }
            })
            .sort({ createdAt: -1 })

        const filteredSavedPosts = savedPosts.filter((item) => item.post)
        const userIds = [...new Set(
            filteredSavedPosts
                .map(item => item.post?.user?._id || item.post?.user)
                .filter(Boolean)
                .map(id => id.toString())
        )]

        const profiles = userIds.length
            ? await profileModel.find({ user: { $in: userIds } }).select('user profilePic').lean()
            : []
        const profilePicByUserId = new Map(
            profiles.map(profile => [profile.user.toString(), profile.profilePic || null])
        )

        const savedPostsWithProfilePics = filteredSavedPosts.map(item => {
            const savedPost = item.toObject()
            const postUser = savedPost.post?.user
            const userId = (postUser?._id || postUser || '').toString()

            if (postUser && typeof postUser === 'object' && userId) {
                savedPost.post = {
                    ...savedPost.post,
                    user: {
                        ...postUser,
                        profilePic: profilePicByUserId.get(userId) ?? null
                    }
                }
            }

            return savedPost
        })

        return res.status(200).json({
            message: 'All saved posts loaded successfully',
            savedPosts: savedPostsWithProfilePics
        })
    } catch (error) {
        console.error('Failed to load saved posts ', error.message)
        return res.status(500).json({
            message: 'Unable to load saved posts. Please try again.'
        })
    }
}


module.exports = {
    savePost,
    deleteSave,
    allSavedPost
}