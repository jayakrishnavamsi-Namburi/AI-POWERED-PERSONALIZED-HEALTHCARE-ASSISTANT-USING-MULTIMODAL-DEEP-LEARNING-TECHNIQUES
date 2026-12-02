import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const DEFAULT_REMINDERS = [
  {
    id: "1",
    title: "Amoxicillin 500mg (Post-Meal)",
    type: "Medication",
    date: new Date().toISOString().split("T")[0],
    time: "13:00",
    frequency: "Daily (3x)",
    completed: false,
    notes: "Take with full glass of water after lunch."
  },
  {
    id: "2",
    title: "Follow-up Orthopedic Consultation",
    type: "Appointment",
    date: new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0],
    time: "10:30",
    frequency: "One-time",
    completed: false,
    notes: "Bring previous knee X-Ray scan files."
  },
  {
    id: "3",
    title: "Fasting Blood Glucose & Lipid Panel",
    type: "Checkup",
    date: new Date(Date.now() + 86400000 * 7).toISOString().split("T")[0],
    time: "08:00",
    frequency: "One-time",
    completed: false,
    notes: "12-hour fasting required prior to specimen collection."
  }
];

function Reminders() {
  const [reminders, setReminders] = useState(() => {
    try {
      const saved = localStorage.getItem("healthai_reminders");
      return saved ? JSON.parse(saved) : DEFAULT_REMINDERS;
    } catch {
      return DEFAULT_REMINDERS;
    }
  });

  const [filter, setFilter] = useState("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({
    title: "",
    type: "Medication",
    date: new Date().toISOString().split("T")[0],
    time: "09:00",
    frequency: "Daily",
    notes: ""
  });
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("healthai_reminders", JSON.stringify(reminders));
    } catch {
      // ignore
    }
  }, [reminders]);

  const toggleComplete = (id) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
    );
  };

  const deleteReminder = (id) => {
    if (window.confirm("Remove this reminder?")) {
      setReminders((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;

    const newReminder = {
      id: Date.now().toString(),
      ...form,
      completed: false
    };

    setReminders((prev) => [newReminder, ...prev]);
    setShowAddModal(false);
    setForm({
      title: "",
      type: "Medication",
      date: new Date().toISOString().split("T")[0],
      time: "09:00",
      frequency: "Daily",
      notes: ""
    });
    setSuccessMessage("Reminder successfully scheduled!");
    setTimeout(() => setSuccessMessage(""), 3500);
  };

  const filtered = reminders.filter((r) => {
    if (filter === "All") return true;
    return r.type === filter;
  });

  const activeCount = reminders.filter((r) => !r.completed).length;

  return (
    <div className="page-container" style={{ backgroundColor: "var(--color-bg-subtle)", padding: "32px 0 60px 0" }}>
      <div className="site-container" style={{ maxWidth: "1000px" }}>
        {/* HEADER */}
        <div style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
          marginBottom: "28px",
          paddingBottom: "24px",
          borderBottom: "1px solid var(--color-border)"
        }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
              <div style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                backgroundColor: "var(--color-navy)",
                color: "var(--color-white)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.1rem"
              }}>
                ⏰
              </div>
              <h1 style={{ fontSize: "1.75rem", fontWeight: "700", color: "var(--color-navy)", margin: 0 }}>
                Medication & Appointment Reminders
              </h1>
            </div>
            <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", margin: 0 }}>
              Track medicine dosages, diagnostic appointments, and follow-up schedules.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span className="health-badge health-badge-teal">
              {activeCount} Pending Tasks
            </span>
            <button
              onClick={() => setShowAddModal(true)}
              className="health-btn health-btn-primary health-btn-sm"
            >
              + Add Reminder
            </button>
          </div>
        </div>

        {successMessage && (
          <div className="health-alert health-alert-success">
            <span>✓</span>
            <span>{successMessage}</span>
          </div>
        )}

        {/* FILTER BAR */}
        <div style={{ display: "flex", gap: "8px", marginBottom: "24px", flexWrap: "wrap" }}>
          {["All", "Medication", "Appointment", "Checkup"].map((category) => (
            <button
              key={category}
              onClick={() => setFilter(category)}
              className={`health-btn health-btn-sm ${filter === category ? "health-btn-primary" : "health-btn-outline"}`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* REMINDERS LIST */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {filtered.length > 0 ? (
            filtered.map((item) => (
              <div
                key={item.id}
                className="health-card"
                style={{
                  padding: "20px 24px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  opacity: item.completed ? 0.6 : 1,
                  backgroundColor: item.completed ? "var(--color-bg-subtle)" : "var(--color-white)"
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: "16px", flex: 1 }}>
                  <button
                    onClick={() => toggleComplete(item.id)}
                    style={{
                      width: "24px",
                      height: "24px",
                      borderRadius: "6px",
                      border: `2px solid ${item.completed ? "var(--color-teal)" : "var(--color-border)"}`,
                      backgroundColor: item.completed ? "var(--color-teal)" : "transparent",
                      color: "white",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      marginTop: "2px",
                      flexShrink: 0
                    }}
                    title={item.completed ? "Mark incomplete" : "Mark complete"}
                  >
                    {item.completed && "✓"}
                  </button>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
                      <h3 style={{
                        fontSize: "1rem",
                        fontWeight: "600",
                        color: "var(--color-navy)",
                        textDecoration: item.completed ? "line-through" : "none",
                        margin: 0
                      }}>
                        {item.title}
                      </h3>
                      <span className={`health-badge ${
                        item.type === "Medication" ? "health-badge-medical" :
                        item.type === "Appointment" ? "health-badge-teal" : "health-badge-gray"
                      }`}>
                        {item.type}
                      </span>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "14px", fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>
                      <span>📅 {item.date}</span>
                      <span>🕒 {item.time}</span>
                      <span>🔁 {item.frequency}</span>
                    </div>

                    {item.notes && (
                      <p style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", marginTop: "6px", margin: 0 }}>
                        {item.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginLeft: "16px" }}>
                  <button
                    onClick={() => deleteReminder(item.id)}
                    className="health-btn health-btn-ghost health-btn-sm"
                    style={{ color: "var(--color-danger)" }}
                    title="Delete reminder"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="health-card" style={{ padding: "48px 24px", textAlign: "center" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: "12px" }}>⏰</div>
              <h3 style={{ fontSize: "1.1rem", fontWeight: "600", color: "var(--color-navy)", marginBottom: "6px" }}>
                No Reminders in this Category
              </h3>
              <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", marginBottom: "20px" }}>
                Add your prescriptions, doctor appointments, or diagnostic schedules to stay on top of recovery.
              </p>
              <button
                onClick={() => setShowAddModal(true)}
                className="health-btn health-btn-primary health-btn-sm"
              >
                + Create New Reminder
              </button>
            </div>
          )}
        </div>

        {/* MODAL / NEW REMINDER FORM */}
        {showAddModal && (
          <div style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(10, 37, 64, 0.45)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1100,
            padding: "16px"
          }}>
            <div className="health-card" style={{ width: "100%", maxWidth: "480px", boxShadow: "var(--shadow-lg)" }}>
              <div className="health-card-header">
                <h3 style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--color-navy)", margin: 0 }}>
                  Add Healthcare Reminder
                </h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  style={{ background: "none", border: "none", fontSize: "1.2rem", cursor: "pointer", color: "var(--color-text-muted)" }}
                >
                  ✕
                </button>
              </div>

              <div className="health-card-body">
                <form onSubmit={handleCreate}>
                  <div className="health-form-group">
                    <label className="health-label">Title / Reminder Name</label>
                    <input
                      type="text"
                      className="health-input"
                      placeholder="e.g. Paracetamol 650mg or Doctor Visit"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div className="health-form-group">
                      <label className="health-label">Type</label>
                      <select
                        className="health-select"
                        value={form.type}
                        onChange={(e) => setForm({ ...form, type: e.target.value })}
                      >
                        <option value="Medication">Medication</option>
                        <option value="Appointment">Appointment</option>
                        <option value="Checkup">Checkup</option>
                      </select>
                    </div>

                    <div className="health-form-group">
                      <label className="health-label">Frequency</label>
                      <select
                        className="health-select"
                        value={form.frequency}
                        onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                      >
                        <option value="Daily">Daily</option>
                        <option value="Daily (2x)">Daily (2x)</option>
                        <option value="Daily (3x)">Daily (3x)</option>
                        <option value="Weekly">Weekly</option>
                        <option value="One-time">One-time</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div className="health-form-group">
                      <label className="health-label">Date</label>
                      <input
                        type="date"
                        className="health-input"
                        value={form.date}
                        onChange={(e) => setForm({ ...form, date: e.target.value })}
                        required
                      />
                    </div>

                    <div className="health-form-group">
                      <label className="health-label">Time</label>
                      <input
                        type="time"
                        className="health-input"
                        value={form.time}
                        onChange={(e) => setForm({ ...form, time: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="health-form-group">
                    <label className="health-label">Clinical Notes (Optional)</label>
                    <textarea
                      className="health-textarea"
                      placeholder="Instructions, post-meal requirements, clinic address..."
                      rows="2"
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    />
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "16px" }}>
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="health-btn health-btn-outline health-btn-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="health-btn health-btn-primary health-btn-sm"
                    >
                      Schedule Reminder
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Reminders;
