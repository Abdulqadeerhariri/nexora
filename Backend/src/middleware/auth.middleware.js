const jwt = require('jsonwebtoken')
const userModel = require('../models/user.model')
const sessionModel = require('../models/session.model')

const authUserMiddleware = async (req, res, next) => {
    const authHeaderToken = req.headers.authorization?.split(' ')[1]
    const cookieToken = req.cookies?.token
    const token = authHeaderToken || cookieToken

    if (!token) {
        return res.status(401).json({
            message: "Please login first"
        })
    }

    let decoded
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (error) {
        return res.status(401).json({
            message: "Invalid token"
        })
    }

    if (typeof decoded !== 'object' || (!decoded.id && !decoded._id)) {
        return res.status(401).json({
            message: "Invalid token"
        })
    }

    const user = await userModel.findById(decoded._id || decoded.id)

    if (!user) {
        return res.status(401).json({
            message: "Please sign in with a user account"
        })
    }

    if (decoded.sessionId) {
        const session = await sessionModel.findOne({
            _id: decoded.sessionId,
            user: user._id,
            revoked: false
        })

        if (!session) {
            return res.status(401).json({
                message: "Session is no longer active"
            })
        }
    }

    req.user = user
    next()
}

module.exports = {
    authUserMiddleware
}