const User = require('../models/User')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

exports.register = async (req, res) => {
    try {
        const { name, username, email, password } = req.body

        // Input validation
        if (!email) {
            return res.status(400).json({ message: "Email is required" })
        }
        if (!password) {
            return res.status(400).json({ message: "Password is required" })
        }

        const existingUser = await User.findOne({ email })
        if (existingUser) {
            return res.status(400).json({ message: "User already registered" })
        }

        const hashpswrd = await bcrypt.hash(password, 10)

        const user = await User.create({
            name: name || username || email.split('@')[0],
            email,
            password: hashpswrd
        })

        // Exclude password from response
        const userResponse = {
            _id: user._id,
            name: user.name,
            email: user.email
        }

        return res.status(201).json({
            message: "Registration successful",
            user: userResponse
        })

    } catch (err) {
        console.error(err)
        return res.status(500).json({ message: err.message })
    }
}

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body

        // Input validation
        if (!email) {
            return res.status(400).json({ message: "Email is required" })
        }
        if (!password) {
            return res.status(400).json({ message: "Password is required" })
        }

        const user = await User.findOne({ email })

        if (!user) {
            return res.status(400).json({ message: "User not found" })
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if (!isMatch) {
            return res.status(400).json({ message: "Invalid credentials" })
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET || "lasyasecret12345",
            { expiresIn: "7d" }
        )

        return res.status(200).json({
            message: "Login successful",
            token
        })

    } catch (err) {
        console.error(err)
        return res.status(500).json({ message: err.message })
    }
}
