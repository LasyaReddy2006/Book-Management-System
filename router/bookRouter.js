const express = require("express")
const router = express.Router()
const multer = require("multer")
const path = require("path")

const auth = require("../middleware/authMiddleware")
const bookController = require("../controller/bookController")
const { storage } = require("../config/cloudinary")

// Allow only image types
const fileFilter = (req, file, cb) => {
    const allowed = [".jpg", ".jpeg", ".png", ".gif", ".webp"]
    const ext = path.extname(file.originalname).toLowerCase()
    if (allowed.includes(ext)) {
        cb(null, true)
    } else {
        cb(new Error("Only image files (jpg, jpeg, png, gif, webp) are allowed"), false)
    }
}

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 } // 5 MB max
})

router.post(
    "/add/book",
    auth,
    upload.single("image"),
    bookController.addBook
)

router.get(
    "/get/books",
    auth,
    bookController.getAllBooks
)

router.get(
    "/get/books/:id",
    auth,
    bookController.getBookById
)

router.put(
    "/update/book/:id",
    auth,
    upload.single("image"),
    bookController.updateBook
)

router.delete(
    "/delete/book/:id",
    auth,
    bookController.deleteBook
)

module.exports = router
