import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link } from "react-router-dom";
import { usePatient } from "../context/PatientContext";
import MedicalUploader from "../components/MedicalUploader";
import MedicalImageViewer from "../components/MedicalImageViewer";

const API_BASE = "http://localhost:5000";

export default function Xray() {
  const { activePatient, activePatientId, members, switchActivePatient } = usePatient();
  const [file, setFile] = useState(null);
  const [localPreview, setLocalPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("detection"); // "detection" | "probabilities" | "clinical"

  const handleFileSelected = (selected) => {
    setFile(selected);
    setError("");
    setResult(null);
    if (selected) {
      setLocalPreview(URL.createObjectURL(selected));
    } else {
      setLocalPreview("");
    }
  };

  const handleClear = () => {
    setFile(null);
    setLocalPreview("");
    setResult(null);
    setError("");
  };

  const handleAnalyze = async () => {
    if (!file) {
      setError("Please select or drop an X-Ray image first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const formData = new FormData();
      formData.append("xray", file);
      if (activePatientId) {
        formData.append("patientId", activePatientId);
      }

      const token = localStorage.getItem("token");

      const response = await fetch(`${API_BASE}/api/xray/analyze`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(activePatientId ? { "x-patient-id": activePatientId } : {}),
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "X-Ray model inference failed.");
      }

      setResult(data);
      setActiveTab("detection");
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong during X-ray inference.");
    } finally {
      setLoading(false);
    }
  };

  const ml = result?.mlPrediction;
  const bodyPart = ml?.bodyPart;
  const fracture = ml?.fracture;
  const localization = ml?.localization;
  const regions = localization?.regions || [];
  const originalWidth = ml?.image?.width || 640;
  const originalHeight = ml?.image?.height || 640;

  const originalImgUrl = result?.image?.url ? `${API_BASE}${result.image.url}` : localPreview;
  const annotatedImgUrl = result?.image?.annotatedUrl ? `${API_BASE}${result.image.annotatedUrl}` : null;

  return (
    <div className="page-container" style={{ minHeight: "85vh", padding: "36px 0 60px" }}>
      <div className="container" style={{ maxWidth: "1140px" }}>
        {/* HEADER BLOCK */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "4px 14px",
              borderRadius: "20px",
              backgroundColor: "rgba(124, 58, 237, 0.1)",
              color: "#7C3AED",
              fontSize: "12px",
              fontWeight: 700,
              marginBottom: "8px",
            }}
          >
            ResNet-18 + YOLO11n Vision Pipeline
          </div>
          <h1
            style={{
              fontSize: "28px",
              fontWeight: 800,
              color: "var(--color-text)",
              margin: 0,
              letterSpacing: "-0.5px",
            }}
          >
            AI-Powered X-Ray Analysis & Fracture Localization
          </h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "14px", maxWidth: "680px", margin: "8px auto 0" }}>
            Automated anatomical body-part classification, binary fracture confidence scoring, and high-precision
            bounding-box localization powered by trained neural networks.
          </p>
        </div>

        {/* PATIENT SELECTION & UPLOAD WORKSPACE */}
        <div
          className="card"
          style={{
            padding: "28px",
            borderRadius: "16px",
            backgroundColor: "var(--color-bg)",
            border: "1px solid var(--color-border)",
            boxShadow: "0 4px 16px rgba(10, 37, 64, 0.04)",
            marginBottom: "32px",
          }}
        >
          {/* PATIENT PROFILE BANNER */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "14px",
              marginBottom: "24px",
              paddingBottom: "18px",
              borderBottom: "1px solid var(--color-border)",
            }}
          >
            <div>
              <span style={{ fontSize: "12px", color: "var(--color-text-muted)", fontWeight: 600, display: "block" }}>
                TARGET PATIENT
              </span>
              <strong style={{ fontSize: "16px", color: "var(--color-text)" }}>
                {activePatient?.fullName || "Selected Patient"} ({activePatient?.relationship || "Profile"})
              </strong>
            </div>

            {members && members.length > 1 && (
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>Switch Patient:</span>
                <select
                  className="form-select form-select-sm"
                  value={activePatientId || ""}
                  onChange={(e) => switchActivePatient(e.target.value)}
                  style={{ fontWeight: 600, fontSize: "12px", borderRadius: "8px", minWidth: "160px" }}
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

          {/* MEDICAL UPLOADER COMPONENT */}
          <MedicalUploader
            onFileSelected={handleFileSelected}
            onClear={handleClear}
            selectedFile={file}
            title="Upload Radiographic X-Ray Study"
            subtitle="Drag and drop radiographic files or browse from device"
            iconType="xray"
            acceptedTypes={["image/jpeg", "image/png", "image/jpg", ".dcm"]}
          />

          {error && (
            <div
              style={{
                marginTop: "16px",
                padding: "12px 16px",
                borderRadius: "8px",
                backgroundColor: "var(--color-danger-subtle)",
                color: "var(--color-danger)",
                fontSize: "13px",
              }}
            >
              {error}
            </div>
          )}

          {/* RUN INFERENCE BUTTON */}
          <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end", gap: "12px" }}>
            {result && (
              <button
                onClick={handleClear}
                className="btn btn-light"
                style={{ fontSize: "13px", fontWeight: 600, borderRadius: "8px" }}
              >
                Reset
              </button>
            )}
            <button
              onClick={handleAnalyze}
              disabled={loading || !file}
              className="btn btn-primary"
              style={{
                padding: "10px 24px",
                fontSize: "14px",
                fontWeight: 600,
                borderRadius: "8px",
                minWidth: "180px",
                boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)",
              }}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" />
                  Running Neural Models...
                </>
              ) : (
                "Run AI Analysis"
              )}
            </button>
          </div>
        </div>

        {/* RESULTS SECTION */}
        {result && (
          <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
            {/* PRIMARY SUMMARY HERO CARD */}
            <div
              className="card"
              style={{
                padding: "24px",
                borderRadius: "16px",
                backgroundColor: "var(--color-bg)",
                border: "1px solid var(--color-border)",
                boxShadow: "0 4px 16px rgba(10, 37, 64, 0.04)",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "18px",
                }}
              >
                {/* BODY PART CLASSIFIER */}
                <div style={{ padding: "16px", borderRadius: "12px", backgroundColor: "var(--color-bg-subtle)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase" }}>
                    Detected Anatomy
                  </span>
                  <div style={{ fontSize: "22px", fontWeight: 800, color: "var(--color-text)", marginTop: "4px" }}>
                    {bodyPart?.label || "Unknown"}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "2px" }}>
                    ResNet-18 Confidence:{" "}
                    <strong>{bodyPart?.confidence ? `${(bodyPart.confidence * 100).toFixed(1)}%` : "N/A"}</strong>
                  </div>
                </div>

                {/* FRACTURE STATUS */}
                <div
                  style={{
                    padding: "16px",
                    borderRadius: "12px",
                    backgroundColor: fracture?.detected ? "var(--color-danger-subtle)" : "var(--color-success-subtle)",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: fracture?.detected ? "var(--color-danger)" : "var(--color-success)",
                      textTransform: "uppercase",
                    }}
                  >
                    Fracture Screening
                  </span>
                  <div
                    style={{
                      fontSize: "22px",
                      fontWeight: 800,
                      color: fracture?.detected ? "var(--color-danger)" : "var(--color-success)",
                      marginTop: "4px",
                    }}
                  >
                    {fracture?.detected ? "Possible Fracture Detected" : "No Fracture Detected"}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "2px" }}>
                    Model Probability:{" "}
                    <strong>{fracture?.probability ? `${(fracture.probability * 100).toFixed(1)}%` : "0%"}</strong> (threshold: 0.55)
                  </div>
                </div>

                {/* YOLO LOCALIZATION COUNT */}
                <div style={{ padding: "16px", borderRadius: "12px", backgroundColor: "var(--color-bg-subtle)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase" }}>
                    YOLO Localization
                  </span>
                  <div style={{ fontSize: "22px", fontWeight: 800, color: "#7C3AED", marginTop: "4px" }}>
                    {regions.length > 0 ? `${regions.length} Bounding Box${regions.length > 1 ? "es" : ""}` : "No Regions"}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "2px" }}>
                    YOLO11n FracAtlas Model Status: <strong>{localization?.status || "completed"}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* VISUAL IMAGE VIEWER WITH BOUNDING BOXES */}
            <div>
              <div style={{ marginBottom: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "var(--color-text)" }}>
                  Visual Radiographic Examination & Bounding Box Localization
                </h2>
                <span style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>
                  Toggle between interactive bounding boxes, YOLO plotted image, and raw scan.
                </span>
              </div>

              <MedicalImageViewer
                imageUrl={originalImgUrl}
                annotatedImageUrl={annotatedImgUrl}
                regions={regions}
                originalWidth={originalWidth}
                originalHeight={originalHeight}
                title={`${bodyPart?.label || "X-Ray"} Study Viewer`}
                downloadFilename={`${bodyPart?.label || "xray"}-annotated.jpg`}
              />
            </div>

            {/* DETAILED TABS: LOCALIZED REGIONS, PROBABILITIES, CLINICAL EXPLANATION */}
            <div
              className="card"
              style={{
                borderRadius: "16px",
                backgroundColor: "var(--color-bg)",
                border: "1px solid var(--color-border)",
                overflow: "hidden",
                boxShadow: "0 4px 16px rgba(10, 37, 64, 0.04)",
              }}
            >
              {/* TAB HEADERS */}
              <div
                style={{
                  display: "flex",
                  borderBottom: "1px solid var(--color-border)",
                  backgroundColor: "var(--color-bg-subtle)",
                }}
              >
                <button
                  onClick={() => setActiveTab("detection")}
                  style={{
                    padding: "14px 22px",
                    border: "none",
                    borderBottom: activeTab === "detection" ? "2px solid var(--color-primary)" : "none",
                    backgroundColor: activeTab === "detection" ? "var(--color-bg)" : "transparent",
                    color: activeTab === "detection" ? "var(--color-primary)" : "var(--color-text-secondary)",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Fracture Regions ({regions.length})
                </button>

                <button
                  onClick={() => setActiveTab("probabilities")}
                  style={{
                    padding: "14px 22px",
                    border: "none",
                    borderBottom: activeTab === "probabilities" ? "2px solid var(--color-primary)" : "none",
                    backgroundColor: activeTab === "probabilities" ? "var(--color-bg)" : "transparent",
                    color: activeTab === "probabilities" ? "var(--color-primary)" : "var(--color-text-secondary)",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Body Part Class Probabilities
                </button>

                <button
                  onClick={() => setActiveTab("clinical")}
                  style={{
                    padding: "14px 22px",
                    border: "none",
                    borderBottom: activeTab === "clinical" ? "2px solid var(--color-primary)" : "none",
                    backgroundColor: activeTab === "clinical" ? "var(--color-bg)" : "transparent",
                    color: activeTab === "clinical" ? "var(--color-primary)" : "var(--color-text-secondary)",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Gemini Clinical Explanation
                </button>
              </div>

              {/* TAB CONTENT */}
              <div style={{ padding: "24px" }}>
                {activeTab === "detection" && (
                  <div>
                    {regions.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "30px 0", color: "var(--color-text-secondary)", fontSize: "13px" }}>
                        No bounding-box fracture anomalies were isolated by the YOLO model on this image.
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        {regions.map((reg, idx) => (
                          <div
                            key={idx}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              padding: "12px 16px",
                              borderRadius: "8px",
                              backgroundColor: "var(--color-bg-subtle)",
                              border: "1px solid var(--color-border)",
                            }}
                          >
                            <div>
                              <strong style={{ fontSize: "14px", color: "var(--color-danger)" }}>
                                Region #{idx + 1}: {reg.class || "Fracture"}
                              </strong>
                              <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "2px" }}>
                                Pixel Coordinates: X1: {Math.round(reg.x1)}, Y1: {Math.round(reg.y1)} — X2:{" "}
                                {Math.round(reg.x2)}, Y2: {Math.round(reg.y2)}
                              </div>
                            </div>
                            <span
                              style={{
                                fontSize: "12px",
                                fontWeight: 700,
                                padding: "4px 10px",
                                borderRadius: "6px",
                                backgroundColor: "var(--color-danger-subtle)",
                                color: "var(--color-danger)",
                              }}
                            >
                              Confidence: {reg.confidence ? `${(reg.confidence * 100).toFixed(1)}%` : "N/A"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "probabilities" && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                      gap: "10px",
                    }}
                  >
                    {bodyPart?.allProbabilities &&
                      Object.entries(bodyPart.allProbabilities)
                        .sort((a, b) => b[1] - a[1])
                        .map(([part, prob]) => (
                          <div
                            key={part}
                            style={{
                              padding: "10px 14px",
                              borderRadius: "8px",
                              backgroundColor:
                                part === bodyPart.label ? "var(--color-primary-subtle)" : "var(--color-bg-subtle)",
                              border:
                                part === bodyPart.label
                                  ? "1px solid var(--color-primary)"
                                  : "1px solid var(--color-border)",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              fontSize: "13px",
                            }}
                          >
                            <span
                              style={{
                                fontWeight: part === bodyPart.label ? 700 : 500,
                                color: part === bodyPart.label ? "var(--color-primary)" : "var(--color-text)",
                              }}
                            >
                              {part}
                            </span>
                            <span
                              style={{
                                fontWeight: 700,
                                fontSize: "12px",
                                color: part === bodyPart.label ? "var(--color-primary)" : "var(--color-text-muted)",
                              }}
                            >
                              {(prob * 100).toFixed(1)}%
                            </span>
                          </div>
                        ))}
                  </div>
                )}

                {activeTab === "clinical" && (
                  <div>
                    {result.aiExplanation ? (
                      <div className="markdown-content" style={{ fontSize: "14px", lineHeight: "1.6" }}>
                        <ReactMarkdown>{result.aiExplanation}</ReactMarkdown>
                      </div>
                    ) : (
                      <div style={{ color: "var(--color-text-secondary)", fontSize: "13px" }}>
                        No Gemini explanation returned.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* CLINICAL SAFETY DISCLAIMER */}
            <div
              style={{
                padding: "14px 18px",
                borderRadius: "10px",
                backgroundColor: "var(--color-bg-subtle)",
                border: "1px solid var(--color-border)",
                fontSize: "12px",
                color: "var(--color-text-muted)",
                lineHeight: "1.5",
              }}
            >
              <strong>Important Clinical Disclaimer:</strong> This automated X-ray analysis is generated by trained
              computer-vision neural models (ResNet-18 & YOLO11n) for research and decision-support purposes only. It is
              not a certified radiological diagnosis. Always consult a qualified radiologist or physician for clinical decisions.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
