import React, { useState } from "react";
import { usePatient } from "../context/PatientContext";

const INITIAL_FORM = {
  fullName: "",
  relationship: "Child",
  dateOfBirth: "",
  gender: "Other",
  bloodGroup: "Unknown",
  heightCm: "",
  weightKg: "",
  allergies: "",
  chronicConditions: "",
  emergencyContact: {
    name: "",
    relationship: "",
    phone: "",
  },
  notes: "",
};

function calculateAgeFromDob(dob) {
  if (!dob) return "";
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : "";
}

function calculateBmi(heightCm, weightKg) {
  const h = parseFloat(heightCm);
  const w = parseFloat(weightKg);
  if (!h || !w || h <= 0 || w <= 0) return null;
  const bmi = +(w / ((h / 100) * (h / 100))).toFixed(1);
  let category = "Normal";
  let color = "var(--color-success)";
  let bg = "var(--color-success-subtle)";
  if (bmi < 18.5) {
    category = "Underweight";
    color = "var(--color-accent)";
    bg = "var(--color-accent-subtle)";
  } else if (bmi >= 25 && bmi < 30) {
    category = "Overweight";
    color = "var(--color-warning)";
    bg = "var(--color-warning-subtle)";
  } else if (bmi >= 30) {
    category = "Obese";
    color = "var(--color-danger)";
    bg = "var(--color-danger-subtle)";
  }
  return { bmi, category, color, bg };
}

export default function FamilyMembers() {
  const {
    family,
    members,
    activePatientId,
    switchActivePatient,
    addMember,
    updateMember,
    deleteMember,
    loading,
    error,
  } = usePatient();

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const openAddModal = () => {
    setEditingId(null);
    setFormData(INITIAL_FORM);
    setFormError("");
    setShowModal(true);
  };

  const openEditModal = (member) => {
    setEditingId(member._id);
    setFormData({
      fullName: member.fullName || "",
      relationship: member.relationship || "Other",
      dateOfBirth: member.dateOfBirth ? member.dateOfBirth.split("T")[0] : "",
      gender: member.gender || "Other",
      bloodGroup: member.bloodGroup || "Unknown",
      heightCm: member.heightCm || "",
      weightKg: member.weightKg || "",
      allergies: Array.isArray(member.allergies) ? member.allergies.join(", ") : "",
      chronicConditions: Array.isArray(member.chronicConditions)
        ? member.chronicConditions.join(", ")
        : "",
      emergencyContact: {
        name: member.emergencyContact?.name || "",
        relationship: member.emergencyContact?.relationship || "",
        phone: member.emergencyContact?.phone || "",
      },
      notes: member.notes || "",
    });
    setFormError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith("emergency_")) {
      const field = name.replace("emergency_", "");
      setFormData((prev) => ({
        ...prev,
        emergencyContact: {
          ...prev.emergencyContact,
          [field]: value,
        },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setActionLoading(true);

    try {
      const payload = {
        fullName: formData.fullName.trim(),
        relationship: formData.relationship,
        dateOfBirth: formData.dateOfBirth || null,
        gender: formData.gender,
        bloodGroup: formData.bloodGroup,
        heightCm: formData.heightCm ? parseFloat(formData.heightCm) : undefined,
        weightKg: formData.weightKg ? parseFloat(formData.weightKg) : undefined,
        allergies: formData.allergies
          ? formData.allergies.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        chronicConditions: formData.chronicConditions
          ? formData.chronicConditions.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        emergencyContact: formData.emergencyContact,
        notes: formData.notes.trim(),
      };

      if (!payload.fullName) {
        setFormError("Full name is required.");
        setActionLoading(false);
        return;
      }

      if (editingId) {
        await updateMember(editingId, payload);
      } else {
        await addMember(payload);
      }
      closeModal();
    } catch (err) {
      setFormError(err?.response?.data?.message || err.message || "Failed to save member profile.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id) => {
    setActionLoading(true);
    try {
      await deleteMember(id);
      setDeleteConfirmId(null);
    } catch (err) {
      alert(err?.response?.data?.message || err.message || "Failed to remove member.");
    } finally {
      setActionLoading(false);
    }
  };

  const liveAge = calculateAgeFromDob(formData.dateOfBirth);
  const liveBmi = calculateBmi(formData.heightCm, formData.weightKg);

  return (
    <div className="page-container" style={{ minHeight: "85vh", padding: "36px 0 60px" }}>
      <div className="container" style={{ maxWidth: "1140px" }}>
        {/* HEADER SECTION */}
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
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span>{family?.familyName || "Family Management"}</span>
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
              Family Patient Profiles
            </h1>
            <p style={{ color: "var(--color-text-secondary)", fontSize: "14px", margin: "6px 0 0" }}>
              Manage personalized healthcare records and clinical histories for each family member independently.
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="btn btn-primary"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 20px",
              fontWeight: 600,
              fontSize: "14px",
              borderRadius: "8px",
              boxShadow: "0 2px 8px rgba(37, 99, 235, 0.25)",
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Add Family Member</span>
          </button>
        </div>

        {/* ERROR NOTICE */}
        {error && (
          <div
            style={{
              padding: "14px 18px",
              borderRadius: "8px",
              backgroundColor: "var(--color-danger-subtle)",
              color: "var(--color-danger)",
              marginBottom: "24px",
              fontSize: "14px",
              border: "1px solid rgba(220, 38, 38, 0.2)",
            }}
          >
            {error}
          </div>
        )}

        {/* LOADING SKELETON */}
        {loading && members.length === 0 && (
          <div style={{ textAlign: "center", padding: "60px 0" }}>
            <div
              className="spinner-border text-primary"
              role="status"
              style={{ width: "3rem", height: "3rem", borderWidth: "3px" }}
            >
              <span className="visually-hidden">Loading profiles...</span>
            </div>
            <p style={{ marginTop: "16px", color: "var(--color-text-secondary)", fontSize: "14px" }}>
              Loading family profiles...
            </p>
          </div>
        )}

        {/* MEMBER CARDS GRID */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
            gap: "24px",
          }}
        >
          {members.map((member) => {
            const isActive = member._id === activePatientId;
            const bmiInfo = calculateBmi(member.heightCm, member.weightKg);

            return (
              <div
                key={member._id}
                className="card"
                style={{
                  border: isActive
                    ? "2px solid var(--color-primary)"
                    : "1px solid var(--color-border)",
                  borderRadius: "14px",
                  backgroundColor: "var(--color-bg)",
                  boxShadow: isActive
                    ? "0 8px 24px rgba(37, 99, 235, 0.12)"
                    : "0 2px 8px rgba(10, 37, 64, 0.04)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  position: "relative",
                  transition: "all 0.2s ease-in-out",
                }}
              >
                {/* ACTIVE PATIENT BADGE */}
                {isActive && (
                  <div
                    style={{
                      position: "absolute",
                      top: "16px",
                      right: "16px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "4px 10px",
                      borderRadius: "12px",
                      backgroundColor: "var(--color-primary)",
                      color: "#FFFFFF",
                      fontSize: "11px",
                      fontWeight: 700,
                      letterSpacing: "0.5px",
                      textTransform: "uppercase",
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>Active Profile</span>
                  </div>
                )}

                {/* PROFILE HEADER */}
                <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "18px" }}>
                  <div
                    style={{
                      width: "56px",
                      height: "56px",
                      borderRadius: "14px",
                      backgroundColor: isActive
                        ? "var(--color-primary-subtle)"
                        : "var(--color-bg-subtle)",
                      color: isActive ? "var(--color-primary)" : "var(--color-secondary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      fontSize: "20px",
                      border: "1px solid var(--color-border)",
                      flexShrink: 0,
                    }}
                  >
                    {member.fullName?.slice(0, 2).toUpperCase() || "PT"}
                  </div>
                  <div>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: "18px",
                        fontWeight: 700,
                        color: "var(--color-text)",
                        letterSpacing: "-0.2px",
                      }}
                    >
                      {member.fullName}
                    </h3>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: "6px",
                          backgroundColor: member.isSelf
                            ? "var(--color-primary-subtle)"
                            : "var(--color-bg-subtle)",
                          color: member.isSelf
                            ? "var(--color-primary)"
                            : "var(--color-text-secondary)",
                        }}
                      >
                        {member.relationship} {member.isSelf && "(Self)"}
                      </span>
                      <span style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>
                        {member.gender}
                        {member.age ? `, ${member.age} yrs` : ""}
                      </span>
                    </div>
                  </div>
                </div>

                {/* VITALS SUMMARY STRIP */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: "8px",
                    padding: "12px",
                    borderRadius: "10px",
                    backgroundColor: "var(--color-bg-subtle)",
                    marginBottom: "16px",
                    textAlign: "center",
                  }}
                >
                  <div>
                    <span style={{ fontSize: "11px", color: "var(--color-text-muted)", display: "block" }}>
                      Blood
                    </span>
                    <strong style={{ fontSize: "13px", color: "var(--color-text)" }}>
                      {member.bloodGroup || "—"}
                    </strong>
                  </div>
                  <div>
                    <span style={{ fontSize: "11px", color: "var(--color-text-muted)", display: "block" }}>
                      Height
                    </span>
                    <strong style={{ fontSize: "13px", color: "var(--color-text)" }}>
                      {member.heightCm ? `${member.heightCm} cm` : "—"}
                    </strong>
                  </div>
                  <div>
                    <span style={{ fontSize: "11px", color: "var(--color-text-muted)", display: "block" }}>
                      Weight / BMI
                    </span>
                    <strong style={{ fontSize: "13px", color: "var(--color-text)" }}>
                      {member.weightKg ? `${member.weightKg} kg` : "—"}
                    </strong>
                  </div>
                </div>

                {/* BMI BADGE */}
                {bmiInfo && (
                  <div style={{ marginBottom: "14px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>BMI:</span>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: "6px",
                        color: bmiInfo.color,
                        backgroundColor: bmiInfo.bg,
                      }}
                    >
                      {bmiInfo.bmi} ({bmiInfo.category})
                    </span>
                  </div>
                )}

                {/* CHRONIC CONDITIONS & ALLERGIES */}
                <div style={{ flex: 1, marginBottom: "18px" }}>
                  {member.chronicConditions && member.chronicConditions.length > 0 && (
                    <div style={{ marginBottom: "8px" }}>
                      <span style={{ fontSize: "11px", color: "var(--color-text-muted)", fontWeight: 600 }}>
                        CONDITIONS:
                      </span>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "4px" }}>
                        {member.chronicConditions.map((cond, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: "11px",
                              padding: "2px 8px",
                              borderRadius: "4px",
                              backgroundColor: "rgba(234, 88, 12, 0.1)",
                              color: "#EA580C",
                              fontWeight: 500,
                            }}
                          >
                            {cond}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {member.allergies && member.allergies.length > 0 && (
                    <div>
                      <span style={{ fontSize: "11px", color: "var(--color-text-muted)", fontWeight: 600 }}>
                        ALLERGIES:
                      </span>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "4px" }}>
                        {member.allergies.map((alg, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: "11px",
                              padding: "2px 8px",
                              borderRadius: "4px",
                              backgroundColor: "var(--color-danger-subtle)",
                              color: "var(--color-danger)",
                              fontWeight: 500,
                            }}
                          >
                            {alg}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* CARD ACTIONS */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    paddingTop: "16px",
                    borderTop: "1px solid var(--color-border)",
                  }}
                >
                  {!isActive ? (
                    <button
                      onClick={() => switchActivePatient(member._id)}
                      className="btn btn-outline-primary"
                      style={{
                        flex: 1,
                        fontSize: "12px",
                        fontWeight: 600,
                        padding: "7px 12px",
                        borderRadius: "6px",
                      }}
                    >
                      Select Patient
                    </button>
                  ) : (
                    <div
                      style={{
                        flex: 1,
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "var(--color-primary)",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <span
                        style={{
                          width: "8px",
                          height: "8px",
                          borderRadius: "50%",
                          backgroundColor: "var(--color-success)",
                        }}
                      />
                      Active Session
                    </div>
                  )}

                  <button
                    onClick={() => openEditModal(member)}
                    title="Edit Profile"
                    className="btn btn-light"
                    style={{
                      padding: "7px 12px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      color: "var(--color-text-secondary)",
                    }}
                  >
                    Edit
                  </button>

                  {!member.isSelf && (
                    <button
                      onClick={() => setDeleteConfirmId(member._id)}
                      title="Remove Member"
                      className="btn btn-light"
                      style={{
                        padding: "7px 10px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        color: "var(--color-danger)",
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* MODAL FORM FOR ADD / EDIT */}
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
              {/* MODAL HEADER */}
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
                  {editingId ? "Edit Family Member Profile" : "Add New Family Member"}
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
                {/* FULL NAME & RELATIONSHIP */}
                <div className="row g-3 mb-3">
                  <div className="col-md-7">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleFormChange}
                      required
                      placeholder="e.g. Jane Doe"
                    />
                  </div>
                  <div className="col-md-5">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Relationship *
                    </label>
                    <select
                      className="form-select"
                      name="relationship"
                      value={formData.relationship}
                      onChange={handleFormChange}
                    >
                      <option value="Self">Self</option>
                      <option value="Spouse">Spouse</option>
                      <option value="Child">Child</option>
                      <option value="Parent">Parent</option>
                      <option value="Sibling">Sibling</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                {/* DOB & GENDER */}
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Date of Birth {liveAge !== "" && `(Age: ${liveAge} yrs)`}
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      name="dateOfBirth"
                      value={formData.dateOfBirth}
                      onChange={handleFormChange}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Gender
                    </label>
                    <select
                      className="form-select"
                      name="gender"
                      value={formData.gender}
                      onChange={handleFormChange}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                {/* BLOOD GROUP, HEIGHT & WEIGHT */}
                <div className="row g-3 mb-3">
                  <div className="col-md-4">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Blood Group
                    </label>
                    <select
                      className="form-select"
                      name="bloodGroup"
                      value={formData.bloodGroup}
                      onChange={handleFormChange}
                    >
                      <option value="Unknown">Unknown</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-control"
                      name="heightCm"
                      value={formData.heightCm}
                      onChange={handleFormChange}
                      placeholder="175"
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-control"
                      name="weightKg"
                      value={formData.weightKg}
                      onChange={handleFormChange}
                      placeholder="70"
                    />
                  </div>
                </div>

                {/* BMI PREVIEW STRIP */}
                {liveBmi && (
                  <div
                    style={{
                      padding: "8px 12px",
                      borderRadius: "6px",
                      backgroundColor: liveBmi.bg,
                      color: liveBmi.color,
                      fontSize: "12px",
                      fontWeight: 600,
                      marginBottom: "16px",
                    }}
                  >
                    Auto-calculated BMI: {liveBmi.bmi} kg/m² ({liveBmi.category})
                  </div>
                )}

                {/* CHRONIC CONDITIONS & ALLERGIES */}
                <div className="mb-3">
                  <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                    Chronic Conditions (comma-separated)
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    name="chronicConditions"
                    value={formData.chronicConditions}
                    onChange={handleFormChange}
                    placeholder="e.g. Asthma, Hypertension, Type 2 Diabetes"
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                    Allergies (comma-separated)
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    name="allergies"
                    value={formData.allergies}
                    onChange={handleFormChange}
                    placeholder="e.g. Penicillin, Peanuts, Pollen"
                  />
                </div>

                {/* EMERGENCY CONTACT */}
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Emergency Contact Name
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      name="emergency_name"
                      value={formData.emergencyContact.name}
                      onChange={handleFormChange}
                      placeholder="Contact person"
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                      Emergency Phone
                    </label>
                    <input
                      type="tel"
                      className="form-control"
                      name="emergency_phone"
                      value={formData.emergencyContact.phone}
                      onChange={handleFormChange}
                      placeholder="+1-555-0199"
                    />
                  </div>
                </div>

                {/* NOTES */}
                <div className="mb-4">
                  <label className="form-label" style={{ fontSize: "13px", fontWeight: 600 }}>
                    Medical Notes / Care Instructions
                  </label>
                  <textarea
                    className="form-control"
                    rows="2"
                    name="notes"
                    value={formData.notes}
                    onChange={handleFormChange}
                    placeholder="Important notes, dietary requirements, pediatric details..."
                  />
                </div>

                {/* MODAL ACTIONS */}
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
                    {actionLoading ? "Saving..." : editingId ? "Update Member" : "Create Profile"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        {deleteConfirmId && (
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
              zIndex: 1060,
              padding: "16px",
            }}
          >
            <div
              className="card"
              style={{
                width: "100%",
                maxWidth: "420px",
                backgroundColor: "var(--color-bg)",
                borderRadius: "14px",
                padding: "24px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "50%",
                  backgroundColor: "var(--color-danger-subtle)",
                  color: "var(--color-danger)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 16px",
                }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <h3 style={{ fontSize: "18px", fontWeight: 700, margin: "0 0 8px", color: "var(--color-text)" }}>
                Remove Family Member?
              </h3>
              <p style={{ fontSize: "13px", color: "var(--color-text-secondary)", marginBottom: "20px" }}>
                Are you sure you want to remove this family member? Their individual profile will be archived.
              </p>
              <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
                <button
                  onClick={() => setDeleteConfirmId(null)}
                  className="btn btn-light"
                  style={{ fontWeight: 600, fontSize: "13px" }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirmId)}
                  disabled={actionLoading}
                  className="btn btn-danger"
                  style={{ fontWeight: 600, fontSize: "13px" }}
                >
                  {actionLoading ? "Removing..." : "Confirm Delete"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
