import api from "./api";

// ==========================================
// UPLOAD MEDICAL REPORT
// ==========================================

export const uploadReport = async (file, patientId = null) => {
  if (!file) {
    throw new Error("Please select a medical report file");
  }

  const formData = new FormData();
  formData.append("report", file);
  if (patientId) {
    formData.append("patientId", patientId);
  }

  const response = await api.post(
    "/reports/upload",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

// ==========================================
// ANALYZE MEDICAL REPORT
// ==========================================

export const analyzeReport = async (reportId, patientId = null) => {
  if (!reportId) {
    throw new Error("Report ID is required");
  }

  const response = await api.post(
    "/reports/analyze",
    {
      reportId,
      ...(patientId ? { patientId } : {}),
    }
  );

  return response.data;
};

// ==========================================
// UPLOAD + ANALYZE (COMBINED PIPELINE)
// ==========================================

export const uploadAndAnalyzeReport = async (file, patientId = null) => {
  if (!file) {
    throw new Error("Please select a medical report file");
  }

  // STEP 1: Upload file
  const uploadResponse = await uploadReport(file, patientId);

  if (!uploadResponse || uploadResponse.success !== true) {
    throw new Error(
      uploadResponse?.message || "Failed to upload medical report"
    );
  }

  const reportId =
    uploadResponse.reportId ||
    uploadResponse.report?._id ||
    uploadResponse.report?.id;

  if (!reportId) {
    throw new Error("Report uploaded but report ID was not returned.");
  }

  // STEP 2: Trigger AI analysis & OCR extraction
  const analysisResponse = await analyzeReport(reportId, patientId);

  if (!analysisResponse || analysisResponse.success !== true) {
    throw new Error(
      analysisResponse?.message || "Failed to analyze report"
    );
  }

  return {
    success: true,
    reportId,
    upload: uploadResponse,
    analysis: analysisResponse,
  };
};

// ==========================================
// GET ALL REPORTS (PATIENT ISOLATED)
// ==========================================

export const getReports = async (patientId = null) => {
  const response = await api.get("/reports", {
    params: patientId ? { patientId } : {},
  });

  return response.data;
};

// ==========================================
// GET SINGLE REPORT + ANALYSIS
// ==========================================

export const getReport = async (id) => {
  if (!id) {
    throw new Error("Report ID is required");
  }

  const response = await api.get(`/reports/${id}`);
  return response.data;
};

// ==========================================
// DELETE REPORT
// ==========================================

export const deleteReport = async (id) => {
  if (!id) {
    throw new Error("Report ID is required");
  }

  const response = await api.delete(`/reports/${id}`);
  return response.data;
};

export default {
  uploadReport,
  analyzeReport,
  uploadAndAnalyzeReport,
  getReports,
  getReport,
  deleteReport,
};
