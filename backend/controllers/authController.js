const bcrypt = require("bcryptjs");

const User = require("../models/User");

const {
  generateToken,
} = require("../utils/jwt");

const {
  successResponse,
  errorResponse,
} = require("../utils/response");

const {
  validateRegister,
  validateLogin,
} = require("../utils/validators");
const { ensureSelfMember } = require("./familyController");


// ==========================================
// REGISTER USER
// POST /api/auth/register
// ==========================================

const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      role,
    } = req.body;

    // Validate input
    const validation = validateRegister({
      name,
      email,
      password,
    });

    if (!validation.isValid) {
      return errorResponse(
        res,
        "Validation failed",
        400,
        validation.errors
      );
    }

    // Normalize email
    const normalizedEmail =
      email.trim().toLowerCase();

    // Check existing user
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return errorResponse(
        res,
        "User with this email already exists",
        409
      );
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);

    const hashedPassword =
      await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone ? phone.trim() : undefined,

      // Do not allow normal registration
      // to create an admin account.
      role:
        role === "doctor"
          ? "doctor"
          : "patient",
    });

    // Ensure default self family member
    const selfMember = await ensureSelfMember(user._id);

    // Generate JWT
    const token = generateToken(user._id);

    return successResponse(
      res,
      "Registration successful",
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          accountType: user.accountType || "individual",
          activePatientId: selfMember._id,
        },
        token,
      },
      201
    );
  } catch (error) {
    next(error);
  }
};


// ==========================================
// LOGIN USER
// POST /api/auth/login
// ==========================================

const login = async (req, res, next) => {
  try {
    const {
      email,
      password,
    } = req.body;

    // Validate input
    const validation = validateLogin({
      email,
      password,
    });

    if (!validation.isValid) {
      return errorResponse(
        res,
        "Validation failed",
        400,
        validation.errors
      );
    }

    const normalizedEmail =
      email.trim().toLowerCase();

    // Find user
    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return errorResponse(
        res,
        "Invalid email or password",
        401
      );
    }

    // Check active status
    if (!user.isActive) {
      return errorResponse(
        res,
        "Your account is inactive",
        403
      );
    }

    // Compare password
    const passwordMatch =
      await bcrypt.compare(
        password,
        user.password
      );

    if (!passwordMatch) {
      return errorResponse(
        res,
        "Invalid email or password",
        401
      );
    }

    // Ensure default self profile
    const selfMember = await ensureSelfMember(user._id);

    // Generate JWT
    const token = generateToken(user._id);

    return successResponse(
      res,
      "Login successful",
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          accountType: user.accountType || "individual",
          activePatientId: user.activePatientId || selfMember._id,
        },
        token,
      }
    );
  } catch (error) {
    next(error);
  }
};


// ==========================================
// GET CURRENT USER
// GET /api/auth/me
// ==========================================

const getMe = async (req, res, next) => {
  try {
    return successResponse(
      res,
      "User retrieved successfully",
      {
        user: req.user,
      }
    );
  } catch (error) {
    next(error);
  }
};


module.exports = {
  register,
  login,
  getMe,
};