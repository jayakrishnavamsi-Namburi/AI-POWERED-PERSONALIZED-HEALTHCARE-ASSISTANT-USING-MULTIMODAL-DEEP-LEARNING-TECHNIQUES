import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../services/authService";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await loginUser(email, password);
      const data = response?.data || response;
      const token = data?.token;

      if (!token) {
        throw new Error("Login successful, but authentication token was not received.");
      }

      localStorage.setItem("token", token);

      if (data?.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
      }

      const activeId = data?.activePatientId || data?.user?.activePatientId;
      if (activeId) {
        localStorage.setItem("activePatientId", activeId);
      }

      navigate("/dashboard");
    } catch (err) {
      console.error("LOGIN ERROR:", err);
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Login failed. Please verify your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" style={{
      backgroundColor: "var(--color-bg-subtle)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "40px 16px"
    }}>
      <div style={{ width: "100%", maxWidth: "440px" }}>
        {/* BRAND LOGO HEADER */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <Link to="/" style={{ display: "inline-flex", alignItems: "center", gap: "10px", textDecoration: "none" }}>
            <div style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              backgroundColor: "var(--color-navy)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--color-white)"
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 2v20M2 12h20M7 7l10 10" stroke="#0D9488" strokeWidth="2.5" />
              </svg>
            </div>
            <span style={{ fontSize: "1.5rem", fontWeight: "700", color: "var(--color-navy)" }}>
              Health<span style={{ color: "var(--color-teal)" }}>AI</span>
            </span>
          </Link>
          <h2 style={{ fontSize: "1.375rem", fontWeight: "700", color: "var(--color-navy)", marginTop: "20px", marginBottom: "6px" }}>
            Welcome Back
          </h2>
          <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
            Access your secure patient care portal
          </p>
        </div>

        {/* AUTH CARD */}
        <div className="health-card" style={{ boxShadow: "var(--shadow-md)" }}>
          <div className="health-card-body" style={{ padding: "32px" }}>
            {error && (
              <div className="health-alert health-alert-danger" style={{ marginBottom: "20px" }}>
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="health-form-group">
                <label className="health-label">Email Address</label>
                <input
                  type="email"
                  className="health-input"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="health-form-group">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                  <label className="health-label" style={{ margin: 0 }}>Password</label>
                </div>
                <input
                  type="password"
                  className="health-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="health-btn health-btn-primary"
                disabled={loading}
                style={{ width: "100%", padding: "12px", marginTop: "8px" }}
              >
                {loading ? "Authenticating..." : "Sign In to HealthAI"}
              </button>
            </form>
          </div>

          <div className="health-card-footer" style={{ textAlign: "center", padding: "16px" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
              Don't have an account?{" "}
              <Link to="/register" style={{ fontWeight: "600", color: "var(--color-medical)" }}>
                Create Free Account
              </Link>
            </span>
          </div>
        </div>

        {/* COMPLIANCE DISCLAIMER */}
        <div style={{ textAlign: "center", marginTop: "24px" }}>
          <p style={{ fontSize: "0.75rem", color: "var(--color-text-light)" }}>
            🔒 HIPAA-compliant data transmission • 256-bit encryption
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
