import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../services/authService";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await registerUser(form);

      if (data?.token) {
        localStorage.setItem("token", data.token);
      }

      if (data?.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
      }

      const activeId = data?.activePatientId || data?.user?.activePatientId;
      if (activeId) {
        localStorage.setItem("activePatientId", activeId);
      }

      navigate("/dashboard");
    } catch (err) {
      console.error("REGISTER ERROR:", err);
      setError(
        err.response?.data?.message ||
        err.message ||
        "Registration failed. Please review your details."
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
      <div style={{ width: "100%", maxWidth: "460px" }}>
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
            Create Your Account
          </h2>
          <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
            Join HealthAI for smart clinical analysis & personalized care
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
                <label className="health-label">Full Name</label>
                <input
                  type="text"
                  name="name"
                  className="health-input"
                  placeholder="e.g. Alex Morgan"
                  value={form.name}
                  onChange={handleChange}
                  required
                  autoFocus
                />
              </div>

              <div className="health-form-group">
                <label className="health-label">Email Address</label>
                <input
                  type="email"
                  name="email"
                  className="health-input"
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="health-form-group">
                <label className="health-label">Password</label>
                <input
                  type="password"
                  name="password"
                  className="health-input"
                  placeholder="Create a strong password (min 6 chars)"
                  value={form.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                />
              </div>

              <button
                type="submit"
                className="health-btn health-btn-primary"
                disabled={loading}
                style={{ width: "100%", padding: "12px", marginTop: "8px" }}
              >
                {loading ? "Creating Account..." : "Register & Start Care Journey"}
              </button>
            </form>
          </div>

          <div className="health-card-footer" style={{ textAlign: "center", padding: "16px" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
              Already have an account?{" "}
              <Link to="/login" style={{ fontWeight: "600", color: "var(--color-medical)" }}>
                Sign In
              </Link>
            </span>
          </div>
        </div>

        {/* DISCLAIMER */}
        <div style={{ textAlign: "center", marginTop: "24px" }}>
          <p style={{ fontSize: "0.75rem", color: "var(--color-text-light)" }}>
            By registering, you acknowledge that HealthAI is an AI-assisted support tool and does not provide formal clinical diagnoses.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
