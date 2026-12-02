import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link } from "react-router-dom";
import { usePatient } from "../context/PatientContext";
import MedicalUploader from "../components/MedicalUploader";
import MedicalImageViewer from "../components/MedicalImageViewer";
import { getMRIAnalyses, deleteMRIAnalysis } from "../services/mriService";

const API_BASE_URL = "http://localhost:5000";

export default function MRI() {
  const { activePatient, activePatientId, members, switchActivePatient } = usePatient();
  const [file, setFile] = useState(null);
  const [localPreview, setLocalPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "probabilities" | "clinical"

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const data = await getMRIAnalyses(activePatientId);
      if (Array.isArray(data)) {
        setHistory(data);
      } else if (data?.analyses) {
        setHistory(data.analyses);
      }
    } catch (err) {
      console.warn("Could not load MRI history:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [activePatientId]);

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
      setError("Please select or drop an MRI scan first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const formData = new FormData();
      formData.append("mri", file);
      if (activePatientId) {
        formData.append("patientId", activePatientId);
      }

      const token = localStorage.getItem("token");

      const response = await fetch(`${API_BASE_URL}/api/mri/analyze`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(activePatientId ? { "x-patient-id": activePatientId } : {}),
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "MRI analysis failed.");
      }

      setResult(data);
      setActiveTab("overview");
      fetchHistory();
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong during MRI analysis.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteHistory = async (id) => {
    if (!window.confirm("Delete this MRI analysis record?")) return;
    try {
      await deleteMRIAnalysis(id);
      fetchHistory();
    } catch (err) {
      alert("Failed to delete analysis.");
    }
  };

  const prediction = result?.mlPrediction;
  const probabilities = result?.probabilities;
  const gemini = result?.geminiAnalysis;
  const originalImgUrl = result?.image?.url ? `${API_BASE_URL}${result.image.url}` : localPreview;

  const isTumor = prediction?.class && prediction.class !== "notumor";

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
              backgroundColor: "rgba(217, 119, 6, 0.1)",
              color: "#D97706",
              fontSize: "12px",
              fontWeight: 700,
              marginBottom: "8px",
            }}
          >
            EfficientNet-B0 Deep Learning Model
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
            Brain MRI Deep Learning Classification
          </h1>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "14px", maxWidth: "680px", margin: "8px auto 0" }}>
            Automated multi-class brain tumor classification across Glioma, Meningioma, Pituitary tumor, and Normal
            imaging patterns, coupled with Gemini clinical insights.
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
          {/* PATIENT BANNER */}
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
                TARGET PATIENT PROFILE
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

          {/* MEDICAL UPLOADER */}
          <MedicalUploader
            onFileSelected={handleFileSelected}
            onClear={handleClear}
            selectedFile={file}
            title="Upload Brain MRI Scan"
            subtitle="Drag and drop MRI axial/sagittal study or browse files"
            iconType="mri"
            acceptedTypes={["image/jpeg", "image/png", "image/jpg", "image/webp", ".dcm"]}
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

          {/* ACTIONS */}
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
                  Analyzing MRI Study...
                </>
              ) : (
                "Run MRI Analysis"
              )}
            </button>
          </div>
        </div>

        {/* RESULTS SECTION */}
        {result && (
          <div style={{ display: "flex", flexDirection: "column", gap: "28px", marginBottom: "40px" }}>
            {/* HERO STATS CARD */}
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
                {/* PREDICTED CLASS */}
                <div
                  style={{
                    padding: "16px",
                    borderRadius: "12px",
                    backgroundColor: isTumor ? "var(--color-danger-subtle)" : "var(--color-success-subtle)",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: isTumor ? "var(--color-danger)" : "var(--color-success)",
                      textTransform: "uppercase",
                    }}
                  >
                    Predicted Classification
                  </span>
                  <div
                    style={{
                      fontSize: "22px",
                      fontWeight: 800,
                      color: isTumor ? "var(--color-danger)" : "var(--color-success)",
                      marginTop: "4px",
                      textTransform: "capitalize",
                    }}
                  >
                    {prediction?.class === "notumor" ? "No Tumor Isolated" : prediction?.class || "Unknown"}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "2px" }}>
                    Confidence: <strong>{prediction?.confidencePercent || 0}%</strong>
                  </div>
                </div>

                {/* RESULT CATEGORY */}
                <div style={{ padding: "16px", borderRadius: "12px", backgroundColor: "var(--color-bg-subtle)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase" }}>
                    Category Type
                  </span>
                  <div style={{ fontSize: "20px", fontWeight: 800, color: "var(--color-text)", marginTop: "4px" }}>
                    {prediction?.resultType || "Neuroimaging"}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "2px" }}>
                    Architecture: <strong>EfficientNet-B0 (224x224)</strong>
                  </div>
                </div>

                {/* GEMINI STATUS */}
                <div style={{ padding: "16px", borderRadius: "12px", backgroundColor: "var(--color-bg-subtle)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase" }}>
                    Clinical Synthesis
                  </span>
                  <div style={{ fontSize: "20px", fontWeight: 800, color: "var(--color-primary)", marginTop: "4px" }}>
                    {gemini?.available ? "Gemini Enhanced" : "Standalone ML"}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "2px" }}>
                    Saved to patient portfolio
                  </div>
                </div>
              </div>
            </div>

            {/* RADIOGRAPHIC IMAGE VIEWER */}
            <div>
              <div style={{ marginBottom: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "var(--color-text)" }}>
                  High-Resolution MRI Examination Stage
                </h2>
                <span style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>
                  Use radiographic controls to inspect tissue contrast and zoom into regions of interest.
                </span>
              </div>

              <MedicalImageViewer
                imageUrl={originalImgUrl}
                title={`Brain MRI Scan (${prediction?.class || "Neuro"})`}
                downloadFilename={`mri-${prediction?.class || "scan"}.jpg`}
              />
            </div>

            {/* TABS: PROBABILITIES & CLINICAL EXPLANATION */}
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
              <div
                style={{
                  display: "flex",
                  borderBottom: "1px solid var(--color-border)",
                  backgroundColor: "var(--color-bg-subtle)",
                }}
              >
                <button
                  onClick={() => setActiveTab("overview")}
                  style={{
                    padding: "14px 22px",
                    border: "none",
                    borderBottom: activeTab === "overview" ? "2px solid var(--color-primary)" : "none",
                    backgroundColor: activeTab === "overview" ? "var(--color-bg)" : "transparent",
                    color: activeTab === "overview" ? "var(--color-primary)" : "var(--color-text-secondary)",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Class Probabilities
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
                  Clinical Observations & Recommendations
                </button>
              </div>

              <div style={{ padding: "24px" }}>
                {activeTab === "overview" && probabilities && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: "12px",
                    }}
                  >
                    {Object.entries(probabilities).map(([className, prob]) => {
                      const isSelected = className === prediction?.class;
                      return (
                        <div
                          key={className}
                          style={{
                            padding: "14px 16px",
                            borderRadius: "10px",
                            backgroundColor: isSelected ? "var(--color-primary-subtle)" : "var(--color-bg-subtle)",
                            border: isSelected ? "1.5px solid var(--color-primary)" : "1px solid var(--color-border)",
                          }}
                        >
                          <span
                            style={{
                              fontSize: "13px",
                              fontWeight: isSelected ? 700 : 600,
                              color: isSelected ? "var(--color-primary)" : "var(--color-text)",
                              textTransform: "capitalize",
                              display: "block",
                            }}
                          >
                            {className === "notumor" ? "No Tumor" : className}
                          </span>
                          <strong style={{ fontSize: "18px", color: isSelected ? "var(--color-primary)" : "var(--color-text)" }}>
                            {(prob * 100).toFixed(2)}%
                          </strong>
                          <div className="progress mt-2" style={{ height: "4px" }}>
                            <div
                              className="progress-bar bg-primary"
                              role="progressbar"
                              style={{ width: `${(prob * 100).toFixed(1)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeTab === "clinical" && (
                  <div>
                    {result.explanation ? (
                      <div className="markdown-content" style={{ fontSize: "14px", lineHeight: "1.6" }}>
                        <ReactMarkdown>{result.explanation}</ReactMarkdown>
                      </div>
                    ) : gemini?.assessment ? (
                      <div className="markdown-content" style={{ fontSize: "14px", lineHeight: "1.6" }}>
                        <p>{gemini.assessment}</p>
                      </div>
                    ) : (
                      <p style={{ color: "var(--color-text-secondary)", fontSize: "13px" }}>
                        No Gemini narrative available for this scan.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* MEDICAL DISCLAIMER */}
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
              <strong>Clinical Guardrail:</strong> Brain MRI predictions are generated by an automated neural network
              (EfficientNet-B0) as an educational decision aid. They do not constitute a confirmed medical diagnosis.
              Always consult a board-certified neurologist or radiologist.
            </div>
          </div>
        )}

        {/* SCAN HISTORY TABLE */}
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
          <h2 style={{ fontSize: "18px", fontWeight: 700, margin: "0 0 16px", color: "var(--color-text)" }}>
            Previous MRI Studies for {activePatient?.fullName || "Patient"}
          </h2>

          {historyLoading ? (
            <div style={{ textAlign: "center", padding: "30px 0" }}>
              <span className="spinner-border text-primary" role="status" />
            </div>
          ) : history.length === 0 ? (
            <div style={{ textAlign: "center", padding: "30px 0", color: "var(--color-text-secondary)", fontSize: "13px" }}>
              No previous MRI studies recorded for this patient profile.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {history.map((item) => (
                <div
                  key={item._id}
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
                    <strong style={{ fontSize: "14px", color: "var(--color-text)", textTransform: "capitalize" }}>
                      Finding: {item.prediction === "notumor" ? "No Tumor" : item.prediction}
                    </strong>
                    <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "2px" }}>
                      Confidence: {Math.round(item.confidence * 100)}% •{" "}
                      {new Date(item.createdAt).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteHistory(item._id)}
                    className="btn btn-sm btn-outline-danger"
                    style={{ fontSize: "11px", fontWeight: 600 }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
