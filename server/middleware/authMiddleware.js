const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    // Get Authorization header
    const authHeader = req.headers.authorization;

    // Check if token exists
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access denied. No token provided.",
      });
    }

    // Extract token
    const token = authHeader.split(" ")[1];

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET,{algorithms:["HS256"]});
    const user = await User.findById(decoded.id).select("role +passwordVersion");
    if (!user || user.role !== decoded.role || user.passwordVersion !== decoded.passwordVersion) {
      return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }

    // Store decoded user info in request
    req.user = decoded;

    // Continue to next middleware/controller
    next();

  } catch (error) {
    if(!(error instanceof jwt.JsonWebTokenError))return next(error);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

module.exports = protect;
