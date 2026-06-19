const jwt = require("jsonwebtoken")

const auth = (req, res, next) => {
    try {
        let token = req.header("Authorization")

        if (!token) {
            return res.status(401).json({
                message: "login first"
            })
        }

        if (token.startsWith("Bearer ")) {
            token = token.split(" ")[1]
        }

        try {
            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET || "lasyasecret12345"
            )
            req.user = decoded
            next()
        } catch (verifyError) {
            return res.status(401).json({
                message: "Invalid token"
            })
        }

    } catch (err) {
        return res.status(401).json({
            message: "login first"
        })
    }
}

module.exports = auth
