require('dotenv').config({ path: require('path').resolve(__dirname, '.env') })
const app = require('./src/app')
const connectDB = require('./src/config/db')

connectDB();

app.listen(3000, () => {
    console.log("Server is running on port 3000")
})