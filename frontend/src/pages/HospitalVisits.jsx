import React, { useEffect, useState } from "react";
import { usePatient } from "../context/PatientContext";
import {
  getHospitalVisits,
  createHospitalVisit,
  updateHospitalVisit,
  deleteHospitalVisit,
} from "../services/hospitalVisitService";

const INITIAL_VISIT = {
  hospitalName: "",
  department: "General Medicine",
  doctorName: "",
  doctorContact: "",
  visitDate: new Date().toISOString().split("T")[0],
  visitType: "Consultation",
  reasonForVisit: "",
  diagnosis: "",
  treatmentPlan: "",
  followUpDate: "",
  notes: "",
};

const DEPARTMENTS = [
  "General Medicine",
  "Cardiology",
  "Orthopedics",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Ophthalmology",
  "ENT",
  "Gastroenterology",
  "Pulmonology",
  "Endocrinology",
  "Oncology",
  "Gynecology",
  "Emergency",
  "Other",
];

export default function HospitalVisits() {
  const { activePatient, activePatientId, members, switchActivePatient } = usePatient();
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_VISIT);
  const [formError, setFormError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchVisits = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getHospitalVisits(activePatientId);
      if (res.success) {
        setVisits(res.visits || []);
      }
    } catch (err) {
      console.error("Failed to load visits:", err);
      setError(err?.response?.data?.message || err.message || "Failed to load hospital visits.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisits();
  }, [activePatientId]);

  const openAddModal = () => {
    setEditingId(null);
    setFormData(INITIAL_VISIT);
    setFormError("");
    setShowModal(true);
  };

  const openEditModal = (visit) => {
    setEditingId(visit._id);
    setFormData({
      hospitalName: visit.hospitalName || "",
      department: visit.department || "General Medicine",
      doctorName: visit.doctorName || "",
      doctorContact: visit.doctorContact || "",
      visitDate: visit.visitDate ? visit.visitDate.split("T")[0] : "",
      visitType: visit.visitType || "Consultation",
      reasonForVisit: visit.reasonForVisit || "",
      diagnosis: visit.diagnosis || "",
      treatmentPlan: visit.treatmentPlan || "",
      followUpDate: visit.followUpDate ? visit.followUpDate.split("T")[0] : "",
      notes: visit.notes || "",
    });
    setFormError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
  };

  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setActionLoading(true);

    try {
      const payload = {
        patientId: activePatientId,
        hospitalName: formData.hospitalName.trim(),
        department: formData.department,
        doctorName: formData.doctorName.trim(),
        doctorContact: formData.doctorContact.trim(),
        visitDate: formData.visitDate,
        visitType: formData.visitType,
        reasonForVisit: formData.reasonForVisit.trim(),
        diagnosis: formData.diagnosis.trim(),
        treatmentPlan: formData.treatmentPlan.trim(),
        followUpDate: formData.followUpDate || null,
        notes: formData.notes.trim(),
      };

      if (!payload.hospitalName) {
        setFormError("Hospital name is required.");
        setActionLoading(false);
        return;
      }

      if (editingId) {
        await updateHospitalVisit(editingId, payload);
      } else {
        await createHospitalVisit(payload);
      }

      closeModal();
      fetchVisits();
    } catch (err) {
      setFormError(err?.response?.data?.message || err.message || "Failed to save visit record.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this hospital visit record?")) return;
    try {
      await deleteHospitalVisit(id);
      fetchVisits();
    } catch (err) {
      alert(err?.response?.data?.message || err.message || "Failed to delete visit.");
    }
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
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <span>Clinical Encounters</span>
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
              Hospital & Doctor Visits
            </h1>
            <p style={{ color: "var(--color-text-secondary)", fontSize: "14px", margin: "6px 0 0" }}>
              Log and track outpatient visits, diagnoses, physician notes, and scheduled follow-ups.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            {members && members.length > 0 && (
              <select
                className="form-select form-select-sm"
                value={activePatientId || ""}
                onChange={(e) => switchActivePatient(e.target.value)}
                style={{
                  fontWeight: 600,
                  fontSize: "13px",
                  borderRadius: "8px",
                  padding: "7px 30px 7px 12px",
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
            )}

            <button
              onClick={openAddModal}
              className="btn btn-primary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "9px 18px",
                fontWeight: 600,
                fontSize: "13px",
                borderRadius: "8px",
                boxShadow: "0 2px 8px rgba(37, 99, 235, 0.25)",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Log Visit</span>
            </button>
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
              <span className="visually-hidden">Loading visits...</span>
            </div>
          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && visits.length === 0 && (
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
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </div>
            <h3 style={{ fontSize: "18px", fontWeight: 700, margin: "0 0 8px", color: "var(--color-text)" }}>
              No hospital visits logged yet
            </h3>
            <p style={{ fontSize: "13px", color: "var(--color-text-secondary)", maxWidth: "420px", margin: "0 auto 20px" }}>
              Keep your doctor consultations, diagnoses, and follow-ups structured for{" "}
              <strong>{activePatient?.fullName || "this patient"}</strong>.
            </p>
            <button onClick={openAddModal} className="btn btn-primary btn-sm" style={{ fontWeight: 600 }}>
              Log First Visit
            </button>
          </div>
        )}

        {/* VISITS LIST */}
        {!loading && visits.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {visits.map((visit) => (
              <div
                key={visit._id}
                className="card"
                style={{
                  padding: "24px",
                  borderRadius: "14px",
                  backgroundColor: "var(--color-bg)",
                  border: "1px solid var(--color-border)",
                  boxShadow: "0 2px 8px rgba(10, 37, 64, 0.04)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "12px",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: "4px",
                          backgroundColor: "rgba(234, 88, 12, 0.1)",
                          color: "#EA580C",
                          textTransform: "uppercase",
                        }}
                      >
                        {visit.visitType}
                      </span>
                      <span style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>
                        {visit.department}
                      </span>
                    </div>
                    <h3 style={{ fontSize: "18px", fontWeight: 700, margin: "4px 0 0", color: "var(--color-text)" }}>
                      {visit.hospitalName}
                    </h3>
                    {visit.doctorName && (
                      <div style={{ fontSize: "13px", color: "var(--color-text-secondary)", marginTop: "2px" }}>
                        Attending: <strong>Dr. {visit.doctorName.replace(/^Dr\.?\s*/i, "")}</strong>
                        {visit.doctorContact && ` • ${visit.doctorContact}`}
                      </div>
                    )}
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--color-text)" }}>
                      {new Date(visit.visitDate).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </div>
                    {visit.followUpDate && (
                      <div style={{ fontSize: "11px", color: "var(--color-primary)", fontWeight: 600, marginTop: "2px" }}>
                        Follow-up:{" "}
                        {new Date(visit.followUpDate).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* CLINICAL CONTENT */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "14px",
                    padding: "14px",
                    borderRadius: "10px",
                    backgroundColor: "var(--color-bg-subtle)",
                    marginBottom: "14px",
                    fontSize: "13px",
                  }}
                >
                  {visit.reasonForVisit && (
                    <div>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-text-muted)", display: "block" }}>
                        CHIEF COMPLAINT
                      </span>
                      <span style={{ color: "var(--color-text)" }}>{visit.reasonForVisit}</span>
                    </div>
                  )}

                  {visit.diagnosis && (
                    <div>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-text-muted)", display: "block" }}>
                        DIAGNOSIS
                      </span>
                      <strong style={{ color: "var(--color-primary)" }}>{visit.diagnosis}</strong>
                    </div>
                  )}

                  {visit.treatmentPlan && (
                    <div>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-text-muted)", display: "block" }}>
                        TREATMENT & PRESCRIPTION
                      </span>
                      <span style={{ color: "var(--color-text)" }}>{visit.treatmentPlan}</span>
                    </div>
                  )}
                </div>

                {visit.notes && (
                  <p style={{ fontSize: "12px", color: "var(--color-text-secondary)", margin: "0 0 14px", lineHeight: "1.5" }}>
                    <em>Notes: {visit.notes}</em>
                  </p>
                )}

                {/* ACTIONS */}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                  <button
                    onClick={() => openEditModal(visit)}
                    className="btn btn-light btn-sm"
                    style={{ fontSize: "12px", fontWeight: 600 }}
                  >
                    Edit Record
                  </button>
                  <button
                    onClick={() => handleDelete(visit._id)}
                    className="btn btn-outline-danger btn-sm"
                    style={{ fontSize: "12px", fontWeight: 600 }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* MODAL FORM */}
        {showModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(10, 37, 64, 0.45)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1050,
              padding: "16px",
            }}
          >
            <div
              className="card"
              style={{
                width: "100%",
                maxWidth: "600px",
                maxHeight: "90vh",
                overflowY: "auto",
                backgroundColor: "var(--color-bg)",
                borderRadius: "16px",
                boxShadow: "0 20px 40px rgba(10, 37, 64, 0.2)",
                padding: "28px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "20px",
                  paddingBottom: "12px",
                  borderBottom: "1px solid var(--color-border)",
                }}
              >
                <h2 style={{ fontSize: "20px", fontWeight: 700, margin: 0, color: "var(--color-text)" }}>
                  {editingId ? "Edit Hospital Visit Record" : "Log Doctor / Hospital Visit"}
                </h2>
                <button
                  onClick={closeModal}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--color-text-muted)",
                    padding: "4px",
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              {formError && (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: "6px",
                    backgroundColor: "var(--color-danger-subtle)",
                    color: "var(--color-danger)",
                    marginBottom: "16px",
                    fontSize: "13px",
                  }}
                >
                  {formError}
                </div>
              )}

              <form onSubmit={handleFormSubmit}>
                <div className="row g-3 mb-3">
                  <div className="col-md-7">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Hospital / Clinic Name *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      name="hospitalName"
                      value={formData.hospitalName}
                      onChange={handleFormChange}
                      required
                      placeholder="e.g. City General Hospital"
                    />
                  </div>
                  <div className="col-md-5">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Department
                    </label>
                    <select
                      className="form-select"
                      name="department"
                      value={formData.department}
                      onChange={handleFormChange}
                    >
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-md-7">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Doctor's Name
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      name="doctorName"
                      value={formData.doctorName}
                      onChange={handleFormChange}
                      placeholder="e.g. Dr. Sarah Jenkins"
                    />
                  </div>
                  <div className="col-md-5">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Contact / Phone
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      name="doctorContact"
                      value={formData.doctorContact}
                      onChange={handleFormChange}
                      placeholder="+1-555-0144"
                    />
                  </div>
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Visit Date *
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      name="visitDate"
                      value={formData.visitDate}
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Visit Type
                    </label>
                    <select
                      className="form-select"
                      name="visitType"
                      value={formData.visitType}
                      onChange={handleFormChange}
                    >
                      <option value="Consultation">Consultation</option>
                      <option value="Follow-up">Follow-up</option>
                      <option value="Routine Checkup">Routine Checkup</option>
                      <option value="Emergency">Emergency</option>
                      <option value="Surgery">Surgery</option>
                    </select>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                    Reason for Visit / Chief Complaint
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    name="reasonForVisit"
                    value={formData.reasonForVisit}
                    onChange={handleFormChange}
                    placeholder="e.g. Persistent joint pain and fever"
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                    Diagnosis
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    name="diagnosis"
                    value={formData.diagnosis}
                    onChange={handleFormChange}
                    placeholder="e.g. Mild Osteoarthritis in right knee"
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                    Treatment Plan & Prescribed Medications
                  </label>
                  <textarea
                    className="form-control"
                    rows="2"
                    name="treatmentPlan"
                    value={formData.treatmentPlan}
                    onChange={handleFormChange}
                    placeholder="e.g. Rest, Ibuprofen 400mg twice daily for 5 days, physical therapy"
                  />
                </div>

                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Follow-up Date (optional)
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      name="followUpDate"
                      value={formData.followUpDate}
                      onChange={handleFormChange}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Clinical Notes
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      name="notes"
                      value={formData.notes}
                      onChange={handleFormChange}
                      placeholder="Doctor advice, follow-up labs..."
                    />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="btn btn-light"
                    style={{ fontWeight: 600, fontSize: "13px" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="btn btn-primary"
                    style={{ fontWeight: 600, fontSize: "13px", minWidth: "120px" }}
                  >
                    {actionLoading ? "Saving..." : editingId ? "Update Record" : "Save Visit"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
