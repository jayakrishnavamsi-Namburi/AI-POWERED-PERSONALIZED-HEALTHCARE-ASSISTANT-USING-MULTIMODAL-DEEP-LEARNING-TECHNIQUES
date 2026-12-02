import React, { useEffect, useState } from "react";
import { usePatient } from "../context/PatientContext";
import { getPatientTimeline } from "../services/recordService";
import { Link } from "react-router-dom";

const TYPE_CONFIG = {
  report: {
    label: "Medical Report",
    color: "#2563EB",
    bg: "rgba(37, 99, 235, 0.1)",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
  },
  prescription: {
    label: "Prescription",
    color: "#059669",
    bg: "rgba(5, 150, 105, 0.1)",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
        <path d="m8.5 8.5 7 7" />
      </svg>
    ),
  },
  xray: {
    label: "X-Ray Analysis",
    color: "#7C3AED",
    bg: "rgba(124, 58, 237, 0.1)",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </svg>
    ),
  },
  mri: {
    label: "MRI Analysis",
    color: "#D97706",
    bg: "rgba(217, 119, 6, 0.1)",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="4" />
        <line x1="4.93" y1="4.93" x2="9.17" y2="9.17" />
        <line x1="14.83" y1="14.83" x2="19.07" y2="19.07" />
        <line x1="14.83" y1="9.17" x2="19.07" y2="4.93" />
        <line x1="4.93" y1="19.07" x2="9.17" y2="14.83" />
      </svg>
    ),
  },
  visit: {
    label: "Hospital Visit",
    color: "#EA580C",
    bg: "rgba(234, 88, 12, 0.1)",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
  },
  appointment: {
    label: "Appointment",
    color: "#0891B2",
    bg: "rgba(8, 145, 178, 0.1)",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  },
};

export default function MedicalHistory() {
  const { activePatient, activePatientId, members, switchActivePatient } = usePatient();
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState(null);

  const fetchTimeline = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (activePatientId) params.patientId = activePatientId;
      if (filterType !== "all") params.type = filterType;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await getPatientTimeline(params);
      if (res.success) {
        setTimeline(res.timeline || []);
      }
    } catch (err) {
      console.error("Timeline error:", err);
      setError(err?.response?.data?.message || err.message || "Failed to load medical history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeline();
  }, [activePatientId, filterType]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTimeline();
  };

  return (
    <div className="page-container" style={{ minHeight: "85vh", padding: "36px 0 60px" }}>
      <div className="container" style={{ maxWidth: "1140px" }}>
        {/* HEADER */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
            marginBottom: "28px",
          }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "4px 12px",
                borderRadius: "20px",
                backgroundColor: "var(--color-primary-subtle)",
                color: "var(--color-primary)",
                fontSize: "12px",
                fontWeight: 600,
                marginBottom: "8px",
              }}
            >
              <span>Unified Clinical Timeline</span>
            </div>
            <h1
              style={{
                fontSize: "28px",
                fontWeight: 700,
                color: "var(--color-text)",
                margin: 0,
                letterSpacing: "-0.5px",
              }}
            >
              Medical History & Records
            </h1>
            <p style={{ color: "var(--color-text-secondary)", fontSize: "14px", margin: "6px 0 0" }}>
              Consolidated chronological record of reports, diagnostic scans, prescriptions, and doctor visits.
            </p>
          </div>

          {/* PATIENT SELECTOR */}
          {members && members.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--color-text-secondary)" }}>
                Patient:
              </span>
              <select
                className="form-select form-select-sm"
                value={activePatientId || ""}
                onChange={(e) => switchActivePatient(e.target.value)}
                style={{
                  fontWeight: 600,
                  fontSize: "13px",
                  borderRadius: "8px",
                  padding: "6px 30px 6px 12px",
                  border: "1px solid var(--color-border)",
                  minWidth: "180px",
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

        {/* ACTIVE PATIENT VITALS STRIP */}
        {activePatient && (
          <div
            style={{
              padding: "16px 20px",
              borderRadius: "12px",
              backgroundColor: "var(--color-bg)",
              border: "1px solid var(--color-border)",
              boxShadow: "0 2px 8px rgba(10, 37, 64, 0.04)",
              marginBottom: "28px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <div
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "10px",
                  backgroundColor: "var(--color-primary-subtle)",
                  color: "var(--color-primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "16px",
                }}
              >
                {activePatient.fullName?.slice(0, 2).toUpperCase() || "PT"}
              </div>
              <div>
                <strong style={{ fontSize: "15px", color: "var(--color-text)" }}>
                  {activePatient.fullName}
                </strong>
                <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>
                  {activePatient.gender} • {activePatient.age ? `${activePatient.age} yrs` : "Age N/A"} • Blood:{" "}
                  <strong>{activePatient.bloodGroup || "—"}</strong>
                  {activePatient.bmi ? ` • BMI: ${activePatient.bmi}` : ""}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {activePatient.chronicConditions?.map((c, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    padding: "3px 8px",
                    borderRadius: "4px",
                    backgroundColor: "rgba(234, 88, 12, 0.1)",
                    color: "#EA580C",
                  }}
                >
                  {c}
                </span>
              ))}
              {activePatient.allergies?.map((a, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    padding: "3px 8px",
                    borderRadius: "4px",
                    backgroundColor: "var(--color-danger-subtle)",
                    color: "var(--color-danger)",
                  }}
                >
                  Allergy: {a}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* SEARCH & FILTER BAR */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          {/* CATEGORY FILTER TABS */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
            }}
          >
            {[
              { id: "all", label: "All Records" },
              { id: "report", label: "Lab Reports" },
              { id: "prescription", label: "Prescriptions" },
              { id: "xray", label: "X-Rays" },
              { id: "mri", label: "MRIs" },
              { id: "visit", label: "Doctor Visits" },
              { id: "appointment", label: "Appointments" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterType(tab.id)}
                style={{
                  padding: "6px 14px",
                  borderRadius: "20px",
                  border: filterType === tab.id ? "1px solid var(--color-primary)" : "1px solid var(--color-border)",
                  backgroundColor: filterType === tab.id ? "var(--color-primary-subtle)" : "var(--color-bg)",
                  color: filterType === tab.id ? "var(--color-primary)" : "var(--color-text-secondary)",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* SEARCH FORM */}
          <form onSubmit={handleSearchSubmit} style={{ display: "flex", gap: "8px", minWidth: "260px" }}>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Search diagnosis, medicine, doctor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ fontSize: "13px", borderRadius: "8px" }}
            />
            <button
              type="submit"
              className="btn btn-sm btn-outline-primary"
              style={{ padding: "6px 14px", fontWeight: 600, borderRadius: "8px" }}
            >
              Search
            </button>
          </form>
        </div>

        {/* ERROR */}
        {error && (
          <div
            style={{
              padding: "14px 18px",
              borderRadius: "8px",
              backgroundColor: "var(--color-danger-subtle)",
              color: "var(--color-danger)",
              marginBottom: "24px",
              fontSize: "14px",
            }}
          >
            {error}
          </div>
        )}

        {/* LOADING */}
        {loading && (
          <div style={{ textAlign: "center", padding: "60px 0" }}>
            <div
              className="spinner-border text-primary"
              role="status"
              style={{ width: "3rem", height: "3rem", borderWidth: "3px" }}
            >
              <span className="visually-hidden">Loading records...</span>
            </div>
            <p style={{ marginTop: "14px", color: "var(--color-text-secondary)", fontSize: "14px" }}>
              Assembling patient timeline...
            </p>
          </div>
        )}

        {/* TIMELINE FEED */}
        {!loading && timeline.length === 0 && (
          <div
            className="card"
            style={{
              padding: "60px 20px",
              textAlign: "center",
              borderRadius: "14px",
              border: "1px dashed var(--color-border)",
              backgroundColor: "var(--color-bg)",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                backgroundColor: "var(--color-primary-subtle)",
                color: "var(--color-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 14 14" />
              </svg>
            </div>
            <h3 style={{ fontSize: "18px", fontWeight: 700, margin: "0 0 8px", color: "var(--color-text)" }}>
              No medical events found
            </h3>
            <p style={{ fontSize: "13px", color: "var(--color-text-secondary)", maxWidth: "420px", margin: "0 auto 20px" }}>
              No records match your selected filter for this patient profile. Upload a report, run an X-ray/MRI scan, or log a doctor visit.
            </p>
            <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
              <Link to="/reports" className="btn btn-outline-primary btn-sm" style={{ fontWeight: 600 }}>
                Upload Report
              </Link>
              <Link to="/hospital-visits" className="btn btn-primary btn-sm" style={{ fontWeight: 600 }}>
                Log Doctor Visit
              </Link>
            </div>
          </div>
        )}

        {!loading && timeline.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {timeline.map((item) => {
              const cfg = TYPE_CONFIG[item.type] || TYPE_CONFIG.report;
              return (
                <div
                  key={item._id}
                  className="card"
                  style={{
                    padding: "20px 24px",
                    borderRadius: "12px",
                    backgroundColor: "var(--color-bg)",
                    border: "1px solid var(--color-border)",
                    boxShadow: "0 2px 6px rgba(10, 37, 64, 0.03)",
                    transition: "transform 0.15s ease, box-shadow 0.15s ease",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "12px",
                      marginBottom: "10px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "8px",
                          backgroundColor: cfg.bg,
                          color: cfg.color,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {cfg.icon}
                      </div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              color: cfg.color,
                              letterSpacing: "0.5px",
                            }}
                          >
                            {cfg.label}
                          </span>
                          {item.status && (
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 600,
                                padding: "1px 6px",
                                borderRadius: "4px",
                                backgroundColor: "var(--color-bg-subtle)",
                                color: "var(--color-text-secondary)",
                              }}
                            >
                              {item.status}
                            </span>
                          )}
                        </div>
                        <h3
                          style={{
                            fontSize: "16px",
                            fontWeight: 700,
                            margin: "2px 0 0",
                            color: "var(--color-text)",
                          }}
                        >
                          {item.title}
                        </h3>
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--color-text)" }}>
                        {new Date(item.date).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>

                  {/* SUMMARY TEXT */}
                  {item.summary && (
                    <p
                      style={{
                        fontSize: "13px",
                        color: "var(--color-text-secondary)",
                        margin: "0 0 12px",
                        lineHeight: "1.5",
                      }}
                    >
                      {item.summary}
                    </p>
                  )}

                  {/* HIGHLIGHT DETAILS */}
                  {item.details && (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "12px",
                        padding: "10px 14px",
                        borderRadius: "8px",
                        backgroundColor: "var(--color-bg-subtle)",
                        fontSize: "12px",
                      }}
                    >
                      {item.details.doctorName && (
                        <div>
                          <span style={{ color: "var(--color-text-muted)" }}>Doctor: </span>
                          <strong style={{ color: "var(--color-text)" }}>{item.details.doctorName}</strong>
                        </div>
                      )}
                      {item.details.hospitalName && (
                        <div>
                          <span style={{ color: "var(--color-text-muted)" }}>Facility: </span>
                          <strong style={{ color: "var(--color-text)" }}>{item.details.hospitalName}</strong>
                        </div>
                      )}
                      {item.details.department && (
                        <div>
                          <span style={{ color: "var(--color-text-muted)" }}>Dept: </span>
                          <strong style={{ color: "var(--color-text)" }}>{item.details.department}</strong>
                        </div>
                      )}
                      {item.details.prediction && (
                        <div>
                          <span style={{ color: "var(--color-text-muted)" }}>Model Finding: </span>
                          <strong style={{ color: cfg.color }}>{item.details.prediction}</strong>
                          {item.details.confidence && (
                            <span style={{ color: "var(--color-text-muted)" }}> ({Math.round(item.details.confidence * 100)}%)</span>
                          )}
                        </div>
                      )}
                      {item.details.medicines && (
                        <div>
                          <span style={{ color: "var(--color-text-muted)" }}>Prescribed Meds: </span>
                          <strong style={{ color: "var(--color-text)" }}>{item.details.medicines}</strong>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
