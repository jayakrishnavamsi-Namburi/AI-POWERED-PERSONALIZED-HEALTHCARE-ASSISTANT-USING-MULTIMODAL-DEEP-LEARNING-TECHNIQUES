import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { usePatient } from "../context/PatientContext";

const API_BASE_URL = "http://localhost:5000/api";

const SUGGESTIONS = [
  "What are common triggers and precautions for migraine?",
  "How should I prepare for an abdominal MRI scan?",
  "Explain what high CRP or ESR in a blood test indicates.",
  "What are standard first steps for persistent joint stiffness?",
  "Safe home-care tips for fever and mild dry cough",
  "Review my current medications and potential interactions",
];

export default function Assistant() {
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);
  const { activePatient, activePatientId, members, switchActivePatient } = usePatient();

  const [messages, setMessages] = useState([
    {
      id: "welcome",
      sender: "assistant",
      text: "Hello! I am your **HealthAI Clinical Assistant**.\n\nI have access to the selected patient's authorized health profile, medical scans, reports, and medication history. I can assist in explaining diagnostic findings, discussing symptom patterns, and suggesting questions for your physician.\n\n*How may I assist you today?*",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
    }
  }, [navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || loading) return;

    setError("");
    setInputMessage("");

    const userMsg = {
      id: Date.now().toString(),
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      // Prepare conversation history for Gemini
      const conversationHistory = messages
        .filter((m) => m.id !== "welcome")
        .map((m) => ({
          role: m.sender === "user" ? "user" : "model",
          parts: [{ text: m.text }],
        }));

      const res = await fetch(`${API_BASE_URL}/assistant/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "x-patient-id": activePatientId || "",
        },
        body: JSON.stringify({
          message: query,
          conversationHistory,
          patientId: activePatientId,
          age: activePatient?.age || undefined,
          gender: activePatient?.gender || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.message || "Failed to reach AI Assistant.");
      }

      const rawReply =
        data.reply ||
        data.response ||
        (typeof data.message === "string" && data.message !== query ? data.message : null) ||
        data.data ||
        "Thank you. Please consult a licensed healthcare professional for clinical decisions.";

      const botReply =
        typeof rawReply === "string"
          ? rawReply
          : JSON.stringify(rawReply, null, 2);

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "assistant",
          text: botReply,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch (err) {
      console.error("AI Assistant error:", err);
      setError(err.message || "Could not communicate with the assistant.");
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "assistant",
          text: "I apologize, but I encountered an error communicating with the clinical model. Please verify your connection or try again shortly.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    if (window.confirm("Are you sure you want to clear this conversation?")) {
      setMessages([
        {
          id: "welcome-" + Date.now(),
          sender: "assistant",
          text: `Conversation cleared. I am ready to consult on **${
            activePatient?.fullName || "this patient"
          }**'s healthcare records.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      setError("");
    }
  };

  return (
    <div className="page-container" style={{ minHeight: "85vh", padding: "30px 0 60px" }}>
      <div className="container" style={{ maxWidth: "1140px" }}>
        {/* TOP TITLE & PATIENT CONTEXT BAR */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
            marginBottom: "20px",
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
                marginBottom: "6px",
              }}
            >
              <span>Clinical AI Intelligence</span>
            </div>
            <h1
              style={{
                fontSize: "26px",
                fontWeight: 800,
                color: "var(--color-text)",
                margin: 0,
                letterSpacing: "-0.4px",
              }}
            >
              AI Healthcare Assistant
            </h1>
          </div>

          {/* ACTIVE PATIENT SELECTOR & RESET */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            {members && members.length > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--color-text-secondary)" }}>
                  Consulting for:
                </span>
                <select
                  className="form-select form-select-sm"
                  value={activePatientId || ""}
                  onChange={(e) => switchActivePatient(e.target.value)}
                  style={{
                    fontWeight: 600,
                    fontSize: "13px",
                    borderRadius: "8px",
                    padding: "6px 28px 6px 12px",
                    border: "1px solid var(--color-border)",
                    minWidth: "170px",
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

            <button
              onClick={handleClearChat}
              className="btn btn-outline-secondary btn-sm"
              style={{ fontSize: "12px", fontWeight: 600, borderRadius: "8px", padding: "6px 14px" }}
              title="Reset conversation"
            >
              Clear Chat
            </button>
          </div>
        </div>

        {/* ACTIVE PATIENT MEMORY BANNER */}
        {activePatient && (
          <div
            style={{
              padding: "12px 18px",
              borderRadius: "10px",
              backgroundColor: "var(--color-bg-subtle)",
              border: "1px solid var(--color-border)",
              marginBottom: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "12px",
              color: "var(--color-text-secondary)",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: "var(--color-success)",
                }}
              />
              <strong>Active Patient Context:</strong>
              <span>
                {activePatient.fullName} ({activePatient.relationship}, {activePatient.gender}
                {activePatient.age ? `, ${activePatient.age} yrs` : ""})
              </span>
              {activePatient.bloodGroup && <span>• Blood: {activePatient.bloodGroup}</span>}
              {activePatient.bmi && <span>• BMI: {activePatient.bmi}</span>}
            </div>

            {activePatient.allergies && activePatient.allergies.length > 0 && (
              <span style={{ color: "var(--color-danger)", fontWeight: 600 }}>
                Allergies: {activePatient.allergies.join(", ")}
              </span>
            )}
          </div>
        )}

        {/* CHAT INTERFACE CONTAINER */}
        <div
          className="card"
          style={{
            height: "640px",
            borderRadius: "16px",
            backgroundColor: "var(--color-bg)",
            border: "1px solid var(--color-border)",
            boxShadow: "0 4px 20px rgba(10, 37, 64, 0.05)",
            display: "grid",
            gridTemplateColumns: "280px 1fr",
            overflow: "hidden",
          }}
        >
          {/* SIDEBAR: SUGGESTIONS & MEDICAL NOTES */}
          <div
            style={{
              borderRight: "1px solid var(--color-border)",
              backgroundColor: "var(--color-bg-subtle)",
              display: "flex",
              flexDirection: "column",
            }}
            className="d-none d-md-flex"
          >
            <div style={{ padding: "16px", borderBottom: "1px solid var(--color-border)" }}>
              <button
                onClick={handleClearChat}
                className="btn btn-primary btn-sm w-100"
                style={{ fontWeight: 600, fontSize: "12px", borderRadius: "8px" }}
              >
                + New Consultation
              </button>
            </div>

            <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "var(--color-text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  display: "block",
                  marginBottom: "12px",
                }}
              >
                Suggested Inquiries
              </span>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {SUGGESTIONS.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(item)}
                    disabled={loading}
                    style={{
                      textAlign: "left",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid var(--color-border)",
                      backgroundColor: "var(--color-bg)",
                      color: "var(--color-text)",
                      fontSize: "12px",
                      lineHeight: "1.4",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                padding: "14px 16px",
                borderTop: "1px solid var(--color-border)",
                fontSize: "11px",
                color: "var(--color-text-muted)",
                lineHeight: "1.4",
              }}
            >
              <strong>Clinical Guardrails:</strong> AI output is for educational reference only. In acute medical
              emergencies, dial local emergency services immediately.
            </div>
          </div>

          {/* MAIN CHAT AREA */}
          <div style={{ display: "flex", flexDirection: "column", height: "100%", backgroundColor: "var(--color-bg)" }}>
            {/* MESSAGES FEED */}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
              }}
            >
              {messages.map((msg) => {
                const isUser = msg.sender === "user";
                return (
                  <div
                    key={msg.id}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: isUser ? "flex-end" : "flex-start",
                      width: "100%",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                        maxWidth: "85%",
                        flexDirection: isUser ? "row-reverse" : "row",
                      }}
                    >
                      <div
                        style={{
                          width: "32px",
                          height: "32px",
                          borderRadius: "50%",
                          backgroundColor: isUser ? "var(--color-primary, #0A2540)" : "var(--color-primary-subtle, #EFF6FF)",
                          color: isUser ? "#FFFFFF" : "var(--color-primary, #0A2540)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "12px",
                          fontWeight: 700,
                          flexShrink: 0,
                          marginTop: "2px",
                        }}
                      >
                        {isUser ? "You" : "AI"}
                      </div>

                      <div
                        style={{
                          padding: "12px 16px",
                          borderRadius: isUser ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                          backgroundColor: isUser ? "var(--color-primary, #0A2540)" : "var(--color-bg-subtle, #F8FAFC)",
                          color: isUser ? "#FFFFFF" : "var(--color-text, #0F172A)",
                          border: isUser ? "none" : "1px solid var(--color-border, #E2E8F0)",
                          fontSize: "14px",
                          lineHeight: "1.6",
                          boxShadow: "0 1px 4px rgba(10, 37, 64, 0.04)",
                          wordBreak: "break-word",
                        }}
                      >
                        {isUser ? (
                          msg.text
                        ) : (
                          <div className="markdown-content">
                            <ReactMarkdown>{msg.text}</ReactMarkdown>
                          </div>
                        )}
                      </div>
                    </div>

                    <span
                      style={{
                        fontSize: "10px",
                        color: "var(--color-text-muted)",
                        marginTop: "4px",
                        marginRight: isUser ? "42px" : "0",
                        marginLeft: isUser ? "0" : "42px",
                      }}
                    >
                      {msg.timestamp}
                    </span>
                  </div>
                );
              })}

              {loading && (
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "50%",
                      backgroundColor: "var(--color-primary-subtle)",
                      color: "var(--color-primary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    AI
                  </div>
                  <div
                    style={{
                      padding: "10px 16px",
                      borderRadius: "14px 14px 14px 2px",
                      backgroundColor: "var(--color-bg-subtle)",
                      border: "1px solid var(--color-border)",
                      fontSize: "13px",
                      color: "var(--color-text-secondary)",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span className="spinner-border spinner-border-sm text-primary" role="status" />
                    <span>Analyzing clinical context and preparing medical response...</span>
                  </div>
                </div>
              )}

              {error && (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    backgroundColor: "var(--color-danger-subtle)",
                    color: "var(--color-danger)",
                    fontSize: "12px",
                    alignSelf: "center",
                  }}
                >
                  {error}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* INPUT BAR */}
            <div
              style={{
                padding: "16px 20px",
                borderTop: "1px solid var(--color-border)",
                backgroundColor: "var(--color-bg)",
              }}
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                style={{ display: "flex", gap: "10px", alignItems: "center" }}
              >
                <input
                  type="text"
                  className="form-control"
                  placeholder={`Ask regarding ${activePatient?.fullName || "patient"}'s symptoms, reports, or medications...`}
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  disabled={loading}
                  style={{
                    padding: "10px 16px",
                    fontSize: "13px",
                    borderRadius: "10px",
                    border: "1px solid var(--color-border)",
                  }}
                />
                <button
                  type="submit"
                  disabled={loading || !inputMessage.trim()}
                  className="btn btn-primary"
                  style={{
                    padding: "10px 20px",
                    fontSize: "13px",
                    fontWeight: 600,
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    whiteSpace: "nowrap",
                  }}
                >
                  {loading ? (
                    "Analyzing..."
                  ) : (
                    <>
                      <span>Send</span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="22" y1="2" x2="11" y2="13" />
                        <polygon points="22 2 15 22 11 13 2 9 22 2" />
                      </svg>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
