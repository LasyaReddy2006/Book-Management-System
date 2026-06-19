const mongoose = require("mongoose")

const BookSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, "Title is required"]
    },
    author: {
        type: String,
        required: [true, "Author is required"]
    },
    genre: {
        type: String
    },
    price: {
        type: Number
    },
    image: {
        type: String
    }
}, { timestamps: true })

module.exports = mongoose.model("Book", BookSchema)
