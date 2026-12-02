const multer = require("multer");
const path = require("path");
const fs = require("fs");

// ==========================================
// UPLOAD DIRECTORIES
// ==========================================

const uploadDirectories = {
  xray: path.join(__dirname, "../uploads/xray"),
  mri: path.join(__dirname, "../uploads/mri"),
  reports: path.join(__dirname, "../uploads/reports"),
  prescriptions: path.join(__dirname, "../uploads/prescriptions"),
};

// ==========================================
// CREATE DIRECTORIES
// ==========================================

Object.values(uploadDirectories).forEach((directory) => {
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, {
      recursive: true,
    });
  }
});

// ==========================================
// STORAGE
// ==========================================

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = "reports";

    // X-ray route
    if (req.baseUrl.includes("xray")) {
      folder = "xray";
    }

    // MRI route
    else if (req.baseUrl.includes("mri")) {
      folder = "mri";
    }

    // Prescription route
    else if (req.baseUrl.includes("prescription")) {
      folder = "prescriptions";
    }

    cb(null, uploadDirectories[folder]);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname);

    const uniqueName =
      `${Date.now()}-${Math.round(Math.random() * 1e9)}` +
      extension;

    cb(null, uniqueName);
  },
});

// ==========================================
// ALLOWED FILE TYPES
// ==========================================

const allowedExtensions = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".pdf",
  ".dicom",
  ".dcm",
];

const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "application/dicom",
  "application/octet-stream",
];

// ==========================================
// FILE FILTER
// ==========================================

const fileFilter = (req, file, cb) => {
  const extension = path
    .extname(file.originalname)
    .toLowerCase();

  const mimeType = file.mimetype;

  if (
    allowedExtensions.includes(extension) ||
    allowedMimeTypes.includes(mimeType)
  ) {
    cb(null, true);
  } else {
    cb(
      new Error(
        "Unsupported file type. Allowed: JPG, JPEG, PNG, WEBP, PDF, DICOM."
      ),
      false
    );
  }
};

// ==========================================
// MULTER CONFIGURATION
// ==========================================

const upload = multer({
  storage: storage,

  limits: {
    fileSize:
      Number(process.env.MAX_FILE_SIZE) ||
      10 * 1024 * 1024,
  },

  fileFilter: fileFilter,
});

// ==========================================
// EXPORT
// ==========================================


module.exports = upload;



