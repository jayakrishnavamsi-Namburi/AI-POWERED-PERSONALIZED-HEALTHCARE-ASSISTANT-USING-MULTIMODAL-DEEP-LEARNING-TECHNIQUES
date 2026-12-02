import React from "react";
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer style={{
      backgroundColor: "var(--color-white)",
      borderTop: "1px solid var(--color-border)",
      paddingTop: "60px",
      paddingBottom: "36px",
      marginTop: "auto"
    }}>
      <div className="site-container">
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "40px",
          marginBottom: "48px"
        }}>
          {/* COLUMN 1: BRAND */}
          <div style={{ maxWidth: "320px" }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              marginBottom: "16px"
            }}>
              <div style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "var(--color-navy)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--color-white)",
                fontWeight: "700"
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v20M2 12h20M7 7l10 10" stroke="#0D9488" strokeWidth="2.5" />
                </svg>
              </div>
              <span style={{
                fontSize: "1.2rem",
                fontWeight: "700",
                color: "var(--color-navy)",
                letterSpacing: "-0.02em"
              }}>
                Health<span style={{ color: "var(--color-teal)" }}>AI</span>
              </span>
            </div>
            <p style={{
              fontSize: "0.875rem",
              lineHeight: 1.6,
              color: "var(--color-text-muted)",
              marginBottom: "16px"
            }}>
              Next-generation clinical AI assistant empowering patients and clinicians with smart imaging analysis, symptom context, and personalized care journeys.
            </p>
            <div style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "4px 10px",
              backgroundColor: "var(--color-teal-light)",
              border: "1px solid #CCFBF1",
              borderRadius: "var(--radius-full)",
              fontSize: "0.75rem",
              color: "var(--color-teal-hover)",
              fontWeight: "500"
            }}>
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "var(--color-teal)" }}></span>
              AI Diagnostic Models Operational
            </div>
          </div>

          {/* COLUMN 2: CLINICAL TOOLS */}
          <div>
            <h4 style={{
              fontSize: "0.875rem",
              fontWeight: "600",
              color: "var(--color-navy)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              marginBottom: "16px"
            }}>
              Clinical Capabilities
            </h4>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "10px" }}>
              <li>
                <Link to="/xray" style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  X-Ray Analysis & Heatmaps
                </Link>
              </li>
              <li>
                <Link to="/mri" style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  Brain & Spine MRI Scanning
                </Link>
              </li>
              <li>
                <Link to="/reports" style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  Medical Report OCR & Synthesis
                </Link>
              </li>
              <li>
                <Link to="/symptoms" style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  Symptom Triage Assessment
                </Link>
              </li>
              <li>
                <Link to="/assistant" style={{ fontSize: "0.875rem", color: "var(--color-teal)", fontWeight: "500" }}>
                  Interactive Healthcare AI
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 3: PATIENT CARE */}
          <div>
            <h4 style={{
              fontSize: "0.875rem",
              fontWeight: "600",
              color: "var(--color-navy)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              marginBottom: "16px"
            }}>
              Care Management
            </h4>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "10px" }}>
              <li>
                <Link to="/dashboard" style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  Patient Dashboard
                </Link>
              </li>
              <li>
                <Link to="/patient-case" style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  Active Care Case Journey
                </Link>
              </li>
              <li>
                <Link to="/prescriptions" style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  Prescription Reader
                </Link>
              </li>
              <li>
                <Link to="/hospitals" style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  Facility & Specialist Finder
                </Link>
              </li>
              <li>
                <Link to="/reminders" style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  Medication & Visit Reminders
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 4: LEGAL & DISCLAIMER */}
          <div>
            <h4 style={{
              fontSize: "0.875rem",
              fontWeight: "600",
              color: "var(--color-navy)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              marginBottom: "16px"
            }}>
              Clinical Safety
            </h4>
            <p style={{
              fontSize: "0.8125rem",
              lineHeight: 1.55,
              color: "var(--color-text-muted)",
              marginBottom: "12px"
            }}>
              HealthAI provides decision-support tools and educational insights. It does not issue official medical diagnoses.
            </p>
            <p style={{
              fontSize: "0.8125rem",
              color: "var(--color-text-light)"
            }}>
              In case of medical emergencies, immediately contact local emergency services or visit the nearest emergency room.
            </p>
          </div>
        </div>

        {/* BOTTOM BAR */}
        <div style={{
          paddingTop: "24px",
          borderTop: "1px solid var(--color-border)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
          fontSize: "0.8125rem",
          color: "var(--color-text-light)"
        }}>
          <div>
            &copy; {new Date().getFullYear()} HealthAI Technologies Inc. All rights reserved.
          </div>
          <div style={{ display: "flex", gap: "20px" }}>
            <Link to="/about" style={{ color: "var(--color-text-muted)" }}>About</Link>
            <span style={{ color: "var(--color-text-muted)" }}>Privacy Shield</span>
            <span style={{ color: "var(--color-text-muted)" }}>HIPAA Alignment</span>
            <span style={{ color: "var(--color-text-muted)" }}>Terms of Service</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
