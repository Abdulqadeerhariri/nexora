const nodemailer = require('nodemailer')


const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        type: "OAuth2",
        user: process.env.GOOGLE_USER,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        refreshToken: process.env.GOOGLE_REFRESH_TOKEN
    }
})

transporter.verify((error, success) => {
    if(success) {
        console.log("Server Email is ready to send message")
    }else {
        console.log("error to connecting server email ", error)
    }
})

const sendEmail = async ( to, subject, text, html ) => {
    try {
        const info = await transporter.sendMail({
            from: `"NEXORA" <${process.env.GOOGLE_USER}>`,
            to,
            subject,
            text,
            html
        });

        console.log("Message sent : %s ", info.messageId)
        return info
    } catch (error) {
        console.error("Error sending email:", error)
        throw error
    }
}

module.exports = {
    sendEmail
}