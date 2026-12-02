// const fs = require("fs");
// const path = require("path");

// // ==========================================
// // EXTRACT TEXT FROM PDF
// // ==========================================

// const extractPdfText = async (filePath) => {
//   try {
//     const pdfParseModule = require("pdf-parse");

//     const dataBuffer =
//       fs.readFileSync(filePath);

//     const pdfData =
//       await pdfParseModule(dataBuffer);

//     return pdfData.text || "";
//   } catch (error) {
//     console.error(
//       "PDF extraction error:",
//       error.message
//     );

//     throw new Error(
//       "Unable to extract text from PDF"
//     );
//   }
// };

// // ==========================================
// // EXTRACT TEXT FROM UPLOADED FILE
// // ==========================================

// const extractPrescriptionText = async (
//   file
// ) => {
//   if (!file) {
//     throw new Error(
//       "Prescription file is required"
//     );
//   }

//   const extension =
//     path.extname(file.originalname)
//       .toLowerCase();

//   if (extension === ".pdf") {
//     return await extractPdfText(
//       file.path
//     );
//   }

//   // ------------------------------------------
//   // Images
//   // ------------------------------------------
//   //
//   // Normal images do not contain directly
//   // extractable text.
//   //
//   // For images, Gemini Vision/OCR will be
//   // added in the next step.
//   //

//   if (
//     [".jpg", ".jpeg", ".png", ".webp"].includes(
//       extension
//     )
//   ) {
//     return "";
//   }

//   throw new Error(
//     "Unsupported prescription file type"
//   );
// };

// module.exports = {
//   extractPrescriptionText,
// };

import api from "./api";

// ==========================================
// ANALYZE PRESCRIPTION
// ==========================================

export const analyzePrescription = async ({
  file,
  doctorName = "",
  hospitalName = "",
}) => {
  try {
    if (!file) {
      throw new Error("Please select a prescription image.");
    }

    console.log("=================================");
    console.log("PRESCRIPTION SERVICE");
    console.log("=================================");
    console.log("File:", file);
    console.log("File name:", file.name);
    console.log("File type:", file.type);
    console.log("File size:", file.size);

    const formData = new FormData();

    // VERY IMPORTANT
    // Backend uses upload.single("prescription")
    formData.append("prescription", file);

    // Optional information
    if (doctorName) {
      formData.append(
        "doctorName",
        doctorName
      );
    }

    if (hospitalName) {
      formData.append(
        "hospitalName",
        hospitalName
      );
    }

    console.log(
      "FormData prescription:",
      formData.get("prescription")
    );

    const token =
      localStorage.getItem("token");

    if (!token) {
      throw new Error(
        "Authentication token not found. Please login again."
      );
    }

    const response = await api.post(
      "/prescriptions/analyze",
      formData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    console.log(
      "PRESCRIPTION ANALYSIS RESPONSE:",
      response.data
    );

    return response.data;

  } catch (error) {
    console.error(
      "Prescription service error:",
      error
    );

    console.error(
      "Server response:",
      error.response?.data
    );

    throw error;
  }
};


// ==========================================
// UPLOAD PRESCRIPTION ONLY
// ==========================================

export const uploadPrescription = async ({
  file,
  doctorName = "",
  hospitalName = "",
}) => {
  try {
    if (!file) {
      throw new Error(
        "Please select a prescription image."
      );
    }

    const formData = new FormData();

    // VERY IMPORTANT
    formData.append(
      "prescription",
      file
    );

    if (doctorName) {
      formData.append(
        "doctorName",
        doctorName
      );
    }

    if (hospitalName) {
      formData.append(
        "hospitalName",
        hospitalName
      );
    }

    const token =
      localStorage.getItem("token");

    const response = await api.post(
      "/prescriptions/upload",
      formData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return response.data;

  } catch (error) {
    console.error(
      "Prescription upload error:",
      error
    );

    console.error(
      "Server response:",
      error.response?.data
    );

    throw error;
  }
};


// ==========================================
// GET ALL PRESCRIPTIONS
// ==========================================

export const getPrescriptions = async () => {
  try {
    const token =
      localStorage.getItem("token");

    const response = await api.get(
      "/prescriptions",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return response.data;

  } catch (error) {
    console.error(
      "Get prescriptions error:",
      error
    );

    throw error;
  }
};


// ==========================================
// GET ONE PRESCRIPTION
// ==========================================

export const getPrescription = async (
  id
) => {
  try {
    const token =
      localStorage.getItem("token");

    const response = await api.get(
      `/prescriptions/${id}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return response.data;

  } catch (error) {
    console.error(
      "Get prescription error:",
      error
    );

    throw error;
  }
};


// ==========================================
// DELETE PRESCRIPTION
// ==========================================

export const deletePrescription = async (
  id
) => {
  try {
    const token =
      localStorage.getItem("token");

    const response = await api.delete(
      `/prescriptions/${id}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return response.data;

  } catch (error) {
    console.error(
      "Delete prescription error:",
      error
    );

    throw error;
  }
};