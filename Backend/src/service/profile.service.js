const ImageKit = require('@imagekit/nodejs')
const { toFile } = require('@imagekit/nodejs')

const imageKit = new ImageKit({
    publicKey: process.env.PUBLIC_KEY,
    privateKey: process.env.PRIVATE_KEY,
    urlEndpoint: process.env.URL_ENDPOINT
})

async function uploadProfilePic(file, fileName, mimeType) {
    let uploadedFile
    try {
        uploadedFile = await imageKit.files.upload({
            file: await toFile(file, fileName, { type: mimeType }),
            fileName
        })

    } catch (error) {
        throw new Error(`Profile picture upload failed: ${error.message}`)
    }

    console.log('Image Kit upload completed')
    return uploadedFile
}

async function deleteProfilePic(fileId) {
    try {
        await imageKit.files.delete(fileId)
        return true
    } catch (error) {
        throw new Error(`Profile picture deletion failed: ${error.message}`)
    }
}

module.exports = {
    uploadProfilePic,
    deleteProfilePic
}