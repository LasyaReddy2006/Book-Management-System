const Book = require("../models/Book")
const { cloudinary } = require("../config/cloudinary")
const mongoose = require("mongoose")

// Helper: Extract Cloudinary Public ID from URL
const getPublicId = (url) => {
    if (!url) return null
    try {
        const parts = url.split('/')
        const folderIndex = parts.indexOf('book_covers')
        if (folderIndex !== -1) {
            const publicIdWithExt = parts.slice(folderIndex).join('/')
            const publicId = publicIdWithExt.substring(0, publicIdWithExt.lastIndexOf('.'))
            return publicId
        }
    } catch (e) {
        console.error("Error parsing public ID:", e)
    }
    return null
}

exports.addBook = async (req, res) => {
    try {
        console.log("BODY :", req.body)
        console.log("FILE :", req.file)

        if (!req.file) {
            return res.status(400).json({ message: "Image is required" })
        }

        const { title, author, genre, price } = req.body

        if (!title || !author) {
            // Cleanup Cloudinary file if upload succeeded but model validation failed
            if (req.file.filename) {
                await cloudinary.uploader.destroy(req.file.filename)
            }
            return res.status(400).json({ message: "Title and Author required" })
        }

        const book = await Book.create({
            title,
            author,
            genre,
            price: price ? parseFloat(price) : 0,
            image: req.file.path // Secure URL from Cloudinary
        })

        return res.status(201).json({
            success: true,
            message: "Book added successfully",
            book
        })

    } catch (err) {
        console.error("FULL ERROR => ", err)
        if (req.file && req.file.filename) {
            try {
                await cloudinary.uploader.destroy(req.file.filename)
            } catch (e) {
                console.error("Failed to destroy file on error:", e)
            }
        }
        return res.status(500).json({ success: false, message: err.message })
    }
}

exports.getAllBooks = async (req, res) => {
    try {
        const books = await Book.find().sort({ createdAt: -1 })
        return res.status(200).json({ message: "All Books", books })
    } catch (err) {
        console.error(err)
        return res.status(500).json({ message: err.message })
    }
}

exports.getBookById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid book ID format" })
        }

        const book = await Book.findById(req.params.id)

        if (!book) {
            return res.status(404).json({ message: "Book Not Found" })
        }

        return res.status(200).json({ message: "Book Details", book })

    } catch (err) {
        console.error(err)
        return res.status(500).json({ message: err.message })
    }
}

exports.updateBook = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            // Cleanup uploaded file if it was uploaded
            if (req.file && req.file.filename) {
                await cloudinary.uploader.destroy(req.file.filename)
            }
            return res.status(400).json({ message: "Invalid book ID format" })
        }

        const existingBook = await Book.findById(req.params.id)
        if (!existingBook) {
            if (req.file && req.file.filename) {
                await cloudinary.uploader.destroy(req.file.filename)
            }
            return res.status(404).json({ message: "Book Not Found" })
        }

        const updateData = { ...req.body }

        // If a new cover image is uploaded
        if (req.file) {
            // Delete the old cover image from Cloudinary
            if (existingBook.image) {
                const oldPublicId = getPublicId(existingBook.image)
                if (oldPublicId) {
                    try {
                        await cloudinary.uploader.destroy(oldPublicId)
                    } catch (e) {
                        console.error("Failed to delete old image:", e)
                    }
                }
            }
            updateData.image = req.file.path
        }

        const book = await Book.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        )

        return res.status(200).json({ message: "Book Updated Successfully", book })

    } catch (err) {
        console.error(err)
        if (req.file && req.file.filename) {
            try {
                await cloudinary.uploader.destroy(req.file.filename)
            } catch (e) {
                console.error("Failed to destroy file on error:", e)
            }
        }
        return res.status(500).json({ message: err.message })
    }
}

exports.deleteBook = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid book ID format" })
        }

        const book = await Book.findById(req.params.id)

        if (!book) {
            return res.status(404).json({ message: "Book Not Found" })
        }

        // Delete image from Cloudinary
        if (book.image) {
            const publicId = getPublicId(book.image)
            if (publicId) {
                try {
                    await cloudinary.uploader.destroy(publicId)
                } catch (e) {
                    console.error("Failed to delete image from Cloudinary:", e)
                }
            }
        }

        await Book.findByIdAndDelete(req.params.id)

        return res.status(200).json({ message: "Book Deleted Successfully" })

    } catch (err) {
        console.error("FULL ERROR:", err)
        return res.status(500).json({ message: err.message })
    }
}
