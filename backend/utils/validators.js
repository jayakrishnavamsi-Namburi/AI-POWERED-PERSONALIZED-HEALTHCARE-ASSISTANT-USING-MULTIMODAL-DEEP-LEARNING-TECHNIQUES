const validator = require("validator");


// ==========================================
// EMAIL VALIDATION
// ==========================================

const isValidEmail = (email) => {
  return (
    typeof email === "string" &&
    validator.isEmail(email.trim())
  );
};


// ==========================================
// PASSWORD VALIDATION
// ==========================================

const isValidPassword = (password) => {
  return (
    typeof password === "string" &&
    password.length >= 6
  );
};


// ==========================================
// REQUIRED FIELD VALIDATION
// ==========================================

const isRequired = (value) => {
  return (
    value !== undefined &&
    value !== null &&
    String(value).trim().length > 0
  );
};


// ==========================================
// PHONE VALIDATION
// ==========================================

const isValidPhone = (phone) => {
  if (!phone) return false;

  return validator.isMobilePhone(
    String(phone),
    "any",
    {
      strictMode: false,
    }
  );
};


// ==========================================
// REGISTER VALIDATION
// ==========================================

const validateRegister = ({
  name,
  email,
  password,
}) => {
  const errors = {};

  if (!isRequired(name)) {
    errors.name = "Name is required";
  }

  if (!isValidEmail(email)) {
    errors.email = "Valid email is required";
  }

  if (!isValidPassword(password)) {
    errors.password =
      "Password must contain at least 6 characters";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};


// ==========================================
// LOGIN VALIDATION
// ==========================================

const validateLogin = ({
  email,
  password,
}) => {
  const errors = {};

  if (!isValidEmail(email)) {
    errors.email = "Valid email is required";
  }

  if (!isRequired(password)) {
    errors.password = "Password is required";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};


module.exports = {
  isValidEmail,
  isValidPassword,
  isRequired,
  isValidPhone,
  validateRegister,
  validateLogin,
};