import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getFamilySummary } from "../services/familyService";
import { usePatient } from "../context/PatientContext";

export default function FamilyDashboard() {
  const navigate = useNavigate();
  const { switchActivePatient, activePatientId } = usePatient();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getFamilySummary();
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error("Family summary error:", err);
      setError(err?.response?.data?.message || err.message || "Failed to load family summary.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  const handleSelectPatientAndGo = async (memberId, path = "/dashboard") => {
    await switchActivePatient(memberId);
    navigate(path);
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
            marginBottom: "32px",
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
              <span>{data?.family?.familyName || "Family Portal"}</span>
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
              Family Health Command Center
            </h1>
            <p style={{ color: "var(--color-text-secondary)", fontSize: "14px", margin: "6px 0 0" }}>
              Consolidated medical overview, records activity, and scheduled appointments across your entire family.
            </p>
          </div>

          <div style={{ display: "flex", gap: "12px" }}>
            <Link
              to="/family"
              className="btn btn-outline-primary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "9px 16px",
                fontWeight: 600,
                fontSize: "13px",
                borderRadius: "8px",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
              </svg>
              <span>Manage Members</span>
            </Link>

            <Link
              to="/medical-history"
              className="btn btn-primary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "9px 16px",
                fontWeight: 600,
                fontSize: "13px",
                borderRadius: "8px",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 14 14" />
              </svg>
              <span>Medical Timeline</span>
            </Link>
          </div>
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
              <span className="visually-hidden">Loading overview...</span>
            </div>
          </div>
        )}

        {/* STATS OVERVIEW CARDS */}
        {data && (
          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "16px",
                marginBottom: "32px",
              }}
            >
              <div
                className="card"
                style={{
                  padding: "20px",
                  borderRadius: "12px",
                  backgroundColor: "var(--color-bg)",
                  border: "1px solid var(--color-border)",
                }}
              >
                <div style={{ fontSize: "12px", color: "var(--color-text-muted)", fontWeight: 600, textTransform: "uppercase" }}>
                  Family Members
                </div>
                <div style={{ fontSize: "28px", fontWeight: 700, color: "var(--color-text)", marginTop: "6px" }}>
                  {data.totals?.totalMembers || 0}
                </div>
                <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "4px" }}>
                  Managed profiles
                </div>
              </div>

              <div
                className="card"
                style={{
                  padding: "20px",
                  borderRadius: "12px",
                  backgroundColor: "var(--color-bg)",
                  border: "1px solid var(--color-border)",
                }}
              >
                <div style={{ fontSize: "12px", color: "var(--color-text-muted)", fontWeight: 600, textTransform: "uppercase" }}>
                  Medical Reports
                </div>
                <div style={{ fontSize: "28px", fontWeight: 700, color: "var(--color-primary)", marginTop: "6px" }}>
                  {data.totals?.totalReports || 0}
                </div>
                <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "4px" }}>
                  Uploaded across family
                </div>
              </div>

              <div
                className="card"
                style={{
                  padding: "20px",
                  borderRadius: "12px",
                  backgroundColor: "var(--color-bg)",
                  border: "1px solid var(--color-border)",
                }}
              >
                <div style={{ fontSize: "12px", color: "var(--color-text-muted)", fontWeight: 600, textTransform: "uppercase" }}>
                  Prescriptions
                </div>
                <div style={{ fontSize: "28px", fontWeight: 700, color: "var(--color-secondary)", marginTop: "6px" }}>
                  {data.totals?.totalPrescriptions || 0}
                </div>
                <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "4px" }}>
                  Active regimens
                </div>
              </div>

              <div
                className="card"
                style={{
                  padding: "20px",
                  borderRadius: "12px",
                  backgroundColor: "var(--color-bg)",
                  border: "1px solid var(--color-border)",
                }}
              >
                <div style={{ fontSize: "12px", color: "var(--color-text-muted)", fontWeight: 600, textTransform: "uppercase" }}>
                  AI Analyses
                </div>
                <div style={{ fontSize: "28px", fontWeight: 700, color: "var(--color-accent)", marginTop: "6px" }}>
                  {data.totals?.totalAnalyses || 0}
                </div>
                <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "4px" }}>
                  X-Ray & MRI scans
                </div>
              </div>

              <div
                className="card"
                style={{
                  padding: "20px",
                  borderRadius: "12px",
                  backgroundColor: "var(--color-bg)",
                  border: "1px solid var(--color-border)",
                }}
              >
                <div style={{ fontSize: "12px", color: "var(--color-text-muted)", fontWeight: 600, textTransform: "uppercase" }}>
                  Hospital Visits
                </div>
                <div style={{ fontSize: "28px", fontWeight: 700, color: "#EA580C", marginTop: "6px" }}>
                  {data.totals?.totalVisits || 0}
                </div>
                <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "4px" }}>
                  Doctor consultations
                </div>
              </div>
            </div>

            {/* FAMILY MEMBERS BREAKDOWN */}
            <h2 style={{ fontSize: "20px", fontWeight: 700, color: "var(--color-text)", marginBottom: "16px" }}>
              Member Health Portfolios
            </h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: "20px",
                marginBottom: "36px",
              }}
            >
              {data.members?.map((member) => {
                const isActive = member.memberId === activePatientId;
                return (
                  <div
                    key={member.memberId}
                    className="card"
                    style={{
                      padding: "20px",
                      borderRadius: "12px",
                      backgroundColor: "var(--color-bg)",
                      border: isActive
                        ? "2px solid var(--color-primary)"
                        : "1px solid var(--color-border)",
                      boxShadow: "0 2px 8px rgba(10, 37, 64, 0.04)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
                      <div>
                        <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "var(--color-text)" }}>
                          {member.fullName}
                        </h3>
                        <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginTop: "2px" }}>
                          {member.relationship} {member.isSelf && "(Account Holder)"} • {member.age ? `${member.age} yrs` : "Age N/A"}
                        </div>
                      </div>
                      {isActive && (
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
                          Active
                        </span>
                      )}
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, 1fr)",
                        gap: "6px",
                        padding: "10px",
                        borderRadius: "8px",
                        backgroundColor: "var(--color-bg-subtle)",
                        marginBottom: "16px",
                        textAlign: "center",
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: "14px", color: "var(--color-text)" }}>{member.reportCount}</strong>
                        <div style={{ fontSize: "10px", color: "var(--color-text-muted)" }}>Reports</div>
                      </div>
                      <div>
                        <strong style={{ fontSize: "14px", color: "var(--color-text)" }}>{member.rxCount}</strong>
                        <div style={{ fontSize: "10px", color: "var(--color-text-muted)" }}>Rx</div>
                      </div>
                      <div>
                        <strong style={{ fontSize: "14px", color: "var(--color-text)" }}>{member.scanCount}</strong>
                        <div style={{ fontSize: "10px", color: "var(--color-text-muted)" }}>Scans</div>
                      </div>
                      <div>
                        <strong style={{ fontSize: "14px", color: "var(--color-text)" }}>{member.visitCount}</strong>
                        <div style={{ fontSize: "10px", color: "var(--color-text-muted)" }}>Visits</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        onClick={() => handleSelectPatientAndGo(member.memberId, "/dashboard")}
                        className="btn btn-outline-primary"
                        style={{ flex: 1, fontSize: "12px", fontWeight: 600, padding: "6px 10px" }}
                      >
                        Dashboard
                      </button>
                      <button
                        onClick={() => handleSelectPatientAndGo(member.memberId, "/medical-history")}
                        className="btn btn-light"
                        style={{ flex: 1, fontSize: "12px", fontWeight: 600, padding: "6px 10px" }}
                      >
                        Timeline
                      </button>
                      <button
                        onClick={() => handleSelectPatientAndGo(member.memberId, "/assistant")}
                        className="btn btn-light"
                        style={{ padding: "6px 10px", fontSize: "12px" }}
                        title="Consult AI for this patient"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* UPCOMING APPOINTMENTS SECTION */}
            <div
              className="card"
              style={{
                padding: "24px",
                borderRadius: "14px",
                backgroundColor: "var(--color-bg)",
                border: "1px solid var(--color-border)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h2 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "var(--color-text)" }}>
                  Upcoming Family Appointments
                </h2>
                <Link
                  to="/reminders"
                  style={{ fontSize: "13px", fontWeight: 600, color: "var(--color-primary)", textDecoration: "none" }}
                >
                  View All Appointments &rarr;
                </Link>
              </div>

              {(!data.upcomingAppointments || data.upcomingAppointments.length === 0) ? (
                <div style={{ textAlign: "center", padding: "30px 0", color: "var(--color-text-secondary)", fontSize: "13px" }}>
                  No upcoming appointments scheduled for any family member.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {data.upcomingAppointments.map((app) => (
                    <div
                      key={app._id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "12px 16px",
                        borderRadius: "8px",
                        backgroundColor: "var(--color-bg-subtle)",
                        border: "1px solid var(--color-border)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <div
                          style={{
                            width: "38px",
                            height: "38px",
                            borderRadius: "8px",
                            backgroundColor: "var(--color-primary-subtle)",
                            color: "var(--color-primary)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                            fontSize: "12px",
                          }}
                        >
                          {new Date(app.appointmentDate).getDate()}
                        </div>
                        <div>
                          <strong style={{ fontSize: "14px", color: "var(--color-text)" }}>
                            {app.doctorName || app.title}
                          </strong>
                          <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>
                            {app.hospitalName || app.department || "Consultation"} • Patient:{" "}
                            <span style={{ fontWeight: 600 }}>{app.patient?.fullName || "Family Member"}</span>
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--color-primary)" }}>
                          {new Date(app.appointmentDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>
                          {new Date(app.appointmentDate).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
