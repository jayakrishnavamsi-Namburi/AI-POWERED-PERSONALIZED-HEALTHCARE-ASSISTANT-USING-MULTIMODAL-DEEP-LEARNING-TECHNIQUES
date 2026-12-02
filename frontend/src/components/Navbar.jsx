import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { usePatient } from "../context/PatientContext";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, logout } = useAuth();
  const { activePatient, members, switchActivePatient } = usePatient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [patientDropdownOpen, setPatientDropdownOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  const handlePatientSelect = async (patientId) => {
    setPatientDropdownOpen(false);
    await switchActivePatient(patientId);
  };

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 1000,
        backgroundColor: "var(--color-bg)",
        borderBottom: "1px solid var(--color-border)",
        boxShadow: "0 1px 3px rgba(10, 37, 64, 0.05)",
      }}
    >
      <div
        className="container"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: "72px",
          maxWidth: "1280px",
        }}
      >
        {/* BRAND LOGO - UNIQUE HEALTHAI PULSE */}
        <Link
          to="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            textDecoration: "none",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "12px",
              backgroundColor: "var(--color-primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFFFF",
              boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)",
              flexShrink: 0,
            }}
          >
            {/* Custom AI Pulse mark: Neural node + pulse wave */}
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 12h3.5l2.5-6 4 12 3-8 2 4h3" />
              <circle cx="13" cy="18" r="1.5" fill="#38BDF8" stroke="#38BDF8" />
              <circle cx="9" cy="6" r="1.5" fill="#38BDF8" stroke="#38BDF8" />
            </svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: "1.25rem",
                fontWeight: "800",
                color: "var(--color-text)",
                letterSpacing: "-0.5px",
                lineHeight: 1.15,
              }}
            >
              Health<span style={{ color: "var(--color-primary)" }}>AI</span>
            </span>
            <span
              style={{
                fontSize: "0.6875rem",
                fontWeight: "600",
                color: "var(--color-text-secondary)",
                letterSpacing: "0.06em",
                textTransform: "uppercase",
              }}
            >
              Smart Healthcare Platform
            </span>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION LINKS */}
        <nav
          className="d-none d-lg-flex"
          style={{
            alignItems: "center",
            gap: "4px",
          }}
        >
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: isActive("/dashboard") ? 700 : 500,
                  color: isActive("/dashboard") ? "var(--color-primary)" : "var(--color-text-secondary)",
                  backgroundColor: isActive("/dashboard") ? "var(--color-primary-subtle)" : "transparent",
                  textDecoration: "none",
                }}
              >
                Dashboard
              </Link>

              <Link
                to="/assistant"
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: isActive("/assistant") ? 700 : 600,
                  color: isActive("/assistant") ? "var(--color-primary)" : "#0284C7",
                  backgroundColor: isActive("/assistant") ? "var(--color-primary-subtle)" : "rgba(2, 132, 199, 0.08)",
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 2v20M2 12h20M7 7l10 10M17 7 7 17" />
                </svg>
                <span>AI Assistant</span>
              </Link>

              <Link
                to="/medical-history"
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: isActive("/medical-history") ? 700 : 500,
                  color: isActive("/medical-history") ? "var(--color-primary)" : "var(--color-text-secondary)",
                  backgroundColor: isActive("/medical-history") ? "var(--color-primary-subtle)" : "transparent",
                  textDecoration: "none",
                }}
              >
                Medical History
              </Link>

              <Link
                to="/family"
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: isActive("/family") || isActive("/family-dashboard") ? 700 : 500,
                  color: isActive("/family") ? "var(--color-primary)" : "var(--color-text-secondary)",
                  backgroundColor: isActive("/family") ? "var(--color-primary-subtle)" : "transparent",
                  textDecoration: "none",
                }}
              >
                Family
              </Link>

              <Link
                to="/hospital-visits"
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: isActive("/hospital-visits") ? 700 : 500,
                  color: isActive("/hospital-visits") ? "var(--color-primary)" : "var(--color-text-secondary)",
                  backgroundColor: isActive("/hospital-visits") ? "var(--color-primary-subtle)" : "transparent",
                  textDecoration: "none",
                }}
              >
                Doctor Visits
              </Link>

              <Link
                to="/xray"
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: isActive("/xray") ? 700 : 500,
                  color: isActive("/xray") ? "var(--color-primary)" : "var(--color-text-secondary)",
                  backgroundColor: isActive("/xray") ? "var(--color-primary-subtle)" : "transparent",
                  textDecoration: "none",
                }}
              >
                X-Ray
              </Link>

              <Link
                to="/mri"
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: isActive("/mri") ? 700 : 500,
                  color: isActive("/mri") ? "var(--color-primary)" : "var(--color-text-secondary)",
                  backgroundColor: isActive("/mri") ? "var(--color-primary-subtle)" : "transparent",
                  textDecoration: "none",
                }}
              >
                MRI
              </Link>

              <Link
                to="/reports"
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: isActive("/reports") ? 700 : 500,
                  color: isActive("/reports") ? "var(--color-primary)" : "var(--color-text-secondary)",
                  backgroundColor: isActive("/reports") ? "var(--color-primary-subtle)" : "transparent",
                  textDecoration: "none",
                }}
              >
                Reports
              </Link>

              <Link
                to="/prescriptions"
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: isActive("/prescriptions") ? 700 : 500,
                  color: isActive("/prescriptions") ? "var(--color-primary)" : "var(--color-text-secondary)",
                  backgroundColor: isActive("/prescriptions") ? "var(--color-primary-subtle)" : "transparent",
                  textDecoration: "none",
                }}
              >
                Rx
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/"
                style={{
                  padding: "8px 16px",
                  fontSize: "14px",
                  fontWeight: isActive("/") ? 700 : 500,
                  color: "var(--color-text)",
                  textDecoration: "none",
                }}
              >
                Home
              </Link>
              <a
                href="#features"
                style={{
                  padding: "8px 16px",
                  fontSize: "14px",
                  fontWeight: 500,
                  color: "var(--color-text-secondary)",
                  textDecoration: "none",
                }}
              >
                Features
              </a>
              <a
                href="#how-it-works"
                style={{
                  padding: "8px 16px",
                  fontSize: "14px",
                  fontWeight: 500,
                  color: "var(--color-text-secondary)",
                  textDecoration: "none",
                }}
              >
                How It Works
              </a>
              <Link
                to="/about"
                style={{
                  padding: "8px 16px",
                  fontSize: "14px",
                  fontWeight: isActive("/about") ? 700 : 500,
                  color: "var(--color-text-secondary)",
                  textDecoration: "none",
                }}
              >
                About
              </Link>
            </>
          )}
        </nav>

        {/* RIGHT ACTION: PATIENT SWITCHER & PROFILE OR AUTH BUTTONS */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {isAuthenticated ? (
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {/* PATIENT PROFILE SWITCHER DROPDOWN */}
              {activePatient && (
                <div style={{ position: "relative" }}>
                  <button
                    onClick={() => setPatientDropdownOpen(!patientDropdownOpen)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "6px 12px",
                      borderRadius: "20px",
                      backgroundColor: "var(--color-primary-subtle)",
                      border: "1px solid rgba(37, 99, 235, 0.2)",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                    title="Active Patient Profile"
                  >
                    <div
                      style={{
                        width: "24px",
                        height: "24px",
                        borderRadius: "50%",
                        backgroundColor: "var(--color-primary)",
                        color: "#FFFFFF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "11px",
                        fontWeight: 700,
                      }}
                    >
                      {activePatient.fullName?.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ textAlign: "left", lineHeight: 1.1 }}>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "var(--color-primary)",
                          maxWidth: "110px",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {activePatient.fullName}
                      </div>
                      <div style={{ fontSize: "10px", color: "var(--color-text-secondary)" }}>
                        {activePatient.relationship}
                      </div>
                    </div>
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--color-primary)"
                      strokeWidth="2.5"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>

                  {/* DROPDOWN MENU */}
                  {patientDropdownOpen && (
                    <div
                      style={{
                        position: "absolute",
                        top: "100%",
                        right: 0,
                        marginTop: "8px",
                        width: "240px",
                        backgroundColor: "var(--color-bg)",
                        borderRadius: "12px",
                        border: "1px solid var(--color-border)",
                        boxShadow: "0 10px 25px rgba(10, 37, 64, 0.12)",
                        padding: "8px",
                        zIndex: 1050,
                      }}
                    >
                      <div
                        style={{
                          padding: "6px 10px",
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "var(--color-text-muted)",
                          textTransform: "uppercase",
                          letterSpacing: "0.5px",
                        }}
                      >
                        Switch Patient Profile
                      </div>

                      {members.map((m) => (
                        <button
                          key={m._id}
                          onClick={() => handlePatientSelect(m._id)}
                          style={{
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            backgroundColor:
                              m._id === activePatient._id ? "var(--color-primary-subtle)" : "transparent",
                            border: "none",
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <div
                              style={{
                                width: "26px",
                                height: "26px",
                                borderRadius: "50%",
                                backgroundColor:
                                  m._id === activePatient._id ? "var(--color-primary)" : "var(--color-bg-subtle)",
                                color: m._id === activePatient._id ? "#FFFFFF" : "var(--color-text)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "11px",
                                fontWeight: 600,
                              }}
                            >
                              {m.fullName?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--color-text)" }}>
                                {m.fullName}
                              </div>
                              <div style={{ fontSize: "11px", color: "var(--color-text-secondary)" }}>
                                {m.relationship} {m.isSelf && "(Self)"}
                              </div>
                            </div>
                          </div>
                          {m._id === activePatient._id && (
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="var(--color-primary)"
                              strokeWidth="3"
                            >
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          )}
                        </button>
                      ))}

                      <div style={{ borderTop: "1px solid var(--color-border)", marginTop: "6px", paddingTop: "6px" }}>
                        <Link
                          to="/family"
                          onClick={() => setPatientDropdownOpen(false)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "8px 10px",
                            fontSize: "12px",
                            fontWeight: 600,
                            color: "var(--color-primary)",
                            textDecoration: "none",
                            borderRadius: "6px",
                          }}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                          </svg>
                          <span>Manage / Add Members</span>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* LOGOUT BUTTON */}
              <button
                onClick={logout}
                className="btn btn-outline-secondary btn-sm"
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  padding: "6px 12px",
                  borderRadius: "8px",
                }}
                title="Sign out"
              >
                Logout
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Link
                to="/login"
                className="btn btn-outline-primary"
                style={{
                  fontSize: "13px",
                  fontWeight: 600,
                  padding: "7px 16px",
                  borderRadius: "8px",
                }}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="btn btn-primary"
                style={{
                  fontSize: "13px",
                  fontWeight: 600,
                  padding: "7px 18px",
                  borderRadius: "8px",
                }}
              >
                Get Started
              </Link>
            </div>
          )}

          {/* MOBILE MENU TOGGLE */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="d-lg-none"
            style={{
              background: "none",
              border: "none",
              padding: "6px",
              cursor: "pointer",
              color: "var(--color-text)",
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {mobileMenuOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* MOBILE NAV MENU */}
      {mobileMenuOpen && (
        <div
          className="d-lg-none"
          style={{
            borderTop: "1px solid var(--color-border)",
            backgroundColor: "var(--color-bg)",
            padding: "16px 20px 24px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start">
                  Dashboard
                </Link>
                <Link to="/assistant" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start text-primary">
                  AI Assistant
                </Link>
                <Link to="/medical-history" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start">
                  Medical History
                </Link>
                <Link to="/family" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start">
                  Family Management
                </Link>
                <Link to="/family-dashboard" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start">
                  Family Health Command Center
                </Link>
                <Link to="/hospital-visits" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start">
                  Doctor Visits
                </Link>
                <Link to="/xray" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start">
                  X-Ray Analysis
                </Link>
                <Link to="/mri" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start">
                  MRI Analysis
                </Link>
                <Link to="/reports" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start">
                  Medical Reports
                </Link>
                <Link to="/prescriptions" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start">
                  Prescriptions
                </Link>
                <button onClick={logout} className="btn btn-outline-danger mt-2">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start">
                  Home
                </Link>
                <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="btn btn-light text-start">
                  About Us
                </Link>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="btn btn-outline-primary">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="btn btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
