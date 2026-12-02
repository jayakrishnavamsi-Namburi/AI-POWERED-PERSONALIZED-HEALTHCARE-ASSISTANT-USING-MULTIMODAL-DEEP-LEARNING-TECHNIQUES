import React, { useEffect, useState } from "react";
import DashboardSidebar from "../components/DashboardSidebar";
import MedicalUploader from "../components/MedicalUploader";
import { usePatient } from "../context/PatientContext";
import {
  getPrescriptions,
  analyzePrescription,
  getPrescription,
  deletePrescription,
} from "../services/prescriptionService";

export default function Prescriptions() {
  const { activePatient, members, selectPatient } = usePatient();

  const [prescriptions, setPrescriptions] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [activePrescription, setActivePrescription] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [doctorName, setDoctorName] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadPatientPrescriptions = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await getPrescriptions(activePatient?._id);
      if (res?.success) {
        setPrescriptions(res.prescriptions || res.data || []);
      } else {
        setPrescriptions([]);
      }
    } catch (err) {
      console.error("Failed to load prescriptions:", err);
      setError("Unable to load prescriptions. Please check connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatientPrescriptions();
  }, [activePatient?._id]);

  const handleUploadPrescription = async (fileToUpload) => {
    const file = fileToUpload || selectedFile;
    if (!file) {
      setError("Please select a prescription document or image first.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      const res = await analyzePrescription({
        file,
        doctorName,
        hospitalName,
        patientId: activePatient?._id,
      });

      if (res?.success) {
        setSuccess(`Successfully extracted prescription "${file.name}".`);
        setSelectedFile(null);
        setDoctorName("");
        setHospitalName("");

        const createdPrescription = res.prescription || res.data;
        if (createdPrescription) {
          setActivePrescription(createdPrescription);
        }

        await loadPatientPrescriptions();

        const createdId = createdPrescription?._id || createdPrescription?.id || res.id;
        if (createdId) {
          viewPrescriptionDetails(createdId);
        }
      }
    } catch (err) {
      console.error("Prescription upload error:", err);
      setError(err?.response?.data?.message || err.message || "Failed to analyze prescription.");
    } finally {
      setUploading(false);
    }
  };

  const viewPrescriptionDetails = async (id) => {
    try {
      setLoadingDetail(true);
      const res = await getPrescription(id);
      if (res?.success && (res.prescription || res.data)) {
        setActivePrescription(res.prescription || res.data);
      }
    } catch (err) {
      console.error("Failed to get prescription detail:", err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this prescription?")) return;
    try {
      await deletePrescription(id);
      setPrescriptions((prev) => prev.filter((p) => p._id !== id));
      if (activePrescription?._id === id) {
        setActivePrescription(null);
      }
      setSuccess("Prescription deleted successfully.");
    } catch (err) {
      setError("Failed to delete prescription.");
    }
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", backgroundColor: "#F8FAFC" }}>
      <DashboardSidebar />

      <main style={{ flex: 1, padding: "2rem", maxWidth: "1280px", margin: "0 auto", width: "100%" }}>
        {/* PATIENT HEADER */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            padding: "1.25rem 1.75rem",
            borderRadius: "16px",
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
            marginBottom: "2rem",
          }}
        >
          <div>
            <div style={{ fontSize: "0.85rem", color: "#64748B", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Prescriptions & Medications
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: "0.25rem" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  backgroundColor: "#EFF6FF",
                  color: "#2563EB",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: "700",
                  fontSize: "1rem",
                }}
              >
                {activePatient?.fullName?.charAt(0) || "P"}
              </div>
              <h2 style={{ fontSize: "1.35rem", fontWeight: "700", color: "#0A2540", margin: 0 }}>
                {activePatient?.fullName || "Active Patient"}
              </h2>
              <span
                style={{
                  padding: "0.2rem 0.65rem",
                  borderRadius: "999px",
                  fontSize: "0.75rem",
                  fontWeight: "600",
                  backgroundColor: "#E0F2FE",
                  color: "#0369A1",
                  textTransform: "capitalize",
                }}
              >
                {activePatient?.relationship || "Self"}
              </span>
            </div>
          </div>

          {members?.length > 1 && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.85rem", color: "#64748B" }}>Switch:</span>
              <select
                value={activePatient?._id || ""}
                onChange={(e) => selectPatient(e.target.value)}
                style={{
                  padding: "0.45rem 0.85rem",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  backgroundColor: "#FFFFFF",
                  fontSize: "0.85rem",
                  color: "#0A2540",
                  fontWeight: "500",
                  cursor: "pointer",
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
        </div>

        {/* PAGE TITLE */}
        <div style={{ marginBottom: "2rem" }}>
          <h1 style={{ fontSize: "1.85rem", fontWeight: "800", color: "#0A2540", margin: "0 0 0.5rem 0" }}>
            Prescription Digitization & Dosage Tracking
          </h1>
          <p style={{ fontSize: "0.95rem", color: "#64748B", margin: 0 }}>
            Upload doctor prescriptions to automatically extract medication names, dosages, frequencies, and cautionary guidelines.
          </p>
        </div>

        {/* ALERTS */}
        {error && (
          <div
            style={{
              padding: "1rem 1.25rem",
              borderRadius: "12px",
              backgroundColor: "#FEF2F2",
              border: "1px solid #FCA5A5",
              color: "#991B1B",
              marginBottom: "1.5rem",
              fontSize: "0.9rem",
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            style={{
              padding: "1rem 1.25rem",
              borderRadius: "12px",
              backgroundColor: "#F0FDF4",
              border: "1px solid #86EFAC",
              color: "#166534",
              marginBottom: "1.5rem",
              fontSize: "0.9rem",
            }}
          >
            {success}
          </div>
        )}

        {/* UPLOADER WITH METADATA INPUTS */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "16px",
            padding: "1.75rem",
            border: "1px solid #E2E8F0",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
            marginBottom: "2.5rem",
          }}
        >
          <h2 style={{ fontSize: "1.15rem", fontWeight: "700", color: "#0A2540", margin: "0 0 1.25rem 0" }}>
            Upload Doctor Prescription
          </h2>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.25rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.85rem", fontWeight: "600", color: "#475569", marginBottom: "0.35rem" }}>
                Prescribing Doctor (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Dr. Emily Hayes"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.85rem",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  fontSize: "0.9rem",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.85rem", fontWeight: "600", color: "#475569", marginBottom: "0.35rem" }}>
                Clinic / Hospital (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Metro Health Medical Center"
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.65rem 0.85rem",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  fontSize: "0.9rem",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <MedicalUploader
            selectedFile={selectedFile}
            onFileSelected={(file) => {
              setSelectedFile(file);
              setError("");
              setSuccess("");
            }}
            onClear={() => {
              setSelectedFile(null);
              setError("");
            }}
            accept=".jpg,.jpeg,.png,.webp,.pdf,image/*,application/pdf"
            maxSizeMB={15}
            title="Upload Doctor Prescription"
            subtitle="Drag & drop prescription photo or PDF, or click to browse"
            iconType="prescription"
            isUploading={uploading}
          />

          {selectedFile && (
            <div
              style={{
                marginTop: "1.25rem",
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "center",
                gap: "0.75rem",
                paddingTop: "1rem",
                borderTop: "1px solid #E2E8F0",
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                disabled={uploading}
                style={{
                  padding: "0.65rem 1.25rem",
                  fontSize: "0.875rem",
                  fontWeight: "600",
                  color: "#64748B",
                  backgroundColor: "#F1F5F9",
                  border: "none",
                  borderRadius: "8px",
                  cursor: uploading ? "not-allowed" : "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleUploadPrescription(selectedFile)}
                disabled={uploading}
                style={{
                  padding: "0.75rem 1.75rem",
                  fontSize: "0.9rem",
                  fontWeight: "700",
                  color: "#FFFFFF",
                  backgroundColor: uploading ? "#94A3B8" : "#0A2540",
                  border: "none",
                  borderRadius: "8px",
                  cursor: uploading ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  boxShadow: "0 2px 6px rgba(10,37,64,0.15)",
                }}
              >
                {uploading ? (
                  <>
                    <span
                      style={{
                        display: "inline-block",
                        width: "16px",
                        height: "16px",
                        border: "2px solid #FFFFFF",
                        borderTopColor: "transparent",
                        borderRadius: "50%",
                        animation: "spin 1s linear infinite",
                      }}
                    />
                    Extracting Medicines & Dosages...
                  </>
                ) : (
                  <>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    Upload & Analyze Prescription
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* PRESCRIPTIONS LIST & DETAIL */}
        <div style={{ display: "grid", gridTemplateColumns: activePrescription ? "1.1fr 1.4fr" : "1fr", gap: "1.5rem" }}>
          {/* LIST */}
          <div>
            <h3 style={{ fontSize: "1.1rem", fontWeight: "700", color: "#0A2540", marginBottom: "1rem" }}>
              Patient Prescriptions ({prescriptions.length})
            </h3>

            {loading ? (
              <div style={{ padding: "3rem", textAlign: "center", color: "#64748B", backgroundColor: "#FFFFFF", borderRadius: "16px", border: "1px solid #E2E8F0" }}>
                Loading prescriptions...
              </div>
            ) : prescriptions.length === 0 ? (
              <div
                style={{
                  padding: "3rem 2rem",
                  textAlign: "center",
                  backgroundColor: "#FFFFFF",
                  borderRadius: "16px",
                  border: "1px dashed #CBD5E1",
                }}
              >
                <div style={{ color: "#94A3B8", marginBottom: "0.75rem" }}>
                  <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
                    <path d="m8.5 8.5 7 7" />
                  </svg>
                </div>
                <h4 style={{ fontSize: "1rem", fontWeight: "700", color: "#0A2540", margin: "0 0 0.25rem 0" }}>
                  No prescriptions uploaded yet
                </h4>
                <p style={{ fontSize: "0.85rem", color: "#64748B", margin: 0 }}>
                  Upload a photo of your doctor's Rx to digitize your medication regimen.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                {prescriptions.map((item) => {
                  const itemId = item._id || item.id;
                  const isSelected = (activePrescription?._id || activePrescription?.id) === itemId;
                  const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "Recent";
                  const medsCount = item.medicines?.length || item.extractedData?.medicines?.length || 0;

                  return (
                    <div
                      key={itemId}
                      onClick={() => viewPrescriptionDetails(itemId)}
                      style={{
                        padding: "1.15rem 1.35rem",
                        backgroundColor: isSelected ? "#F0F7FF" : "#FFFFFF",
                        border: isSelected ? "2px solid #2563EB" : "1px solid #E2E8F0",
                        borderRadius: "14px",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                        <div
                          style={{
                            width: "42px",
                            height: "42px",
                            borderRadius: "10px",
                            backgroundColor: isSelected ? "#DBEAFE" : "#EFF6FF",
                            color: isSelected ? "#1D4ED8" : "#2563EB",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
                            <path d="m8.5 8.5 7 7" />
                          </svg>
                        </div>
                        <div>
                          <div style={{ fontWeight: "700", color: "#0A2540", fontSize: "0.95rem" }}>
                            {item.doctorName ? `Dr. ${item.doctorName.replace(/^Dr\.\s*/i, "")}` : "Prescription Record"}
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "#64748B", marginTop: "0.2rem" }}>
                            {dateStr} • {item.hospitalName || "Clinical Clinic"} • <strong>{medsCount} meds</strong>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <button
                          onClick={(e) => handleDelete(item._id, e)}
                          title="Delete prescription"
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#94A3B8",
                            cursor: "pointer",
                            padding: "0.35rem",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = "#DC2626")}
                          onMouseLeave={(e) => (e.currentTarget.style.color = "#94A3B8")}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ACTIVE DETAIL */}
          {activePrescription && (
            <div
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "16px",
                border: "1px solid #E2E8F0",
                boxShadow: "0 4px 12px rgba(0,0,0,0.04)",
                padding: "1.75rem",
                display: "flex",
                flexDirection: "column",
                gap: "1.25rem",
                maxHeight: "850px",
                overflowY: "auto",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: "0.78rem", fontWeight: "600", color: "#2563EB", textTransform: "uppercase" }}>
                    Digitized Rx Detail
                  </div>
                  <h3 style={{ fontSize: "1.3rem", fontWeight: "800", color: "#0A2540", margin: "0.2rem 0 0 0" }}>
                    {activePrescription.doctorName ? `Prescribed by Dr. ${activePrescription.doctorName.replace(/^Dr\.\s*/i, "")}` : "Prescription Review"}
                  </h3>
                  {activePrescription.hospitalName && (
                    <div style={{ fontSize: "0.85rem", color: "#64748B", marginTop: "0.2rem" }}>
                      {activePrescription.hospitalName}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setActivePrescription(null)}
                  style={{
                    border: "none",
                    background: "#F1F5F9",
                    borderRadius: "50%",
                    width: "28px",
                    height: "28px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    color: "#64748B",
                  }}
                >
                  ✕
                </button>
              </div>

              {loadingDetail ? (
                <div style={{ padding: "2rem", textAlign: "center", color: "#64748B" }}>
                  Refreshing prescription medicines...
                </div>
              ) : (
                <>
                  {/* MEDICINES TABLE */}
                  <div>
                    <h4 style={{ fontSize: "1rem", fontWeight: "700", color: "#0A2540", marginBottom: "0.75rem" }}>
                      Extracted Medications
                    </h4>

                    {(activePrescription.medicines || activePrescription.extractedData?.medicines || []).length > 0 ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                        {(activePrescription.medicines || activePrescription.extractedData?.medicines).map((med, idx) => (
                          <div
                            key={idx}
                            style={{
                              padding: "1rem",
                              borderRadius: "12px",
                              backgroundColor: "#F8FAFC",
                              border: "1px solid #E2E8F0",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <span style={{ fontWeight: "700", color: "#0A2540", fontSize: "0.95rem" }}>
                                {med.name || med.medicineName || "Medication"}
                              </span>
                              {(med.dosage || med.strength) && (
                                <span
                                  style={{
                                    backgroundColor: "#EFF6FF",
                                    color: "#1D4ED8",
                                    fontSize: "0.75rem",
                                    fontWeight: "600",
                                    padding: "0.2rem 0.5rem",
                                    borderRadius: "6px",
                                  }}
                                >
                                  {med.dosage || med.strength}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: "0.85rem", color: "#475569", marginTop: "0.35rem" }}>
                              <strong>Frequency:</strong> {med.frequency || "As directed by physician"}
                            </div>
                            {med.duration && (
                              <div style={{ fontSize: "0.85rem", color: "#475569", marginTop: "0.2rem" }}>
                                <strong>Duration:</strong> {med.duration}
                              </div>
                            )}
                            {med.instructions && (
                              <div style={{ fontSize: "0.8rem", color: "#64748B", marginTop: "0.35rem", fontStyle: "italic" }}>
                                Note: {med.instructions}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: "0.85rem", color: "#64748B", fontStyle: "italic" }}>
                        No structured medications parsed from document text.
                      </div>
                    )}
                  </div>

                  {/* DIAGNOSIS / CLINICAL NOTES */}
                  {(activePrescription.diagnosis || activePrescription.notes) && (
                    <div
                      style={{
                        padding: "1rem 1.25rem",
                        backgroundColor: "#F0FDF4",
                        borderRadius: "12px",
                        border: "1px solid #BBF7D0",
                      }}
                    >
                      <div style={{ fontWeight: "700", color: "#15803D", fontSize: "0.85rem", marginBottom: "0.25rem" }}>
                        Clinical Notes / Diagnosis
                      </div>
                      <p style={{ margin: 0, fontSize: "0.875rem", color: "#166534" }}>
                        {activePrescription.diagnosis || activePrescription.notes}
                      </p>
                    </div>
                  )}

                  {/* IMAGE VIEW */}
                  {activePrescription.imageUrl && (
                    <div>
                      <h4 style={{ fontSize: "0.85rem", fontWeight: "700", color: "#64748B", marginBottom: "0.5rem" }}>
                        Prescription Scan
                      </h4>
                      <div style={{ borderRadius: "10px", overflow: "hidden", border: "1px solid #E2E8F0" }}>
                        <img
                          src={
                            activePrescription.imageUrl.startsWith("http")
                              ? activePrescription.imageUrl
                              : `http://localhost:5000${activePrescription.imageUrl}`
                          }
                          alt="Prescription Scan"
                          style={{ width: "100%", maxHeight: "300px", objectFit: "contain", backgroundColor: "#000000" }}
                        />
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
