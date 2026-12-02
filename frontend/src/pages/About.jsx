import React from "react";
import { Link } from "react-router-dom";

function About() {
  return (
    <div className="page-container" style={{ backgroundColor: "var(--color-bg-subtle)", padding: "48px 0" }}>
      <div className="site-container" style={{ maxWidth: "960px" }}>
        {/* HEADER */}
        <div style={{ textAlign: "center", marginBottom: "48px" }}>
          <span className="health-badge health-badge-medical" style={{ marginBottom: "12px" }}>
            About HealthAI Platform
          </span>
          <h1 style={{ fontSize: "2.4rem", fontWeight: "800", color: "var(--color-navy)", marginBottom: "16px" }}>
            Reimagining Healthcare with Clinical Intelligence
          </h1>
          <p style={{ fontSize: "1.1rem", color: "var(--color-text-muted)", maxWidth: "680px", margin: "0 auto", lineHeight: 1.6 }}>
            HealthAI is built at the intersection of medical diagnostics and cutting-edge artificial intelligence, empowering individuals and providers to make informed, timely health decisions.
          </p>
        </div>

        {/* MISSION & VISION */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "24px", marginBottom: "36px" }}>
          <div className="health-card">
            <div className="health-card-body">
              <div style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "var(--color-medical-light)",
                color: "var(--color-medical)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.3rem",
                marginBottom: "16px"
              }}>
                🎯
              </div>
              <h2 style={{ fontSize: "1.25rem", fontWeight: "700", color: "var(--color-navy)", marginBottom: "10px" }}>
                Our Mission
              </h2>
              <p style={{ fontSize: "0.9375rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>
                To democratize expert-level diagnostic triage and clinical interpretation, enabling patients worldwide to understand medical imaging and clinical reports with transparency, speed, and safety.
              </p>
            </div>
          </div>

          <div className="health-card">
            <div className="health-card-body">
              <div style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "var(--color-teal-light)",
                color: "var(--color-teal)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.3rem",
                marginBottom: "16px"
              }}>
                🛡️
              </div>
              <h2 style={{ fontSize: "1.25rem", fontWeight: "700", color: "var(--color-navy)", marginBottom: "10px" }}>
                Clinical Standards & Safety
              </h2>
              <p style={{ fontSize: "0.9375rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>
                Every model is calibrated against validated medical datasets. We implement conservative triage thresholds, explicit uncertainty estimation, and strict disclaimers to ensure safe decision support.
              </p>
            </div>
          </div>
        </div>

        {/* TECHNOLOGY STACK ARCHITECTURE */}
        <div className="health-card" style={{ marginBottom: "36px" }}>
          <div className="health-card-header">
            <h3 style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--color-navy)", margin: 0 }}>
              AI Architecture & Multimodal Capabilities
            </h3>
            <span className="health-badge health-badge-teal">Production Ready</span>
          </div>
          <div className="health-card-body">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "24px" }}>
              <div>
                <h4 style={{ fontSize: "0.9375rem", fontWeight: "600", color: "var(--color-navy)", marginBottom: "6px" }}>
                  1. Deep Vision Neural Networks
                </h4>
                <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.55 }}>
                  High-resolution convolutional neural networks trained for radiological pattern classification and bounding box localization across chest X-rays and neuro MRI scans.
                </p>
              </div>

              <div>
                <h4 style={{ fontSize: "0.9375rem", fontWeight: "600", color: "var(--color-navy)", marginBottom: "6px" }}>
                  2. Google Gemini Clinical Reasoning
                </h4>
                <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.55 }}>
                  Utilizes Google’s premier multimodal models to synthesize imaging detections with patient history, producing contextual explanations in clear, accessible language.
                </p>
              </div>

              <div>
                <h4 style={{ fontSize: "0.9375rem", fontWeight: "600", color: "var(--color-navy)", marginBottom: "6px" }}>
                  3. OCR & Prescription Extraction
                </h4>
                <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.55 }}>
                  Computer vision parsing extracts drug names, dosages, frequencies, and precautions from printed or handwritten clinical scripts.
                </p>
              </div>

              <div>
                <h4 style={{ fontSize: "0.9375rem", fontWeight: "600", color: "var(--color-navy)", marginBottom: "6px" }}>
                  4. Longitudinal Case Storage
                </h4>
                <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.55 }}>
                  Patient cases connect symptoms, imaging findings, hospital referrals, and follow-up schedules in a single continuous timeline.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM CTA */}
        <div style={{ textAlign: "center", paddingTop: "20px" }}>
          <Link to="/register" className="health-btn health-btn-primary health-btn-lg">
            Create Your Patient Account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default About;
