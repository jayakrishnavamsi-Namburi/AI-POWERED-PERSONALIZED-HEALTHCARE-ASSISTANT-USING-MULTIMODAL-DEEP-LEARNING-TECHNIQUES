import React, { useEffect, useState } from "react";
import DashboardSidebar from "../components/DashboardSidebar";
import MedicalUploader from "../components/MedicalUploader";
import { usePatient } from "../context/PatientContext";
import {
  getReports,
  uploadAndAnalyzeReport,
  getReport,
  deleteReport,
} from "../services/reportService";

const REPORT_CATEGORIES = [
  { id: "all", label: "All Reports" },
  { id: "general", label: "General" },
  { id: "blood_test", label: "Blood Tests" },
  { id: "radiology", label: "Radiology / Imaging" },
  { id: "pathology", label: "Pathology" },
  { id: "prescription", label: "Prescription Reports" },
];

export default function Reports() {
  const { activePatient, members, selectPatient } = usePatient();

  const [reports, setReports] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [activeReport, setActiveReport] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadPatientReports = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await getReports(activePatient?._id);
      if (res?.success) {
        setReports(res.reports || []);
      } else {
        setReports([]);
      }
    } catch (err) {
      console.error("Failed to load reports:", err);
      setError("Unable to load medical reports. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatientReports();
  }, [activePatient?._id]);

  const handleUploadReport = async (fileToUpload) => {
    const file = fileToUpload || selectedFile;
    if (!file) {
      setError("Please select a medical report file first.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      const res = await uploadAndAnalyzeReport(file, activePatient?._id);
      if (res?.success) {
        setSuccess(`Successfully uploaded and analyzed "${file.name}".`);
        setSelectedFile(null);
        await loadPatientReports();
        if (res.reportId) {
          viewReportDetails(res.reportId);
        }
      }
    } catch (err) {
      console.error("Upload & Analysis error:", err);
      setError(err?.response?.data?.message || err.message || "Failed to analyze report.");
    } finally {
      setUploading(false);
    }
  };

  const viewReportDetails = async (reportId) => {
    try {
      setLoadingDetail(true);
      const res = await getReport(reportId);
      if (res?.success && res.report) {
        setActiveReport(res.report);
      }
    } catch (err) {
      console.error("Failed to fetch report detail:", err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleDeleteReport = async (reportId, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this medical report?")) return;
    try {
      await deleteReport(reportId);
      setReports((prev) => prev.filter((r) => r._id !== reportId));
      if (activeReport?._id === reportId) {
        setActiveReport(null);
      }
      setSuccess("Report deleted successfully.");
    } catch (err) {
      setError("Failed to delete medical report.");
    }
  };

  const filteredReports = reports.filter((r) => {
    if (selectedCategory === "all") return true;
    return r.reportType === selectedCategory;
  });

  return (
    <div style={{ display: "flex", minHeight: "100vh", backgroundColor: "#F8FAFC" }}>
      <DashboardSidebar />

      <main style={{ flex: 1, padding: "2rem", maxWidth: "1280px", margin: "0 auto", width: "100%" }}>
        {/* TOP PATIENT BAR */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            padding: "1.25rem 1.75rem",
            borderRadius: "16px",
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
            marginBottom: "2rem",
          }}
        >
          <div>
            <div style={{ fontSize: "0.85rem", color: "#64748B", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Active Patient Profile
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: "0.25rem" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  backgroundColor: "#EFF6FF",
                  color: "#2563EB",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: "700",
                  fontSize: "1rem",
                }}
              >
                {activePatient?.fullName?.charAt(0) || "P"}
              </div>
              <h2 style={{ fontSize: "1.35rem", fontWeight: "700", color: "#0A2540", margin: 0 }}>
                {activePatient?.fullName || "Active Patient"}
              </h2>
              <span
                style={{
                  padding: "0.2rem 0.65rem",
                  borderRadius: "999px",
                  fontSize: "0.75rem",
                  fontWeight: "600",
                  backgroundColor: "#E0F2FE",
                  color: "#0369A1",
                  textTransform: "capitalize",
                }}
              >
                {activePatient?.relationship || "Self"}
              </span>
            </div>
          </div>

          {members?.length > 1 && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.85rem", color: "#64748B" }}>Switch:</span>
              <select
                value={activePatient?._id || ""}
                onChange={(e) => selectPatient(e.target.value)}
                style={{
                  padding: "0.45rem 0.85rem",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  backgroundColor: "#FFFFFF",
                  fontSize: "0.85rem",
                  color: "#0A2540",
                  fontWeight: "500",
                  cursor: "pointer",
                }}
              >
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.fullName} ({m.relationship})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* PAGE HEADER */}
        <div style={{ marginBottom: "2rem" }}>
          <h1 style={{ fontSize: "1.85rem", fontWeight: "800", color: "#0A2540", margin: "0 0 0.5rem 0" }}>
            Medical Reports & OCR Diagnostics
          </h1>
          <p style={{ fontSize: "0.95rem", color: "#64748B", margin: 0 }}>
            Upload lab tests, blood panels, or pathology documents. HealthAI extracts clinical parameters and generates physician-level insights.
          </p>
        </div>

        {/* FEEDBACK NOTIFICATIONS */}
        {error && (
          <div
            style={{
              padding: "1rem 1.25rem",
              borderRadius: "12px",
              backgroundColor: "#FEF2F2",
              border: "1px solid #FCA5A5",
              color: "#991B1B",
              marginBottom: "1.5rem",
              fontSize: "0.9rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            style={{
              padding: "1rem 1.25rem",
              borderRadius: "12px",
              backgroundColor: "#F0FDF4",
              border: "1px solid #86EFAC",
              color: "#166534",
              marginBottom: "1.5rem",
              fontSize: "0.9rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <span>{success}</span>
          </div>
        )}

        {/* UPLOAD SECTION */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "16px",
            padding: "1.75rem",
            border: "1px solid #E2E8F0",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
            marginBottom: "2.5rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "#EFF6FF",
                color: "#2563EB",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
            <h2 style={{ fontSize: "1.15rem", fontWeight: "700", color: "#0A2540", margin: 0 }}>
              Upload New Medical Document
            </h2>
          </div>

          <MedicalUploader
            selectedFile={selectedFile}
            onFileSelected={(file) => {
              setSelectedFile(file);
              setError("");
              setSuccess("");
            }}
            onClear={() => {
              setSelectedFile(null);
              setError("");
            }}
            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"
            maxSizeMB={15}
            title="Upload New Medical Document"
            subtitle="Drag & drop your lab test PDF or scanned report, or click to browse"
            iconType="report"
            isUploading={uploading}
          />

          {selectedFile && (
            <div
              style={{
                marginTop: "1.25rem",
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "center",
                gap: "0.75rem",
                paddingTop: "1rem",
                borderTop: "1px solid #E2E8F0",
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                disabled={uploading}
                style={{
                  padding: "0.65rem 1.25rem",
                  fontSize: "0.875rem",
                  fontWeight: "600",
                  color: "#64748B",
                  backgroundColor: "#F1F5F9",
                  border: "none",
                  borderRadius: "8px",
                  cursor: uploading ? "not-allowed" : "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleUploadReport(selectedFile)}
                disabled={uploading}
                style={{
                  padding: "0.75rem 1.75rem",
                  fontSize: "0.9rem",
                  fontWeight: "700",
                  color: "#FFFFFF",
                  backgroundColor: uploading ? "#94A3B8" : "#0A2540",
                  border: "none",
                  borderRadius: "8px",
                  cursor: uploading ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  boxShadow: "0 2px 6px rgba(10,37,64,0.15)",
                }}
              >
                {uploading ? (
                  <>
                    <span
                      style={{
                        display: "inline-block",
                        width: "16px",
                        height: "16px",
                        border: "2px solid #FFFFFF",
                        borderTopColor: "transparent",
                        borderRadius: "50%",
                        animation: "spin 1s linear infinite",
                      }}
                    />
                    Extracting & Analyzing with AI...
                  </>
                ) : (
                  <>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    Upload & Run AI Analysis
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* CATEGORY TABS & SUMMARY COUNTERS */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {REPORT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                style={{
                  padding: "0.45rem 1rem",
                  borderRadius: "999px",
                  fontSize: "0.85rem",
                  fontWeight: selectedCategory === cat.id ? "600" : "500",
                  backgroundColor: selectedCategory === cat.id ? "#0A2540" : "#FFFFFF",
                  color: selectedCategory === cat.id ? "#FFFFFF" : "#64748B",
                  border: selectedCategory === cat.id ? "1px solid #0A2540" : "1px solid #E2E8F0",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div style={{ fontSize: "0.85rem", color: "#64748B" }}>
            Showing <strong>{filteredReports.length}</strong> of {reports.length} records
          </div>
        </div>

        {/* REPORT LISTING & DETAIL SPLIT */}
        <div style={{ display: "grid", gridTemplateColumns: activeReport ? "1.1fr 1.4fr" : "1fr", gap: "1.5rem" }}>
          {/* REPORTS LIST */}
          <div>
            {loading ? (
              <div style={{ padding: "3rem", textAlign: "center", color: "#64748B", backgroundColor: "#FFFFFF", borderRadius: "16px", border: "1px solid #E2E8F0" }}>
                Loading patient records...
              </div>
            ) : filteredReports.length === 0 ? (
              <div
                style={{
                  padding: "3.5rem 2rem",
                  textAlign: "center",
                  backgroundColor: "#FFFFFF",
                  borderRadius: "16px",
                  border: "1px dashed #CBD5E1",
                }}
              >
                <div style={{ color: "#94A3B8", marginBottom: "0.75rem" }}>
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                </div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: "700", color: "#0A2540", margin: "0 0 0.25rem 0" }}>
                  No medical reports recorded
                </h3>
                <p style={{ fontSize: "0.875rem", color: "#64748B", margin: 0 }}>
                  Upload a PDF or scan above to initiate automated OCR parameter extraction.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                {filteredReports.map((item) => {
                  const isSelected = activeReport?._id === item._id;
                  const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "Recent";
                  return (
                    <div
                      key={item._id}
                      onClick={() => viewReportDetails(item._id)}
                      style={{
                        padding: "1.15rem 1.35rem",
                        backgroundColor: isSelected ? "#F0F7FF" : "#FFFFFF",
                        border: isSelected ? "2px solid #2563EB" : "1px solid #E2E8F0",
                        borderRadius: "14px",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "1rem",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                        <div
                          style={{
                            width: "42px",
                            height: "42px",
                            borderRadius: "10px",
                            backgroundColor: isSelected ? "#DBEAFE" : "#F1F5F9",
                            color: isSelected ? "#1D4ED8" : "#475569",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                          </svg>
                        </div>
                        <div>
                          <div style={{ fontWeight: "700", color: "#0A2540", fontSize: "0.95rem" }}>
                            {item.fileName || "Medical Document"}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.78rem", color: "#64748B", marginTop: "0.2rem" }}>
                            <span>{dateStr}</span>
                            <span>•</span>
                            <span style={{ textTransform: "capitalize" }}>{item.reportType?.replace("_", " ") || "General"}</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span
                          style={{
                            padding: "0.25rem 0.65rem",
                            borderRadius: "999px",
                            fontSize: "0.75rem",
                            fontWeight: "600",
                            backgroundColor: item.analysis ? "#DCFCE7" : "#FEF3C7",
                            color: item.analysis ? "#15803D" : "#B45309",
                          }}
                        >
                          {item.analysis ? "Analyzed" : "Processing"}
                        </span>
                        <button
                          onClick={(e) => handleDeleteReport(item._id, e)}
                          title="Delete report"
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#94A3B8",
                            cursor: "pointer",
                            padding: "0.35rem",
                            borderRadius: "6px",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = "#DC2626")}
                          onMouseLeave={(e) => (e.currentTarget.style.color = "#94A3B8")}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ACTIVE REPORT DETAIL VIEW */}
          {activeReport && (
            <div
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "16px",
                border: "1px solid #E2E8F0",
                boxShadow: "0 4px 12px rgba(0,0,0,0.04)",
                padding: "1.75rem",
                display: "flex",
                flexDirection: "column",
                gap: "1.25rem",
                maxHeight: "850px",
                overflowY: "auto",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: "0.78rem", fontWeight: "600", color: "#2563EB", textTransform: "uppercase" }}>
                    Clinical Parameter Summary
                  </div>
                  <h3 style={{ fontSize: "1.3rem", fontWeight: "800", color: "#0A2540", margin: "0.2rem 0 0 0" }}>
                    {activeReport.fileName}
                  </h3>
                </div>
                <button
                  onClick={() => setActiveReport(null)}
                  style={{
                    border: "none",
                    background: "#F1F5F9",
                    borderRadius: "50%",
                    width: "28px",
                    height: "28px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    color: "#64748B",
                  }}
                >
                  ✕
                </button>
              </div>

              {loadingDetail ? (
                <div style={{ padding: "2rem", textAlign: "center", color: "#64748B" }}>
                  Refreshing clinical data...
                </div>
              ) : (
                <>
                  {/* SUMMARY SECTION */}
                  {activeReport.analysis?.summary && (
                    <div
                      style={{
                        padding: "1.1rem 1.25rem",
                        backgroundColor: "#F0F7FF",
                        borderRadius: "12px",
                        border: "1px solid #BFDBFE",
                      }}
                    >
                      <div style={{ fontWeight: "700", color: "#1D4ED8", fontSize: "0.875rem", marginBottom: "0.35rem" }}>
                        Clinical AI Summary
                      </div>
                      <p style={{ margin: 0, fontSize: "0.9rem", color: "#1E3A8A", lineHeight: "1.5" }}>
                        {activeReport.analysis.summary}
                      </p>
                    </div>
                  )}

                  {/* KEY FINDINGS */}
                  {activeReport.analysis?.findings?.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: "0.95rem", fontWeight: "700", color: "#0A2540", marginBottom: "0.5rem" }}>
                        Extracted Clinical Findings
                      </h4>
                      <ul style={{ margin: 0, paddingLeft: "1.25rem", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                        {activeReport.analysis.findings.map((f, idx) => (
                          <li key={idx} style={{ fontSize: "0.875rem", color: "#334155", lineHeight: "1.4" }}>
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* RECOMMENDATIONS */}
                  {activeReport.analysis?.recommendations?.length > 0 && (
                    <div
                      style={{
                        padding: "1.1rem 1.25rem",
                        backgroundColor: "#F0FDF4",
                        borderRadius: "12px",
                        border: "1px solid #BBF7D0",
                      }}
                    >
                      <div style={{ fontWeight: "700", color: "#15803D", fontSize: "0.875rem", marginBottom: "0.35rem" }}>
                        Actionable Next Steps & Care Recommendations
                      </div>
                      <ul style={{ margin: 0, paddingLeft: "1.25rem", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                        {activeReport.analysis.recommendations.map((rec, idx) => (
                          <li key={idx} style={{ fontSize: "0.875rem", color: "#166534", lineHeight: "1.4" }}>
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* OCR EXTRACTED TEXT (COLLAPSIBLE / CODE BLOCK) */}
                  {activeReport.extractedText && (
                    <div>
                      <h4 style={{ fontSize: "0.875rem", fontWeight: "700", color: "#64748B", marginBottom: "0.4rem" }}>
                        Raw OCR Document Content
                      </h4>
                      <pre
                        style={{
                          backgroundColor: "#F8FAFC",
                          padding: "0.85rem",
                          borderRadius: "10px",
                          border: "1px solid #E2E8F0",
                          fontSize: "0.8rem",
                          color: "#475569",
                          maxHeight: "180px",
                          overflowY: "auto",
                          whiteSpace: "pre-wrap",
                          fontFamily: "monospace",
                        }}
                      >
                        {activeReport.extractedText}
                      </pre>
                    </div>
                  )}

                  {/* FILE ACTIONS */}
                  <div style={{ display: "flex", gap: "0.75rem", paddingTop: "0.5rem" }}>
                    {activeReport.filePath && (
                      <a
                        href={activeReport.filePath.startsWith("http") ? activeReport.filePath : `http://localhost:5000${activeReport.filePath}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          flex: 1,
                          textAlign: "center",
                          padding: "0.65rem 1rem",
                          borderRadius: "8px",
                          backgroundColor: "#0A2540",
                          color: "#FFFFFF",
                          fontWeight: "600",
                          fontSize: "0.875rem",
                          textDecoration: "none",
                        }}
                      >
                        Open Original Document
                      </a>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
