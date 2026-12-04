const express = require('express')
const cookieParser = require('cookie-parser')
const authRouter = require('./routes/auth.routes')
const postRouter = require('./routes/post.routes')
const userRouter = require('./routes/user.routes')
const followRouter = require('./routes/follow.routes')
const likeRouter = require('./routes/like.routes')
const commentRouter = require('./routes/comment.routes')
const saveRouter = require('./routes/save.routes')
const notificationRouter = require('./routes/notification.routes')
const storiesRouter = require('./routes/stories.routes')
const passport = require('./config/passport.google')
const cors = require('cors')


const app = express();


app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}))
app.use(express.json())
app.use(cookieParser())
app.use(passport.initialize())

// Authentication API http://localhost:3000/api/auth
app.use('/api/auth', authRouter)

// Post API http://localhost:3000/api/post
app.use('/api/post', postRouter)

// User API http://localhost:3000/api/user
app.use('/api/user', userRouter)

// follow system API http://localhost:3000/api/follow
app.use('/api/follow', followRouter)

// like system API http://localhost:3000/api/like
app.use('/api/like', likeRouter)

// comment system API http://localhost:3000/api/comment
app.use('/api/comment', commentRouter)

// save system API http://localhost:3000/api/save
app.use('/api/save', saveRouter)

// notification system API http://localhost:3000/api/notification
app.use('/api/notification', notificationRouter)

// story system API http://localhost:3000/api/story
app.use('/api/story', storiesRouter)



module.exports = app