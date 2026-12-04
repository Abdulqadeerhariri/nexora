const ImageKit = require('@imagekit/nodejs')
const { toFile } = require('@imagekit/nodejs')

const imageKit = new ImageKit({
    publicKey: process.env.PUBLIC_KEY,
    privateKey: process.env.PRIVATE_KEY,
    urlEndpoint: process.env.URL_ENDPOINT,
    timeout: 5 * 60 * 1000
})

async function uploadMedia(file, fileName, mimeType) {
    let uploadedFile
    try {
        uploadedFile = await imageKit.files.upload({
            file: await toFile(file, fileName, { type: mimeType }),
            fileName: fileName,
        })

    } catch (error) {
        throw new Error(`Media upload failed: ${error.message}`)
    }

    console.log('Image Kit upload completed')
    console.log("Uploaded URL", uploadedFile.url)

    return uploadedFile
}

async function deleteMedia(fileId) {
    try {
        await imageKit.files.delete(fileId)
        return true
    } catch (error) {
        throw new Error(`Media deletion failed: ${error.message}`)
    }
}

module.exports = {
    uploadMedia,
    deleteMedia
}