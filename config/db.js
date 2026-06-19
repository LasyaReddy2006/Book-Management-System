const mongoose = require("mongoose")

const connectDb = async () => {
    try {
        const connUri = process.env.MONGO_URI
        await mongoose.connect(connUri)
        console.log("Database Connected Successfully")
    } catch (err) {
        console.error("Database Connection Error:", err)
        process.exit(1)
    }
}

module.exports = connectDb
