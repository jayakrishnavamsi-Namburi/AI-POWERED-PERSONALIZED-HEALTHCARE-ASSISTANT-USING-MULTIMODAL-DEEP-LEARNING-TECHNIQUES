import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { usePatient } from "../context/PatientContext";
import { getPatientSummary } from "../services/recordService";
import DashboardSidebar from "../components/DashboardSidebar";

export default function Dashboard() {
  const navigate = useNavigate();
  const { activePatient, activePatientId, members, switchActivePatient } = usePatient();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSummary = async () => {
    if (!activePatientId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getPatientSummary(activePatientId);
      if (res.success) {
        setSummary(res);
      }
    } catch (err) {
      console.error("Dashboard summary error:", err);
      setError(err?.response?.data?.message || err.message || "Failed to load patient summary.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [activePatientId]);

  const bmi = activePatient?.bmi;
  let bmiCategory = "Normal";
  let bmiColor = "var(--color-success)";
  let bmiBg = "var(--color-success-subtle)";
  if (bmi) {
    if (bmi < 18.5) {
      bmiCategory = "Underweight";
      bmiColor = "var(--color-accent)";
      bmiBg = "var(--color-accent-subtle)";
    } else if (bmi >= 25 && bmi < 30) {
      bmiCategory = "Overweight";
      bmiColor = "var(--color-warning)";
      bmiBg = "var(--color-warning-subtle)";
    } else if (bmi >= 30) {
      bmiCategory = "Obese";
      bmiColor = "var(--color-danger)";
      bmiBg = "var(--color-danger-subtle)";
    }
  }

  return (
    <div style={{ display: "flex", minHeight: "calc(100vh - 72px)", backgroundColor: "var(--color-bg-subtle)" }}>
      {/* 13-ITEM SIDEBAR NAVIGATION */}
      <div className="d-none d-lg-block">
        <DashboardSidebar />
      </div>

      {/* MAIN DASHBOARD CONTENT */}
      <main style={{ flex: 1, padding: "32px 32px 60px", overflowY: "auto", minWidth: 0 }}>
        <div style={{ maxWidth: "1140px", margin: "0 auto" }}>
          {/* TOP WELCOME & PATIENT HERO STRIP */}
          <div
            className="card"
            style={{
              padding: "24px",
              borderRadius: "16px",
              backgroundColor: "var(--color-bg)",
              border: "1px solid var(--color-border)",
              boxShadow: "0 2px 10px rgba(10, 37, 64, 0.04)",
              marginBottom: "28px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "20px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <div
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "14px",
                    backgroundColor: "var(--color-primary-subtle)",
                    color: "var(--color-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: "20px",
                    border: "1px solid rgba(37, 99, 235, 0.2)",
                    flexShrink: 0,
                  }}
                >
                  {activePatient?.fullName?.slice(0, 2).toUpperCase() || "PT"}
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                    <h1
                      style={{
                        fontSize: "22px",
                        fontWeight: 800,
                        color: "var(--color-text)",
                        margin: 0,
                        letterSpacing: "-0.4px",
                      }}
                    >
                      {activePatient?.fullName || "Patient Dashboard"}
                    </h1>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "10px",
                        backgroundColor: "var(--color-primary-subtle)",
                        color: "var(--color-primary)",
                      }}
                    >
                      {activePatient?.relationship || "Profile"} {activePatient?.isSelf && "(Account Holder)"}
                    </span>
                  </div>
                  <p style={{ color: "var(--color-text-secondary)", fontSize: "13px", margin: "4px 0 0" }}>
                    Personalized Clinical Portfolio • {activePatient?.gender || "Unknown"}
                    {activePatient?.age ? `, ${activePatient.age} yrs` : ""}
                  </p>
                </div>
              </div>

              {/* SWITCH PATIENT CONTROLS */}
              <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                {members && members.length > 1 && (
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--color-text-secondary)" }}>
                      Patient:
                    </span>
                    <select
                      className="form-select form-select-sm"
                      value={activePatientId || ""}
                      onChange={(e) => switchActivePatient(e.target.value)}
                      style={{
                        fontWeight: 600,
                        fontSize: "12px",
                        borderRadius: "8px",
                        padding: "6px 28px 6px 10px",
                        border: "1px solid var(--color-border)",
                        minWidth: "160px",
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

                <Link
                  to="/family"
                  className="btn btn-outline-primary btn-sm"
                  style={{ fontWeight: 600, fontSize: "12px", borderRadius: "8px", padding: "6px 12px" }}
                >
                  Manage Family
                </Link>
              </div>
            </div>

            {/* VITALS STRIP */}
            {activePatient && (
              <div
                style={{
                  marginTop: "20px",
                  paddingTop: "16px",
                  borderTop: "1px solid var(--color-border)",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                  gap: "12px",
                }}
              >
                <div style={{ padding: "8px 12px", borderRadius: "8px", backgroundColor: "var(--color-bg-subtle)" }}>
                  <span style={{ fontSize: "11px", color: "var(--color-text-muted)", display: "block" }}>Blood Group</span>
                  <strong style={{ fontSize: "14px", color: "var(--color-text)" }}>{activePatient.bloodGroup || "—"}</strong>
                </div>

                <div style={{ padding: "8px 12px", borderRadius: "8px", backgroundColor: "var(--color-bg-subtle)" }}>
                  <span style={{ fontSize: "11px", color: "var(--color-text-muted)", display: "block" }}>Height</span>
                  <strong style={{ fontSize: "14px", color: "var(--color-text)" }}>
                    {activePatient.heightCm ? `${activePatient.heightCm} cm` : activePatient.height ? `${activePatient.height} cm` : "—"}
                  </strong>
                </div>

                <div style={{ padding: "8px 12px", borderRadius: "8px", backgroundColor: "var(--color-bg-subtle)" }}>
                  <span style={{ fontSize: "11px", color: "var(--color-text-muted)", display: "block" }}>Weight</span>
                  <strong style={{ fontSize: "14px", color: "var(--color-text)" }}>
                    {activePatient.weightKg ? `${activePatient.weightKg} kg` : activePatient.weight ? `${activePatient.weight} kg` : "—"}
                  </strong>
                </div>

                <div style={{ padding: "8px 12px", borderRadius: "8px", backgroundColor: "var(--color-bg-subtle)" }}>
                  <span style={{ fontSize: "11px", color: "var(--color-text-muted)", display: "block" }}>BMI</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
                    <strong style={{ fontSize: "14px", color: "var(--color-text)" }}>{bmi || "—"}</strong>
                    {bmi && (
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          padding: "1px 5px",
                          borderRadius: "4px",
                          backgroundColor: bmiBg,
                          color: bmiColor,
                        }}
                      >
                        {bmiCategory}
                      </span>
                    )}
                  </div>
                </div>

                {activePatient.allergies && activePatient.allergies.length > 0 && (
                  <div style={{ padding: "8px 12px", borderRadius: "8px", backgroundColor: "var(--color-danger-subtle)" }}>
                    <span style={{ fontSize: "11px", color: "var(--color-danger)", display: "block", fontWeight: 700 }}>
                      ALLERGIES
                    </span>
                    <strong style={{ fontSize: "11px", color: "var(--color-danger)" }}>
                      {activePatient.allergies.join(", ")}
                    </strong>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* QUICK ACTION BUTTONS */}
          <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--color-text)", marginBottom: "14px" }}>
            Quick Actions
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "12px",
              marginBottom: "28px",
            }}
          >
            <Link
              to="/xray"
              className="btn btn-outline-primary"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
                padding: "14px 10px",
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "12px",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <span>Upload X-Ray</span>
            </Link>

            <Link
              to="/mri"
              className="btn btn-outline-primary"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
                padding: "14px 10px",
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "12px",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="4" />
                <line x1="4.93" y1="4.93" x2="9.17" y2="9.17" />
                <line x1="14.83" y1="14.83" x2="19.07" y2="19.07" />
              </svg>
              <span>Upload MRI</span>
            </Link>

            <Link
              to="/reports"
              className="btn btn-outline-primary"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
                padding: "14px 10px",
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "12px",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span>Upload Report</span>
            </Link>

            <Link
              to="/prescriptions"
              className="btn btn-outline-primary"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
                padding: "14px 10px",
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "12px",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
                <path d="m8.5 8.5 7 7" />
              </svg>
              <span>Upload Rx</span>
            </Link>

            <Link
              to="/hospitals"
              className="btn btn-outline-primary"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
                padding: "14px 10px",
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "12px",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>Hospital Map</span>
            </Link>

            <Link
              to="/assistant"
              className="btn btn-primary"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
                padding: "14px 10px",
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "12px",
                boxShadow: "0 2px 8px rgba(37, 99, 235, 0.2)",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 2v20M2 12h20M7 7l10 10M17 7 7 17" />
              </svg>
              <span>Ask AI Assistant</span>
            </Link>

            <Link
              to="/family"
              className="btn btn-outline-secondary"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
                padding: "14px 10px",
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "12px",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Add Member</span>
            </Link>
          </div>

          {/* METRICS SUMMARY ROW */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "14px",
              marginBottom: "28px",
            }}
          >
            <div
              className="card"
              style={{
                padding: "18px",
                borderRadius: "12px",
                backgroundColor: "var(--color-bg)",
                border: "1px solid var(--color-border)",
              }}
            >
              <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase" }}>
                Medical Reports
              </span>
              <div style={{ fontSize: "24px", fontWeight: 800, color: "var(--color-primary)", marginTop: "4px" }}>
                {summary?.counts?.reports || 0}
              </div>
              <Link to="/reports" style={{ fontSize: "12px", color: "var(--color-text-secondary)", textDecoration: "none" }}>
                View documents &rarr;
              </Link>
            </div>

            <div
              className="card"
              style={{
                padding: "18px",
                borderRadius: "12px",
                backgroundColor: "var(--color-bg)",
                border: "1px solid var(--color-border)",
              }}
            >
              <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase" }}>
                Prescriptions
              </span>
              <div style={{ fontSize: "24px", fontWeight: 800, color: "#059669", marginTop: "4px" }}>
                {summary?.counts?.prescriptions || 0}
              </div>
              <Link to="/prescriptions" style={{ fontSize: "12px", color: "var(--color-text-secondary)", textDecoration: "none" }}>
                Active regimens &rarr;
              </Link>
            </div>

            <div
              className="card"
              style={{
                padding: "18px",
                borderRadius: "12px",
                backgroundColor: "var(--color-bg)",
                border: "1px solid var(--color-border)",
              }}
            >
              <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase" }}>
                AI Scans (X-Ray/MRI)
              </span>
              <div style={{ fontSize: "24px", fontWeight: 800, color: "#7C3AED", marginTop: "4px" }}>
                {summary?.counts?.analyses || 0}
              </div>
              <Link to="/medical-history" style={{ fontSize: "12px", color: "var(--color-text-secondary)", textDecoration: "none" }}>
                Scan history &rarr;
              </Link>
            </div>

            <div
              className="card"
              style={{
                padding: "18px",
                borderRadius: "12px",
                backgroundColor: "var(--color-bg)",
                border: "1px solid var(--color-border)",
              }}
            >
              <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase" }}>
                Doctor Visits
              </span>
              <div style={{ fontSize: "24px", fontWeight: 800, color: "#EA580C", marginTop: "4px" }}>
                {summary?.counts?.visits || 0}
              </div>
              <Link to="/hospital-visits" style={{ fontSize: "12px", color: "var(--color-text-secondary)", textDecoration: "none" }}>
                Consultations &rarr;
              </Link>
            </div>
          </div>

          {/* TIMELINE FEED */}
          <div
            className="card"
            style={{
              padding: "24px",
              borderRadius: "14px",
              backgroundColor: "var(--color-bg)",
              border: "1px solid var(--color-border)",
              boxShadow: "0 2px 8px rgba(10, 37, 64, 0.04)",
              marginBottom: "32px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <h2 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "var(--color-text)" }}>
                  Recent Patient Medical History
                </h2>
                <span style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>
                  Chronological records for {activePatient?.fullName || "active patient"}
                </span>
              </div>
              <Link
                to="/medical-history"
                style={{ fontSize: "12px", fontWeight: 600, color: "var(--color-primary)", textDecoration: "none" }}
              >
                Full History &rarr;
              </Link>
            </div>

            {loading ? (
              <div style={{ textAlign: "center", padding: "20px 0" }}>
                <div className="spinner-border text-primary spinner-border-sm" role="status" />
              </div>
            ) : !summary?.timeline || summary.timeline.length === 0 ? (
              <div style={{ textAlign: "center", padding: "24px 0", color: "var(--color-text-secondary)", fontSize: "13px" }}>
                No clinical records logged for this patient yet. Use the actions above to upload a scan or report.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {summary.timeline.slice(0, 5).map((item) => (
                  <div
                    key={item._id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      backgroundColor: "var(--color-bg-subtle)",
                      border: "1px solid var(--color-border)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          backgroundColor: "var(--color-primary-subtle)",
                          color: "var(--color-primary)",
                          textTransform: "uppercase",
                        }}
                      >
                        {item.type}
                      </span>
                      <strong style={{ fontSize: "13px", color: "var(--color-text)" }}>{item.title}</strong>
                    </div>
                    <span style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>
                      {new Date(item.date).toLocaleDateString([], { month: "short", day: "numeric" })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
