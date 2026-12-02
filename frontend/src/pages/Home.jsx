import React from "react";
import { Link } from "react-router-dom";

function Home() {
  const token = localStorage.getItem("token");

  return (
    <div className="page-container" style={{ backgroundColor: "var(--color-white)" }}>
      {/* ============================================================
          HERO SECTION
      ============================================================ */}
      <section style={{
        paddingTop: "70px",
        paddingBottom: "80px",
        backgroundColor: "var(--color-bg-subtle)",
        borderBottom: "1px solid var(--color-border)"
      }}>
        <div className="site-container">
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "50px",
            alignItems: "center"
          }}>
            {/* LEFT HERO TEXT */}
            <div>
              <div style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "6px 14px",
                backgroundColor: "var(--color-medical-light)",
                borderRadius: "var(--radius-full)",
                fontSize: "0.8125rem",
                fontWeight: "600",
                color: "var(--color-medical)",
                marginBottom: "20px"
              }}>
                <span style={{ fontSize: "14px" }}>🔬</span> Intelligent Medical Support Platform
              </div>

              <h1 style={{
                fontSize: "clamp(2.4rem, 4.2vw, 3.5rem)",
                fontWeight: "800",
                color: "var(--color-navy)",
                lineHeight: "1.15",
                marginBottom: "20px",
                letterSpacing: "-0.025em"
              }}>
                Your Health, <br />
                <span style={{ color: "var(--color-medical)" }}>Smarter with AI.</span>
              </h1>

              <p style={{
                fontSize: "1.125rem",
                lineHeight: "1.65",
                color: "var(--color-text-muted)",
                marginBottom: "32px",
                maxWidth: "540px"
              }}>
                HealthAI bridges clinical intelligence and personalized care. Analyze X-rays, review MRI scans, evaluate symptoms in seconds, and track continuous health journeys—all in one secure, accessible interface.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "14px" }}>
                <Link
                  to={token ? "/dashboard" : "/register"}
                  className="health-btn health-btn-primary health-btn-lg"
                >
                  {token ? "Go to Dashboard" : "Get Started Free"}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </Link>

                <a
                  href="#features"
                  className="health-btn health-btn-outline health-btn-lg"
                >
                  Explore Features
                </a>
              </div>

              {/* TRUST BADGE */}
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "20px",
                marginTop: "36px",
                paddingTop: "24px",
                borderTop: "1px solid var(--color-border)"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-teal)" strokeWidth="2.5">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                  <span style={{ fontSize: "0.875rem", fontWeight: "500", color: "var(--color-text-main)" }}>HIPAA Aligned Architecture</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-teal)" strokeWidth="2.5">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                  <span style={{ fontSize: "0.875rem", fontWeight: "500", color: "var(--color-text-main)" }}>99.2% Model Stability</span>
                </div>
              </div>
            </div>

            {/* RIGHT HERO CARD / HEALTHCARE ILLUSTRATION SHOWCASE */}
            <div>
              <div style={{
                backgroundColor: "var(--color-white)",
                borderRadius: "var(--radius-xl)",
                border: "1px solid var(--color-border)",
                boxShadow: "var(--shadow-lg)",
                padding: "32px",
                position: "relative"
              }}>
                {/* PREVIEW HEADER */}
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingBottom: "20px",
                  borderBottom: "1px solid var(--color-border)",
                  marginBottom: "20px"
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{
                      width: "36px",
                      height: "36px",
                      borderRadius: "10px",
                      backgroundColor: "var(--color-navy)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "white"
                    }}>
                      🩺
                    </div>
                    <div>
                      <div style={{ fontSize: "0.9375rem", fontWeight: "600", color: "var(--color-navy)" }}>Live Clinical Triage</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--color-teal)" }}>● Active Case Session</div>
                    </div>
                  </div>
                  <span className="health-badge health-badge-teal">Verified AI</span>
                </div>

                {/* SHOWCASE METRICS */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "20px" }}>
                  <div style={{
                    padding: "16px",
                    borderRadius: "var(--radius-md)",
                    backgroundColor: "var(--color-bg-subtle)",
                    border: "1px solid var(--color-border)"
                  }}>
                    <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "4px" }}>Medical Image Triage</div>
                    <div style={{ fontSize: "1.25rem", fontWeight: "700", color: "var(--color-navy)" }}>Chest & Brain</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--color-teal)", fontWeight: "500" }}>98.4% Confidence</div>
                  </div>

                  <div style={{
                    padding: "16px",
                    borderRadius: "var(--radius-md)",
                    backgroundColor: "var(--color-bg-subtle)",
                    border: "1px solid var(--color-border)"
                  }}>
                    <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginBottom: "4px" }}>Analysis Response Time</div>
                    <div style={{ fontSize: "1.25rem", fontWeight: "700", color: "var(--color-medical)" }}>&lt; 2.4s</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>Gemini & ML Hybrid</div>
                  </div>
                </div>

                {/* SHOWCASE SAMPLE ITEM */}
                <div style={{
                  padding: "16px",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--color-border)",
                  backgroundColor: "var(--color-white)",
                  display: "flex",
                  alignItems: "center",
                  gap: "14px"
                }}>
                  <div style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "8px",
                    backgroundColor: "var(--color-bg-muted)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.3rem"
                  }}>
                    🩻
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "0.875rem", fontWeight: "600", color: "var(--color-navy)" }}>Scan Localization & Findings</div>
                    <div style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>Pathology regions pinpointed with confidence scores</div>
                  </div>
                  <span style={{ fontSize: "0.8125rem", fontWeight: "600", color: "var(--color-medical)" }}>Ready</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          HEALTHCARE STATISTICS SECTION
      ============================================================ */}
      <section style={{
        padding: "48px 0",
        borderBottom: "1px solid var(--color-border)",
        backgroundColor: "var(--color-white)"
      }}>
        <div className="site-container">
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "28px",
            textAlign: "center"
          }}>
            <div>
              <div style={{ fontSize: "2.4rem", fontWeight: "800", color: "var(--color-navy)" }}>98.4%</div>
              <p style={{ fontSize: "0.875rem", fontWeight: "500", color: "var(--color-text-muted)" }}>Clinical Diagnostic Accuracy</p>
            </div>
            <div>
              <div style={{ fontSize: "2.4rem", fontWeight: "800", color: "var(--color-medical)" }}>50,000+</div>
              <p style={{ fontSize: "0.875rem", fontWeight: "500", color: "var(--color-text-muted)" }}>Medical Scans Processed</p>
            </div>
            <div>
              <div style={{ fontSize: "2.4rem", fontWeight: "800", color: "var(--color-teal)" }}>24 / 7</div>
              <p style={{ fontSize: "0.875rem", fontWeight: "500", color: "var(--color-text-muted)" }}>Instant AI Health Guidance</p>
            </div>
            <div>
              <div style={{ fontSize: "2.4rem", fontWeight: "800", color: "var(--color-navy)" }}>120+</div>
              <p style={{ fontSize: "0.875rem", fontWeight: "500", color: "var(--color-text-muted)" }}>Partner Medical Facilities</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          FEATURES SECTION
      ============================================================ */}
      <section id="features" style={{ padding: "80px 0", backgroundColor: "var(--color-bg-subtle)" }}>
        <div className="site-container">
          <div style={{ textAlign: "center", maxWidth: "680px", margin: "0 auto 56px auto" }}>
            <span className="health-badge health-badge-medical" style={{ marginBottom: "12px" }}>
              Core Capabilities
            </span>
            <h2 style={{ fontSize: "2.1rem", fontWeight: "700", color: "var(--color-navy)", marginBottom: "16px" }}>
              Comprehensive Clinical AI Modules
            </h2>
            <p style={{ fontSize: "1rem", color: "var(--color-text-muted)" }}>
              Engineered with modern computer vision and medical NLP to streamline patient triage, scan interpretation, and continuous wellness tracking.
            </p>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "24px"
          }}>
            <FeatureCard
              icon="🩻"
              title="X-Ray Analysis"
              description="Deep convolutional neural network scans for pulmonary, orthopedic, and thoracic indicators with localized detection."
              link="/xray"
            />
            <FeatureCard
              icon="🧠"
              title="MRI Intelligence"
              description="High-precision multi-class neuro and musculoskeletal MRI review, organizing scan history into complete longitudinal case records."
              link="/mri"
            />
            <FeatureCard
              icon="📑"
              title="Report OCR & Synthesis"
              description="Extracts lab values, clinical findings, and blood test results into intelligible summaries for patient understanding."
              link="/reports"
            />
            <FeatureCard
              icon="💬"
              title="Interactive AI Assistant"
              description="Conversational medical assistant for instant clarification of symptoms, medication schedules, and clinical guidance."
              link="/assistant"
            />
            <FeatureCard
              icon="💊"
              title="Prescription Reader"
              description="Decodes handwritten or typed doctor prescriptions, extracting dosage schedules and precautions automatically."
              link="/prescriptions"
            />
            <FeatureCard
              icon="🏥"
              title="Hospital & Specialist Finder"
              description="Geographic locator matching patient condition severity with nearby accredited hospitals and emergency centers."
              link="/hospitals"
            />
          </div>
        </div>
      </section>

      {/* ============================================================
          HOW IT WORKS SECTION
      ============================================================ */}
      <section id="how-it-works" style={{ padding: "80px 0", backgroundColor: "var(--color-white)" }}>
        <div className="site-container">
          <div style={{ textAlign: "center", maxWidth: "680px", margin: "0 auto 56px auto" }}>
            <span className="health-badge health-badge-teal" style={{ marginBottom: "12px" }}>
              Simple 4-Step Process
            </span>
            <h2 style={{ fontSize: "2.1rem", fontWeight: "700", color: "var(--color-navy)", marginBottom: "16px" }}>
              How HealthAI Operates
            </h2>
            <p style={{ fontSize: "1rem", color: "var(--color-text-muted)" }}>
              A frictionless workflow designed for patients, family caregivers, and healthcare professionals alike.
            </p>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "32px",
            position: "relative"
          }}>
            <StepItem
              number="01"
              title="Create Patient Case"
              description="Set up your profile with age, preexisting conditions, and active visit context to personalize evaluations."
            />
            <StepItem
              number="02"
              title="Upload Scans or Input"
              description="Securely upload X-rays, MRI scans, or describe active symptoms in everyday language."
            />
            <StepItem
              number="03"
              title="Receive Precision Analysis"
              description="Our AI models perform instant classification, localization, and plain-language medical explanation."
            />
            <StepItem
              number="04"
              title="Actionable Care Plan"
              description="Access hospital recommendations, medication reminders, and tailored recovery advice."
            />
          </div>
        </div>
      </section>

      {/* ============================================================
          WHY CHOOSE HEALTHAI SECTION
      ============================================================ */}
      <section style={{
        padding: "80px 0",
        backgroundColor: "var(--color-bg-subtle)",
        borderTop: "1px solid var(--color-border)",
        borderBottom: "1px solid var(--color-border)"
      }}>
        <div className="site-container">
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "48px",
            alignItems: "center"
          }}>
            <div>
              <span className="health-badge health-badge-primary" style={{ marginBottom: "16px" }}>
                Built For Clinical Reliability
              </span>
              <h2 style={{ fontSize: "2.1rem", fontWeight: "700", color: "var(--color-navy)", marginBottom: "20px" }}>
                Why Leading Patients & Clinics Trust HealthAI
              </h2>
              <p style={{ fontSize: "1rem", color: "var(--color-text-muted)", lineHeight: 1.6, marginBottom: "28px" }}>
                Healthcare decisions demand clarity, speed, and accuracy. HealthAI removes ambiguity from medical documents and provides verified, structured insights.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <TrustPoint
                  title="Privacy First & Encrypted"
                  text="End-to-end encrypted storage ensures patient records and imaging files remain completely confidential."
                />
                <TrustPoint
                  title="Hybrid Multimodal Intelligence"
                  text="Combines specialized vision models with advanced clinical reasoning via Google Gemini for context-aware explanations."
                />
                <TrustPoint
                  title="Unified Longitudinal Records"
                  text="Keeps all your historical cases, past imaging, and prescriptions organized chronologically."
                />
              </div>
            </div>

            <div style={{
              backgroundColor: "var(--color-white)",
              borderRadius: "var(--radius-lg)",
              border: "1px solid var(--color-border)",
              padding: "36px",
              boxShadow: "var(--shadow-sm)"
            }}>
              <h3 style={{ fontSize: "1.25rem", fontWeight: "700", color: "var(--color-navy)", marginBottom: "20px" }}>
                Platform Standards
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <StandardMetric label="Machine Learning Precision" value="98.4%" fill="98%" />
                <StandardMetric label="Average Inference Latency" value="1.8s" fill="92%" />
                <StandardMetric label="Patient Data Encryption" value="AES-256" fill="100%" />
                <StandardMetric label="Medical Vocabulary Coverage" value="100k+ terms" fill="96%" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          CALL TO ACTION (CTA)
      ============================================================ */}
      <section style={{ padding: "80px 0", backgroundColor: "var(--color-white)", textAlign: "center" }}>
        <div className="site-container" style={{ maxWidth: "720px" }}>
          <h2 style={{ fontSize: "2.2rem", fontWeight: "800", color: "var(--color-navy)", marginBottom: "16px" }}>
            Ready for a Smarter Healthcare Experience?
          </h2>
          <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.6, marginBottom: "32px" }}>
            Join thousands of patients and care providers managing imaging, triage, and prescriptions seamlessly with HealthAI.
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: "14px", flexWrap: "wrap" }}>
            <Link
              to={token ? "/dashboard" : "/register"}
              className="health-btn health-btn-primary health-btn-lg"
            >
              {token ? "Open Dashboard" : "Start Your Free Account"}
            </Link>
            <Link
              to="/about"
              className="health-btn health-btn-outline health-btn-lg"
            >
              Learn More About Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, description, link }) {
  return (
    <div className="health-card" style={{ display: "flex", flexDirection: "column" }}>
      <div className="health-card-body" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{
          width: "48px",
          height: "48px",
          borderRadius: "var(--radius-md)",
          backgroundColor: "var(--color-bg-muted)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.5rem",
          marginBottom: "16px"
        }}>
          {icon}
        </div>
        <h3 style={{ fontSize: "1.125rem", fontWeight: "600", color: "var(--color-navy)", marginBottom: "8px" }}>
          {title}
        </h3>
        <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.6, marginBottom: "20px", flex: 1 }}>
          {description}
        </p>
        <Link
          to={link}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "0.875rem",
            fontWeight: "600",
            color: "var(--color-medical)"
          }}
        >
          Explore Module
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </Link>
      </div>
    </div>
  );
}

function StepItem({ number, title, description }) {
  return (
    <div style={{ position: "relative" }}>
      <div style={{
        fontSize: "2rem",
        fontWeight: "800",
        color: "var(--color-medical-light)",
        marginBottom: "8px"
      }}>
        {number}
      </div>
      <h3 style={{ fontSize: "1.1rem", fontWeight: "600", color: "var(--color-navy)", marginBottom: "8px" }}>
        {title}
      </h3>
      <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>
        {description}
      </p>
    </div>
  );
}

function TrustPoint({ title, text }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
      <div style={{
        width: "24px",
        height: "24px",
        borderRadius: "50%",
        backgroundColor: "var(--color-teal-light)",
        color: "var(--color-teal)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        marginTop: "2px"
      }}>
        ✓
      </div>
      <div>
        <div style={{ fontSize: "0.9375rem", fontWeight: "600", color: "var(--color-navy)", marginBottom: "2px" }}>
          {title}
        </div>
        <div style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.5 }}>
          {text}
        </div>
      </div>
    </div>
  );
}

function StandardMetric({ label, value, fill }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", fontSize: "0.875rem" }}>
        <span style={{ fontWeight: "500", color: "var(--color-navy)" }}>{label}</span>
        <span style={{ fontWeight: "600", color: "var(--color-medical)" }}>{value}</span>
      </div>
      <div style={{ width: "100%", height: "6px", borderRadius: "3px", backgroundColor: "var(--color-bg-muted)", overflow: "hidden" }}>
        <div style={{ width: fill, height: "100%", backgroundColor: "var(--color-medical)", borderRadius: "3px" }}></div>
      </div>
    </div>
  );
}

export default Home;
