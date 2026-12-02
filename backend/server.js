// // ==========================================
// // LOAD ENVIRONMENT VARIABLES
// // ==========================================

// require("dotenv").config();


// // ==========================================
// // IMPORT PACKAGES
// // ==========================================

// const express = require("express");
// const cors = require("cors");


// // ==========================================
// // IMPORT CONFIGURATION
// // ==========================================

// const connectDB = require("./config/db");


// // ==========================================
// // IMPORT MIDDLEWARE
// // ==========================================

// const {
//   notFound,
//   errorHandler,
// } = require("./middleware/errorMiddleware");


// // ==========================================
// // IMPORT ROUTES
// // ==========================================

// const authRoutes = require("./routes/authRoutes");

// const xrayRoutes = require("./routes/xrayRoutes");


// const reportRoutes = require("./routes/reportRoutes");

// const symptomRoutes = require("./routes/symptomRoutes");


// const recommendationRoutes = require("./routes/recommendationRoutes");


// const medicineRoutes = require("./routes/medicineRoutes");


// const assistantRoutes = require("./routes/assistantRoutes");

// const prescriptionRoutes = require("./routes/prescriptionRoutes");

// const reminderRoutes = require("./routes/reminderRoutes");

// const mriRoutes = require("./routes/mriRoutes");


// const hospitalRoutes = require("./routes/hospitalRoutes");

// // ==========================================
// // INITIALIZE EXPRESS
// // ==========================================

// const app = express();


// // ==========================================
// // CONNECT DATABASE
// // ==========================================

// connectDB();


// // ==========================================
// // GLOBAL MIDDLEWARE
// // ==========================================

// // Enable CORS
// app.use(
//   cors({
//     origin: process.env.FRONTEND_URL || "http://localhost:5173",
//     credentials: true,
//   })
// );


// // Parse JSON requests
// app.use(express.json());


// // Parse URL-encoded requests
// app.use(
//   express.urlencoded({
//     extended: true,
//   })
// );


// // ==========================================
// // API HEALTH CHECK
// // ==========================================

// app.get("/api/health", (req, res) => {
//   res.status(200).json({
//     success: true,
//     message: "Healthcare AI Backend is running",
//     timestamp: new Date().toISOString(),
//   });
// });


// // ==========================================
// // API ROUTES
// // ==========================================

// // Authentication
// app.use(
//   "/api/auth",
//   authRoutes
// );


// // ==========================================
// // FUTURE ROUTES
// // ==========================================

// // Patient
// // app.use("/api/patients", patientRoutes);

// // X-Ray
// app.use("/api/xray", xrayRoutes);

// // MRI
// // app.use("/api/mri", mriRoutes);

// // Medical Reports
// app.use("/api/reports", reportRoutes);

// // Prescriptions
// // app.use("/api/prescriptions", prescriptionRoutes);

// // Symptoms
// app.use("/api/symptoms", symptomRoutes);

// // Recommendations
// app.use("/api/recommendations", recommendationRoutes);

// // Medicines
// app.use("/api/medicines", medicineRoutes);

// //chartBot
// app.use( "/api/assistant",assistantRoutes);

// //prescription
// app.use("/api/prescriptions",prescriptionRoutes);

// // ==========================================
// // MRI ROUTES
// // ==========================================

// app.use(
//   "/api/mri",
//   mriRoutes
// );

// Reminders
// app.use("/api/reminders", reminderRoutes);

// Hospitals
// app.use("/api/hospitals", hospitalRoutes);


// // ==========================================
// // SERVE UPLOADS
// // ==========================================

// app.use(
//   "/uploads",
//   express.static("uploads")
// );


// // ==========================================
// // 404 HANDLER
// // ==========================================

// app.use(notFound);


// // ==========================================
// // GLOBAL ERROR HANDLER
// // ==========================================

// app.use(errorHandler);


// // ==========================================
// // START SERVER
// // ==========================================

// const PORT = process.env.PORT || 5000;

// app.listen(PORT, () => {
//   console.log("==========================================");
//   console.log(" Healthcare AI Backend");
//   console.log("==========================================");
//   console.log(` Server running on port ${PORT}`);
//   console.log(` URL: http://localhost:${PORT}`);
//   console.log(` Health: http://localhost:${PORT}/api/health`);
//   console.log("==========================================");
// });



// ==========================================
// LOAD ENVIRONMENT VARIABLES
// ==========================================
require("dotenv").config();

// ==========================================
// IMPORT PACKAGES
// ==========================================
const express = require("express");
const cors = require("cors");

// ==========================================
// IMPORT CONFIGURATION
// ==========================================
const connectDB = require("./config/db");

// ==========================================
// IMPORT MIDDLEWARE
// ==========================================
const {
  notFound,
  errorHandler,
} = require("./middleware/errorMiddleware");

// ==========================================
// IMPORT ROUTES
// ==========================================
const authRoutes = require("./routes/authRoutes");
const patientRoutes = require("./routes/patientRoutes");
const patientCaseRoutes = require("./routes/patientCaseRoutes");
const xrayRoutes = require("./routes/xrayRoutes");
const reportRoutes = require("./routes/reportRoutes");
const symptomRoutes = require("./routes/symptomRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const medicineRoutes = require("./routes/medicineRoutes");
const assistantRoutes = require("./routes/assistantRoutes");
const prescriptionRoutes = require("./routes/prescriptionRoutes");
const reminderRoutes = require("./routes/reminderRoutes");
const mriRoutes = require("./routes/mriRoutes");
const hospitalRoutes = require("./routes/hospitalRoutes");
const familyRoutes = require("./routes/familyRoutes");
const recordRoutes = require("./routes/recordRoutes");
const hospitalVisitRoutes = require("./routes/hospitalVisitRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");

// ==========================================
// INITIALIZE EXPRESS
// ==========================================
const app = express();

// ==========================================
// CONNECT DATABASE
// ==========================================
connectDB();

// ==========================================
// GLOBAL MIDDLEWARE
// ==========================================

// CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

// ==========================================
// BODY PARSERS
// ==========================================

// JSON requests
app.use(express.json());

// URL encoded requests
app.use(
  express.urlencoded({
    extended: true,
  })
);

// ==========================================
// API HEALTH CHECK
// ==========================================
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Healthcare AI Backend is running",
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// API ROUTES
// ==========================================

// ==========================================
// AUTHENTICATION
// ==========================================
app.use("/api/auth", authRoutes);


app.use("/api/patient", patientRoutes);


app.use("/api/cases",patientCaseRoutes);

// ==========================================
// X-RAY
// ==========================================
app.use("/api/xray", xrayRoutes);

// ==========================================
// MRI
// ==========================================
app.use("/api/mri", mriRoutes);

// ==========================================
// MEDICAL REPORTS
// ==========================================
app.use("/api/reports", reportRoutes);

// ==========================================
// SYMPTOMS
// ==========================================
app.use("/api/symptoms", symptomRoutes);

// ==========================================
// RECOMMENDATIONS
// ==========================================
app.use("/api/recommendations", recommendationRoutes);

// ==========================================
// MEDICINES
// ==========================================
app.use("/api/medicines", medicineRoutes);

// ==========================================
// AI ASSISTANT / CHATBOT
// ==========================================
app.use("/api/assistant", assistantRoutes);

// ==========================================
// PRESCRIPTIONS
// ==========================================
app.use("/api/prescriptions", prescriptionRoutes);

// ==========================================
// REMINDERS
// ==========================================
app.use("/api/reminders", reminderRoutes);

// ==========================================
// HOSPITALS
// ==========================================
app.use("/api/hospitals", hospitalRoutes);

// ==========================================
// FAMILY & PATIENT MANAGEMENT
// ==========================================
app.use("/api/family", familyRoutes);

// ==========================================
// COMPREHENSIVE MEDICAL RECORDS & TIMELINE
// ==========================================
app.use("/api/records", recordRoutes);

// ==========================================
// HOSPITAL VISITS
// ==========================================
app.use("/api/hospital-visits", hospitalVisitRoutes);

// ==========================================
// APPOINTMENTS
// ==========================================
app.use("/api/appointments", appointmentRoutes);

// ==========================================
// SERVE UPLOADED & ANNOTATED FILES
// ==========================================
const path = require("path");
const fs = require("fs");

app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/uploads/xray", express.static(path.join(__dirname, "uploads/xray")));
app.use("/uploads/mri", express.static(path.join(__dirname, "uploads/mri")));
app.use("/uploads/reports", express.static(path.join(__dirname, "uploads/reports")));
app.use("/uploads/prescriptions", express.static(path.join(__dirname, "uploads/prescriptions")));

// Direct file fallback in case subfolder is omitted
app.get("/uploads/:filename", (req, res, next) => {
  const { filename } = req.params;
  const subdirs = ["xray", "mri", "reports", "prescriptions"];
  for (const sub of subdirs) {
    const fullPath = path.join(__dirname, "uploads", sub, filename);
    if (fs.existsSync(fullPath)) {
      return res.sendFile(fullPath);
    }
  }
  next();
});

app.use(
  "/api_predictions",
  express.static(
    path.join(__dirname, "../medicalModel/xray_all_model/results/api_predictions")
  )
);

// ==========================================
// 404 HANDLER
// ==========================================
app.use(notFound);

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================
app.use(errorHandler);

// ==========================================
// START SERVER
// ==========================================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("==========================================");
  console.log("       Healthcare AI Backend");
  console.log("==========================================");
  console.log(`Server running on port ${PORT}`);
  console.log(`URL: http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
  console.log("==========================================");
});