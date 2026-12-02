import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useLocation, useNavigate } from "react-router-dom";
import { analyzeSymptoms } from "../services/symptomService";

const COMMON_SYMPTOMS = [
  "Fever",
  "Cough",
  "Sore throat",
  "Headache",
  "Cold",
  "Body pain",
  "Fatigue",
  "Nausea",
  "Vomiting",
  "Stomach pain",
  "Chest pain",
  "Shortness of breath",
  "Dizziness",
  "Back pain",
  "Joint pain",
  "Diarrhea",
  "Loss of appetite",
];

const API_BASE_URL = "http://localhost:5000/api";

function Symptoms() {
  const navigate = useNavigate();
  const routerLocation = useLocation();

  const incomingContext =
    routerLocation?.state?.caseContext ||
    routerLocation?.state?.patientCase ||
    null;

  const incomingSymptoms =
    routerLocation?.state?.symptoms ||
    incomingContext?.symptoms ||
    incomingContext?.currentCase?.symptoms ||
    [];

  const incomingScan =
    routerLocation?.state?.scan ||
    incomingContext?.scan ||
    incomingContext?.mri ||
    incomingContext?.xray ||
    null;

  const [caseContext, setCaseContext] = useState(incomingContext);
  const [caseId, setCaseId] = useState(
    incomingContext?._id ||
      incomingContext?.id ||
      incomingContext?.caseId ||
      null
  );

  const [caseLoading, setCaseLoading] = useState(!incomingContext);

  const [selectedSymptoms, setSelectedSymptoms] = useState(() => {
    if (Array.isArray(incomingSymptoms)) {
      return incomingSymptoms.filter(Boolean);
    }

    if (typeof incomingSymptoms === "string" && incomingSymptoms.trim()) {
      return incomingSymptoms
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }

    return [];
  });

  const [customSymptom, setCustomSymptom] = useState("");
  const [duration, setDuration] = useState(
    incomingContext?.duration || ""
  );
  const [severity, setSeverity] = useState(
    incomingContext?.severity || "Mild"
  );
  const [additionalInfo, setAdditionalInfo] = useState(
    incomingContext?.additionalInfo || ""
  );

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savingCase, setSavingCase] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const patientName =
    caseContext?.name ||
    caseContext?.patientName ||
    caseContext?.patient?.name ||
    caseContext?.profile?.name ||
    "Patient";

  const scanSummary = useMemo(() => {
    if (!incomingScan) return null;

    if (typeof incomingScan === "string") {
      return incomingScan;
    }

    return (
      incomingScan?.diagnosis ||
      incomingScan?.prediction ||
      incomingScan?.result ||
      incomingScan?.finding ||
      incomingScan?.label ||
      null
    );
  }, [incomingScan]);

  const getCaseId = (value) =>
    value?._id ||
    value?.id ||
    value?.caseId ||
    null;

  // =====================================================
  // API HELPER
  // =====================================================

  const apiRequest = async (endpoint, options = {}) => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      throw new Error("Please login to continue.");
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json()
      : {};

    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  };

  // =====================================================
  // LOAD CURRENT PATIENT CASE
  // =====================================================

  useEffect(() => {
    let cancelled = false;

    const loadPatientCase = async () => {
      if (incomingContext) {
        setCaseLoading(false);
        return;
      }

      try {
        setCaseLoading(true);

        const data = await apiRequest("/patient/context");

        if (cancelled) return;

        const activeCase =
          data?.activeCase ||
          data?.context?.activeCase ||
          data?.patientCase ||
          data?.case ||
          null;

        if (activeCase) {
          setCaseContext(activeCase);
          setCaseId(getCaseId(activeCase));

          if (Array.isArray(activeCase.symptoms)) {
            setSelectedSymptoms(activeCase.symptoms);
          }

          if (activeCase.duration) {
            setDuration(activeCase.duration);
          }

          if (activeCase.severity) {
            setSeverity(activeCase.severity);
          }

          if (activeCase.additionalInfo) {
            setAdditionalInfo(activeCase.additionalInfo);
          }
        }
      } catch (err) {
        console.error("Patient case loading error:", err);
        // A standalone symptom analysis is still allowed if no case exists.
        if (!cancelled) {
          setCaseId(null);
        }
      } finally {
        if (!cancelled) {
          setCaseLoading(false);
        }
      }
    };

    loadPatientCase();

    return () => {
      cancelled = true;
    };
  }, [incomingContext]);

  // =====================================================
  // SELECT SYMPTOM
  // =====================================================

  const toggleSymptom = (symptom) => {
    setSelectedSymptoms((previous) =>
      previous.includes(symptom)
        ? previous.filter((item) => item !== symptom)
        : [...previous, symptom]
    );

    setError("");
    setSuccess("");
  };

  // =====================================================
  // ADD CUSTOM SYMPTOM
  // =====================================================

  const addCustomSymptom = () => {
    const symptom = customSymptom.trim();

    if (!symptom) return;

    setSelectedSymptoms((previous) =>
      previous.includes(symptom)
        ? previous
        : [...previous, symptom]
    );

    setCustomSymptom("");
    setError("");
  };

  // =====================================================
  // REMOVE SYMPTOM
  // =====================================================

  const removeSymptom = (symptom) => {
    setSelectedSymptoms((previous) =>
      previous.filter((item) => item !== symptom)
    );
  };

  // =====================================================
  // CREATE PATIENT CASE IF NEEDED
  // =====================================================

  const ensurePatientCase = async () => {
    if (caseId) {
      return caseId;
    }

    const data = await apiRequest("/cases", {
      method: "POST",
      body: JSON.stringify({
        title: "My Healthcare Case",
      }),
    });

    const createdCase =
      data?.patientCase ||
      data?.case ||
      data?.data ||
      null;

    const newCaseId =
      getCaseId(createdCase) ||
      data?.caseId;

    if (!newCaseId) {
      throw new Error("Patient case was not created.");
    }

    setCaseId(newCaseId);
    setCaseContext(createdCase || { _id: newCaseId });

    return newCaseId;
  };

  // =====================================================
  // SAVE SYMPTOMS TO PATIENT CASE
  // =====================================================

  const saveSymptomsToCase = async (currentCaseId) => {
    return apiRequest(`/cases/${currentCaseId}/symptoms`, {
      method: "PUT",
      body: JSON.stringify({
        symptoms: selectedSymptoms,
        duration,
        severity,
        additionalInfo,
      }),
    });
  };

  // =====================================================
  // PERSONALIZED ANALYSIS
  // =====================================================

  const analyzePersonalizedSymptoms = async (currentCaseId) => {
    return apiRequest("/symptoms/analyze/personalized", {
      method: "POST",
      body: JSON.stringify({
        caseId: currentCaseId,
        symptoms: selectedSymptoms.join(", "),
        duration,
        severity,
        additionalInfo,
      }),
    });
  };

  // =====================================================
  // ANALYZE
  // =====================================================

  const handleAnalyze = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setResult(null);

    if (selectedSymptoms.length === 0) {
      setError("Please select at least one symptom to evaluate.");
      return;
    }

    if (!duration.trim()) {
      setError("Please specify how long you have experienced these symptoms.");
      return;
    }

    try {
      setLoading(true);
      setSavingCase(true);

      let currentCaseId = caseId;

      try {
        currentCaseId = await ensurePatientCase();
        await saveSymptomsToCase(currentCaseId);
      } catch (caseError) {
        console.warn(
          "Patient case could not be saved. Continuing with symptom analysis:",
          caseError
        );
      }

      let response;

      // Prefer the personalized endpoint when a patient case exists.
      if (currentCaseId) {
        try {
          response = await analyzePersonalizedSymptoms(currentCaseId);
        } catch (personalizedError) {
          console.warn(
            "Personalized symptom analysis failed. Falling back to symptom service:",
            personalizedError
          );

          response = await analyzeSymptoms({
            symptoms: selectedSymptoms,
            duration,
            severity,
            additionalInfo,
          });
        }
      } else {
        response = await analyzeSymptoms({
          symptoms: selectedSymptoms,
          duration,
          severity,
          additionalInfo,
        });
      }

      const analysisResult =
        response?.analysis ||
        response?.result ||
        response?.data?.analysis ||
        response?.data?.result ||
        response;

      setResult(analysisResult);
      setSuccess("Symptoms analyzed and added to the patient case.");

      // Update local case context with the latest symptom information.
      setCaseContext((previous) => ({
        ...(previous || {}),
        symptoms: selectedSymptoms,
        duration,
        severity,
        additionalInfo,
        symptomAnalysis: analysisResult,
      }));
    } catch (err) {
      console.error("Symptoms analysis error:", err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to analyze symptoms. Please check the backend connection."
      );
    } finally {
      setLoading(false);
      setSavingCase(false);
    }
  };

  // =====================================================
  // CONTINUE TO HOSPITALS
  // =====================================================

  const continueToHospitals = () => {
    const updatedCase = {
      ...(caseContext || {}),
      _id: caseId || caseContext?._id,
      symptoms: selectedSymptoms,
      duration,
      severity,
      additionalInfo,
      symptomAnalysis: result,
    };

    navigate("/hospitals", {
      state: {
        patientCase: updatedCase,
        caseContext: updatedCase,
        symptoms: selectedSymptoms.join(", "),
        scan: incomingScan,
      },
    });
  };

  // =====================================================
  // BACK TO PATIENT CASE
  // =====================================================

  const backToPatientCase = () => {
    navigate("/patient-case", {
      state: {
        patientCase: caseContext,
        caseContext,
      },
    });
  };

  // =====================================================
  // RESET
  // =====================================================

  const resetForm = () => {
    setSelectedSymptoms([]);
    setCustomSymptom("");
    setDuration("");
    setSeverity("Mild");
    setAdditionalInfo("");
    setResult(null);
    setError("");
    setSuccess("");
  };

  // =====================================================
  // SAFE TEXT
  // =====================================================

  const renderValue = (value) => {
    if (value === null || value === undefined) return "";

    if (typeof value === "string" || typeof value === "number") {
      return value;
    }

    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  };

  // =====================================================
  // ARRAYS
  // =====================================================

  const getArray = (...values) => {
    for (const value of values) {
      if (Array.isArray(value)) return value;
    }

    return [];
  };

  const possibleCauses = getArray(
    result?.possibleCauses,
    result?.possible_causes,
    result?.causes,
    result?.differentialDiagnosis
  );

  const recommendations = getArray(
    result?.recommendations,
    result?.generalRecommendations,
    result?.advice
  );

  const warningSigns = getArray(
    result?.warningSigns,
    result?.redFlags,
    result?.urgentSigns
  );

  const resultSummary =
    result?.summary ||
    result?.overview ||
    result?.analysis ||
    null;

  return (
    <div className="page-container" style={{ backgroundColor: "var(--color-bg-subtle)", padding: "32px 0 60px 0" }}>
      <style>{`
        .symptom-chip-custom {
          padding: 8px 16px;
          border-radius: var(--radius-full);
          border: 1px solid var(--color-border);
          background-color: var(--color-white);
          color: var(--color-navy);
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition-fast);
        }
        .symptom-chip-custom:hover {
          border-color: var(--color-medical);
          background-color: var(--color-bg-muted);
        }
        .symptom-chip-custom.active {
          background-color: var(--color-navy);
          border-color: var(--color-navy);
          color: var(--color-white);
          box-shadow: var(--shadow-sm);
        }
        .markdown-content h1, .markdown-content h2, .markdown-content h3 {
          font-size: 1.1rem;
          font-weight: 700;
          color: var(--color-navy);
          margin-top: 1rem;
          margin-bottom: 0.5rem;
        }
        .markdown-content p {
          color: var(--color-text-main);
          line-height: 1.6;
          margin-bottom: 0.75rem;
        }
        .markdown-content ul {
          padding-left: 1.25rem;
          margin-bottom: 0.75rem;
        }
        .markdown-content li {
          color: var(--color-text-main);
          margin-bottom: 0.35rem;
        }
      `}</style>

      <div className="site-container" style={{ maxWidth: "1000px" }}>
        {/* HEADER */}
        <div style={{ textAlign: "center", marginBottom: "36px" }}>
          <span className="health-badge health-badge-medical" style={{ marginBottom: "12px" }}>
            Clinical Triage Engine
          </span>
          <h1 style={{ fontSize: "2rem", fontWeight: "700", color: "var(--color-navy)", marginBottom: "8px" }}>
            Symptom Evaluation & Triage
          </h1>
          <p style={{ fontSize: "0.9375rem", color: "var(--color-text-muted)", maxWidth: "640px", margin: "0 auto" }}>
            Input your symptoms to receive AI-assisted clinical triage, identify possible causes, and get guided referrals to accredited specialists.
          </p>
        </div>

        {/* CASE CONTEXT */}
        {caseContext && (
          <div className="health-card" style={{ padding: "20px 24px", marginBottom: "24px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
              <div>
                <span className="health-badge health-badge-teal" style={{ marginBottom: "6px" }}>
                  Active Care Case
                </span>
                <h3 style={{ fontSize: "1.15rem", fontWeight: "700", color: "var(--color-navy)", margin: 0 }}>
                  {patientName}
                </h3>
                {scanSummary && (
                  <span style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", display: "block", marginTop: "4px" }}>
                    Associated Scan: <strong>{scanSummary}</strong>
                  </span>
                )}
              </div>
              <button
                type="button"
                className="health-btn health-btn-outline health-btn-sm"
                onClick={backToPatientCase}
              >
                ← Back to Patient Case
              </button>
            </div>
          </div>
        )}

        {/* ALERTS */}
        {error && (
          <div className="health-alert health-alert-danger" style={{ marginBottom: "20px" }}>
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="health-alert health-alert-success" style={{ marginBottom: "20px" }}>
            <span>✓</span>
            <span>{success}</span>
          </div>
        )}

        {/* MAIN SYMPTOM INPUT FORM */}
        <div className="health-card" style={{ marginBottom: "32px" }}>
          <div className="health-card-body" style={{ padding: "32px" }}>
            <form onSubmit={handleAnalyze}>
              {/* SECTION 1: CHOOSE COMMON SYMPTOMS */}
              <div style={{ marginBottom: "28px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <div>
                    <h4 style={{ fontSize: "1rem", fontWeight: "600", color: "var(--color-navy)", margin: 0 }}>
                      1. Select Experienced Symptoms
                    </h4>
                    <p style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", margin: 0 }}>
                      Click all symptoms that currently apply
                    </p>
                  </div>
                  <span className="health-badge health-badge-gray">
                    {selectedSymptoms.length} Selected
                  </span>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "12px" }}>
                  {COMMON_SYMPTOMS.map((symptom) => {
                    const active = selectedSymptoms.includes(symptom);
                    return (
                      <button
                        key={symptom}
                        type="button"
                        className={`symptom-chip-custom ${active ? "active" : ""}`}
                        onClick={() => toggleSymptom(symptom)}
                      >
                        {active ? "✓ " : "+ "}
                        {symptom}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CUSTOM SYMPTOM INPUT */}
              <div style={{ marginBottom: "28px" }}>
                <label className="health-label">Add Specific or Unlisted Symptom</label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <input
                    type="text"
                    className="health-input"
                    placeholder="e.g. sharp abdominal pain, eye twitching..."
                    value={customSymptom}
                    onChange={(e) => setCustomSymptom(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomSymptom();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="health-btn health-btn-outline"
                    onClick={addCustomSymptom}
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* SELECTED SYMPTOMS PILLS */}
              {selectedSymptoms.length > 0 && (
                <div style={{
                  padding: "16px",
                  borderRadius: "var(--radius-md)",
                  backgroundColor: "var(--color-bg-subtle)",
                  border: "1px solid var(--color-border)",
                  marginBottom: "28px"
                }}>
                  <div style={{ fontSize: "0.75rem", fontWeight: "600", color: "var(--color-text-muted)", textTransform: "uppercase", marginBottom: "8px" }}>
                    Active Evaluation List ({selectedSymptoms.length})
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {selectedSymptoms.map((symptom) => (
                      <span
                        key={symptom}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          padding: "4px 12px",
                          borderRadius: "var(--radius-full)",
                          backgroundColor: "var(--color-white)",
                          border: "1px solid var(--color-border)",
                          fontSize: "0.8125rem",
                          fontWeight: "500",
                          color: "var(--color-navy)"
                        }}
                      >
                        {symptom}
                        <button
                          type="button"
                          onClick={() => removeSymptom(symptom)}
                          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-light)", fontSize: "14px" }}
                          aria-label={`Remove ${symptom}`}
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* DURATION & SEVERITY */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "20px", marginBottom: "24px" }}>
                <div>
                  <label className="health-label">
                    2. Duration <span style={{ color: "var(--color-danger)" }}>*</span>
                  </label>
                  <input
                    type="text"
                    className="health-input"
                    placeholder="e.g. 3 days, 2 weeks, sudden onset"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="health-label">3. Severity Level</label>
                  <select
                    className="health-select"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                  >
                    <option value="Mild">Mild (Noticeable but does not disrupt routine)</option>
                    <option value="Moderate">Moderate (Interferes with normal daily tasks)</option>
                    <option value="Severe">Severe (Incapacitating or rapidly escalating)</option>
                  </select>
                </div>
              </div>

              {/* ADDITIONAL NOTES */}
              <div style={{ marginBottom: "28px" }}>
                <label className="health-label">
                  4. Clinical Context & History <span style={{ color: "var(--color-text-light)", fontWeight: "normal" }}>(Optional)</span>
                </label>
                <textarea
                  className="health-textarea"
                  rows="3"
                  placeholder="Mention previous episodes, current medications, known allergies, or potential triggers..."
                  value={additionalInfo}
                  onChange={(e) => setAdditionalInfo(e.target.value)}
                />
              </div>

              {/* SUBMIT BUTTON */}
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                <button
                  type="submit"
                  className="health-btn health-btn-primary health-btn-lg"
                  disabled={loading || savingCase}
                  style={{ flex: 1 }}
                >
                  {loading || savingCase ? "Analyzing with Clinical AI..." : "✨ Evaluate Symptoms & Save to Case"}
                </button>

                <button
                  type="button"
                  className="health-btn health-btn-outline"
                  onClick={resetForm}
                  disabled={loading || savingCase}
                >
                  Reset
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* ANALYSIS RESULTS */}
        {result && (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px", marginBottom: "32px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="health-badge health-badge-teal">
                Clinical Analysis Ready
              </span>
              <span style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>
                Google Gemini Medical Engine
              </span>
            </div>

            {/* CLINICAL SUMMARY */}
            {resultSummary && (
              <div className="health-card" style={{ borderLeft: "4px solid var(--color-medical)" }}>
                <div className="health-card-header">
                  <h3 style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--color-navy)", margin: 0 }}>
                    📋 Clinical Triage Summary
                  </h3>
                </div>
                <div className="health-card-body">
                  <div className="markdown-content">
                    {typeof resultSummary === "string" ? (
                      <ReactMarkdown>{resultSummary}</ReactMarkdown>
                    ) : (
                      <p>{renderValue(resultSummary)}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* POSSIBLE CONDITIONS */}
            {possibleCauses.length > 0 && (
              <div className="health-card">
                <div className="health-card-header">
                  <h3 style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--color-navy)", margin: 0 }}>
                    🔎 Differential Considerations
                  </h3>
                </div>
                <div className="health-card-body">
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
                    {possibleCauses.map((cause, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: "16px",
                          borderRadius: "var(--radius-md)",
                          backgroundColor: "var(--color-bg-subtle)",
                          border: "1px solid var(--color-border)"
                        }}
                      >
                        <div style={{ fontSize: "0.9375rem", fontWeight: "600", color: "var(--color-navy)" }}>
                          {typeof cause === "string" ? cause : cause?.name || cause?.cause || renderValue(cause)}
                        </div>
                        {cause?.explanation && (
                          <div style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", marginTop: "6px" }}>
                            {cause.explanation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* RECOMMENDATIONS */}
            {recommendations.length > 0 && (
              <div className="health-card">
                <div className="health-card-header">
                  <h3 style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--color-navy)", margin: 0 }}>
                    💡 Self-Care & Medical Recommendations
                  </h3>
                </div>
                <div className="health-card-body">
                  <ul style={{ paddingLeft: "20px", margin: 0, display: "flex", flexDirection: "column", gap: "8px" }}>
                    {recommendations.map((item, idx) => (
                      <li key={idx} style={{ fontSize: "0.9375rem", color: "var(--color-text-main)" }}>
                        {typeof item === "string" ? item : renderValue(item)}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* WARNING SIGNS / RED FLAGS */}
            {warningSigns.length > 0 && (
              <div className="health-card" style={{ borderLeft: "4px solid var(--color-danger)" }}>
                <div className="health-card-header" style={{ backgroundColor: "var(--color-danger-bg)" }}>
                  <h3 style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--color-danger)", margin: 0 }}>
                    🚨 Warning Red Flags (Seek Prompt Care)
                  </h3>
                </div>
                <div className="health-card-body">
                  <ul style={{ paddingLeft: "20px", margin: 0, display: "flex", flexDirection: "column", gap: "8px" }}>
                    {warningSigns.map((item, idx) => (
                      <li key={idx} style={{ fontSize: "0.9375rem", color: "#991B1B", fontWeight: "500" }}>
                        {typeof item === "string" ? item : renderValue(item)}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* NEXT STEP CTA */}
            <div className="health-card" style={{ padding: "24px 32px" }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "20px" }}>
                <div>
                  <h3 style={{ fontSize: "1.15rem", fontWeight: "700", color: "var(--color-navy)", marginBottom: "4px" }}>
                    Connect to Accredited Medical Facilities
                  </h3>
                  <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", margin: 0 }}>
                    Locate nearby specialists and hospitals equipped to treat these conditions.
                  </p>
                </div>
                <button
                  type="button"
                  className="health-btn health-btn-primary health-btn-lg"
                  onClick={continueToHospitals}
                >
                  Continue to Hospitals →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Symptoms;
