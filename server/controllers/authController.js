const verification = require("../services/emailCode");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { normalizeEmail, isValidEmail } = require("../utils/email");

function loginResponse(user) {
  return {
    success: true,
    message: "Login Successful",
    token: jwt.sign(
  {
    id: user._id,
    role: user.role,
    passwordVersion: user.passwordVersion,
  },
  process.env.JWT_SECRET,
  {
    algorithm: "HS256",
    expiresIn: "1d",
  },
),
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  };
}

// ======================= SIGNUP =======================

const signup = async (req, res) => {
  try {
    const { name, password, role } = req.body || {};
    const email = normalizeEmail(req.body?.email);

    // Check required fields
    if (typeof name !== "string" || !name.trim() || name.trim().length>100 || typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields",
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: "Enter a valid email address." });
    }

    if (
  !["student", "recruiter"].includes(role) ||
  Array.from(password.trim()).length < 15 ||
  Buffer.byteLength(password, "utf8") > 72
) {
  return res.status(400).json({
    message:
      "Select a valid role and use a password of at least 15 characters and at most 72 bytes.",
  });
}
    if (!await verification.consume(email, "signup", req.body.code)) {
      return res.status(400).json({ message: verification.invalid });
    }
    // Check existing user
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      emailVerifiedAt: new Date(),
      role,
    });

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });

  } catch (error) {
    if(error.code===11000)return res.status(409).json({message:"Account already exists."});
    console.error(error.name);

    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ======================= LOGIN =======================

const login = async (req, res) => {
  try {

    const { password } = req.body || {};
    const email = normalizeEmail(req.body?.email);

    // Check required fields
    if (
  !isValidEmail(email) ||
  typeof password !== "string" ||
  !password ||
  Buffer.byteLength(password, "utf8") > 72
) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address and password.",
      });
    }

    // Find user
    const user = await User.findOne({ email }).select("+passwordVersion +password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid Credentials",
      });
    }

    // Compare password
    const isMatch = user.password && await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid Credentials",
      });
    }

    return res.json(loginResponse(user));

  } catch (error) {
    if(error.code===11000)return res.status(409).json({message:"Account already exists."});
    console.error(error.name);

    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

module.exports = {
  signup,
  login,
  loginResponse,
};
