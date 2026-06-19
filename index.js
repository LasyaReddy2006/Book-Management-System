require("dotenv").config()
const express = require("express")
const path = require("path")
const cors = require("cors")
const app = express()

const connectDb = require("./config/db")
const bookRouter = require("./router/bookRouter")
const authRouter = require("./router/authRouter")

app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Serve static frontend files from 'public' folder
app.use(express.static(path.join(__dirname, "public")))

// Connect to MongoDB Database
connectDb()

// Routes
app.use("/api/v1", bookRouter)
app.use("/api/v1/auth", authRouter)

// Fallback for API route 404s
app.use("/api/v1/*", (req, res) => {
    res.status(404).json({
        success: false,
        message: "API Route Not Found"
    })
})

// For any other route, serve the frontend SPA
app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"))
})

// Unmatched route handler (General)
app.use((req, res, next) => {
    res.status(404).json({
        success: false,
        message: "Resource Not Found"
    })
})

const errorMiddleware = require("./middleware/errorMiddleware")
app.use(errorMiddleware)

const PORT = process.env.PORT || 3002
const server = app.listen(PORT, () => {
    console.log(`Server Started on port ${PORT}`)
})

module.exports = server
