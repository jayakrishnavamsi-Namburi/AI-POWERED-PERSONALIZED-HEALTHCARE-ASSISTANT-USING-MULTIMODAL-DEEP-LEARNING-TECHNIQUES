import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getPrescriptions } from "../services/prescriptionService";

const API_URL = "http://localhost:5000/api";

// ============================================================
// HELPERS
// ============================================================

const firstValue = (...values) => {
  for (const value of values) {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      return value;
    }
  }

  return null;
};

const safeArray = (value) => {
  return Array.isArray(value) ? value : [];
};

const displayText = (
  value,
  fallback = "Not specified"
) => {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return fallback;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return fallback;
    }

    return value
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item === "object") {
          return (
            item.name ||
            item.label ||
            item.medicineName ||
            item.text ||
            item.title ||
            ""
          );
        }

        return String(item);
      })
      .filter(Boolean)
      .join(", ");
  }

  if (typeof value === "object") {
    return (
      value.name ||
      value.label ||
      value.medicineName ||
      value.text ||
      value.title ||
      value.message ||
      JSON.stringify(value)
    );
  }

  return String(value);
};

const formatDate = (value) => {
  if (!value) {
    return "Date not available";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return displayText(value);
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getPrescriptionMedicines = (prescription) => {
  if (!prescription) {
    return [];
  }

  const medicines = firstValue(
    prescription.medicines,
    prescription.analysis?.medicines,
    prescription.result?.medicines,
    prescription.data?.medicines
  );

  return safeArray(medicines);
};

const getPrescriptionId = (prescription) => {
  return firstValue(
    prescription?._id,
    prescription?.id
  );
};

// ============================================================
// MEDICINES PAGE
// ============================================================

function Medicines() {
  const location = useLocation();
  const navigate = useNavigate();

  // ----------------------------------------------------------
  // Router state
  // ----------------------------------------------------------

  const incomingPatientCase =
    location.state?.patientCase ||
    location.state?.caseContext ||
    null;

  const incomingPrescription =
    location.state?.prescription ||
    location.state?.selectedPrescription ||
    null;

  const incomingHospital =
    location.state?.selectedHospital ||
    location.state?.hospital ||
    null;

  const incomingSymptoms =
    location.state?.symptoms ||
    null;

  // ----------------------------------------------------------
  // State
  // ----------------------------------------------------------

  const [patientCase, setPatientCase] =
    useState(incomingPatientCase);

  const [prescriptions, setPrescriptions] =
    useState(
      incomingPrescription
        ? [incomingPrescription]
        : []
    );

  const [selectedPrescription, setSelectedPrescription] =
    useState(incomingPrescription);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // ==========================================================
  // LOAD DATA
  // ==========================================================

  useEffect(() => {
    loadMedicinesData();
  }, []);

  const loadMedicinesData = async () => {
    try {
      setLoading(true);
      setError("");

      // ------------------------------------------------------
      // Load patient context
      // ------------------------------------------------------

      try {
        const contextResponse =
          await fetch(
            `${API_URL}/patient/context`,
            {
              method: "GET",
              credentials: "include",
              headers: {
                "Content-Type":
                  "application/json",
              },
            }
          );

        if (contextResponse.ok) {
          const contextData =
            await contextResponse.json();

          const contextCase =
            contextData?.patientCase ||
            contextData?.currentCase ||
            contextData?.case ||
            contextData?.data?.patientCase ||
            contextData?.data?.currentCase ||
            null;

          if (contextCase) {
            setPatientCase(
              contextCase
            );
          }
        }
      } catch (contextError) {
        console.warn(
          "Patient context could not be loaded:",
          contextError
        );
      }

      // ------------------------------------------------------
      // Load prescriptions
      // ------------------------------------------------------

      try {
        const response =
          await getPrescriptions();

        console.log(
          "Medicines - prescriptions response:",
          response
        );

        const list =
          Array.isArray(
            response?.prescriptions
          )
            ? response.prescriptions
            : Array.isArray(
                response?.data?.prescriptions
              )
            ? response.data.prescriptions
            : Array.isArray(
                response?.data
              )
            ? response.data
            : [];

        if (list.length > 0) {
          setPrescriptions(
            list
          );

          // If we already received a
          // prescription from navigation,
          // try to preserve it.
          if (incomingPrescription) {
            const incomingId =
              getPrescriptionId(
                incomingPrescription
              );

            const matching =
              list.find(
                (item) =>
                  String(
                    getPrescriptionId(
                      item
                    )
                  ) ===
                  String(
                    incomingId
                  )
              );

            setSelectedPrescription(
              matching ||
                incomingPrescription
            );
          } else {
            setSelectedPrescription(
              list[0]
            );
          }
        }
      } catch (prescriptionError) {
        console.warn(
          "Prescription history could not be loaded:",
          prescriptionError
        );

        // If navigation already supplied
        // a prescription, we can still
        // display it.
        if (
          !incomingPrescription
        ) {
          setError(
            prescriptionError?.message ||
              "Unable to load prescriptions."
          );
        }
      }
    } catch (err) {
      console.error(
        "Medicines page error:",
        err
      );

      setError(
        err?.message ||
          "Unable to load medicines."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // SELECTED MEDICINES
  // ==========================================================

  const medicines = useMemo(() => {
    return getPrescriptionMedicines(
      selectedPrescription
    );
  }, [selectedPrescription]);

  // ==========================================================
  // PATIENT INFORMATION
  // ==========================================================

  const patient = useMemo(() => {
    return (
      patientCase?.patientSnapshot ||
      patientCase?.profile ||
      patientCase?.patient ||
      {}
    );
  }, [patientCase]);

  const patientName = firstValue(
    patient?.name,
    patient?.fullName,
    patientCase?.patientName,
    patientCase?.name,
    "Current Patient"
  );

  const caseId = firstValue(
    patientCase?._id,
    patientCase?.caseId,
    patientCase?.id
  );

  // ==========================================================
  // PRESCRIPTION INFORMATION
  // ==========================================================

  const doctorName = firstValue(
    selectedPrescription?.doctorName,
    selectedPrescription?.analysis
      ?.doctorName,
    "Not specified"
  );

  const hospitalName = firstValue(
    selectedPrescription?.hospitalName,
    selectedPrescription?.analysis
      ?.hospitalName,
    incomingHospital?.name,
    "Not specified"
  );

  const prescriptionDate = firstValue(
    selectedPrescription?.prescriptionDate,
    selectedPrescription?.createdAt,
    selectedPrescription?.updatedAt
  );

  // ==========================================================
  // PATIENT SYMPTOMS
  // ==========================================================

  const symptoms = useMemo(() => {
    return firstValue(
      incomingSymptoms,
      patientCase?.symptoms,
      patientCase?.currentSymptoms,
      patientCase?.profile?.symptoms,
      ""
    );
  }, [
    incomingSymptoms,
    patientCase,
  ]);

  // ==========================================================
  // NAVIGATION
  // ==========================================================

  const goToDashboard = () => {
    navigate(
      "/dashboard",
      {
        state: {
          patientCase,
          caseContext:
            patientCase,
          prescriptions,
          selectedPrescription,
        },
      }
    );
  };

  const goToPatientCase = () => {
    navigate(
      "/patient-case",
      {
        state: {
          patientCase,
          caseContext:
            patientCase,
        },
      }
    );
  };

  const goToPrescription = () => {
    navigate(
      "/prescriptions",
      {
        state: {
          patientCase,
          caseContext:
            patientCase,
          selectedHospital:
            incomingHospital,
          hospital:
            incomingHospital,
          symptoms,
          prescription:
            selectedPrescription,
        },
      }
    );
  };

  const goToRecommendations = () => {
    navigate(
      "/recommendations",
      {
        state: {
          patientCase,
          caseContext:
            patientCase,
          prescription:
            selectedPrescription,
          medicines,
          symptoms,
          hospital:
            incomingHospital,
        },
      }
    );
  };

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <div
        className="container py-5"
        style={{
          minHeight: "70vh",
        }}
      >
        <div
          className="d-flex justify-content-center align-items-center"
          style={{
            minHeight: "50vh",
          }}
        >
          <div className="text-center">
            <div
              className="spinner-border text-primary mb-3"
              role="status"
            />

            <h5 className="fw-bold">
              Loading Medicines
            </h5>

            <p className="text-secondary mb-0">
              Loading the medicines connected
              to your patient case...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================
  // MAIN UI
  // ==========================================================

  return (
    <div
      className="container-fluid px-3 px-md-5 py-4"
      style={{
        background:
          "#f6f8fb",
        minHeight:
          "100vh",
      }}
    >
      {/* ====================================================
          HEADER
      ==================================================== */}

      <div
        className="card border-0 shadow-sm mb-4"
        style={{
          borderRadius:
            "24px",
        }}
      >
        <div className="card-body p-4 p-md-5">
          <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-4">

            <div>
              <div
                className="text-primary fw-bold mb-2"
                style={{
                  letterSpacing:
                    "0.04em",
                }}
              >
                HEALTHCARE JOURNEY
              </div>

              <h1
                className="fw-bold mb-2"
                style={{
                  fontSize:
                    "clamp(30px, 4vw, 46px)",
                }}
              >
                Medicines
              </h1>

              <p
                className="text-secondary mb-0"
                style={{
                  fontSize:
                    "17px",
                }}
              >
                Review the medicines extracted
                from the prescription connected
                to this patient case.
              </p>
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-outline-primary"
                onClick={
                  goToPrescription
                }
              >
                ← Prescription
              </button>

              <button
                type="button"
                className="btn btn-primary px-4"
                onClick={
                  goToDashboard
                }
              >
                Dashboard
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* ====================================================
          ERROR
      ==================================================== */}

      {error && (
        <div
          className="alert alert-warning border-0 shadow-sm"
          style={{
            borderRadius:
              "16px",
          }}
        >
          <strong>
            Notice:
          </strong>{" "}
          {error}
        </div>
      )}

      {/* ====================================================
          PATIENT CASE
      ==================================================== */}

      <div
        className="card border-0 shadow-sm mb-4"
        style={{
          borderRadius:
            "22px",
        }}
      >
        <div className="card-body p-4">
          <div className="d-flex align-items-center gap-3 mb-3">
            <div
              className="d-flex align-items-center justify-content-center"
              style={{
                width: "52px",
                height: "52px",
                borderRadius:
                  "16px",
                background:
                  "#e8f0ff",
                fontSize:
                  "25px",
              }}
            >
              👤
            </div>

            <div>
              <h4 className="fw-bold mb-1">
                {displayText(
                  patientName
                )}
              </h4>

              <div className="text-secondary small">
                Patient Case
                {caseId
                  ? ` • ${caseId}`
                  : ""}
              </div>
            </div>
          </div>

          <div className="row g-3">

            <div className="col-md-4">
              <div
                className="p-3 rounded-4"
                style={{
                  background:
                    "#f8f9fb",
                }}
              >
                <div className="small text-secondary mb-1">
                  Symptoms
                </div>

                <div className="fw-semibold">
                  {displayText(
                    symptoms,
                    "No symptoms recorded"
                  )}
                </div>
              </div>
            </div>

            <div className="col-md-4">
              <div
                className="p-3 rounded-4"
                style={{
                  background:
                    "#f8f9fb",
                }}
              >
                <div className="small text-secondary mb-1">
                  Hospital
                </div>

                <div className="fw-semibold">
                  {displayText(
                    hospitalName
                  )}
                </div>
              </div>
            </div>

            <div className="col-md-4">
              <div
                className="p-3 rounded-4"
                style={{
                  background:
                    "#f8f9fb",
                }}
              >
                <div className="small text-secondary mb-1">
                  Doctor
                </div>

                <div className="fw-semibold">
                  {displayText(
                    doctorName
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* ====================================================
          NO MEDICINES
      ==================================================== */}

      {!selectedPrescription ||
      medicines.length === 0 ? (
        <div
          className="card border-0 shadow-sm"
          style={{
            borderRadius:
              "22px",
          }}
        >
          <div
            className="card-body text-center p-5"
          >
            <div
              className="d-flex align-items-center justify-content-center mx-auto mb-4"
              style={{
                width: "90px",
                height: "90px",
                borderRadius:
                  "28px",
                background:
                  "#eef3ff",
                fontSize:
                  "42px",
              }}
            >
              💊
            </div>

            <h3 className="fw-bold mb-2">
              No medicines connected yet
            </h3>

            <p className="text-secondary mb-4">
              No structured medicines were
              found in the current prescription.
              Upload or analyze a prescription
              to extract the medicines.
            </p>

            <div className="d-flex justify-content-center flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-primary px-4"
                onClick={
                  goToPrescription
                }
              >
                Open Prescription
              </button>

              <button
                type="button"
                className="btn btn-outline-secondary px-4"
                onClick={
                  goToDashboard
                }
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* ==================================================
              PRESCRIPTION SUMMARY
          ================================================== */}

          <div
            className="card border-0 shadow-sm mb-4"
            style={{
              borderRadius:
                "22px",
            }}
          >
            <div className="card-body p-4">
              <div className="d-flex flex-column flex-md-row justify-content-between gap-3">

                <div>
                  <div className="small text-secondary mb-1">
                    PRESCRIPTION
                  </div>

                  <h4 className="fw-bold mb-1">
                    Medicine Instructions
                  </h4>

                  <div className="text-secondary">
                    {displayText(
                      doctorName
                    )}
                    {" • "}
                    {displayText(
                      hospitalName
                    )}
                  </div>
                </div>

                <div className="text-md-end">
                  <div className="small text-secondary">
                    Prescription Date
                  </div>

                  <div className="fw-bold">
                    {formatDate(
                      prescriptionDate
                    )}
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* ==================================================
              MEDICINE COUNT
          ================================================== */}

          <div
            className="alert alert-primary border-0 shadow-sm mb-4"
            style={{
              borderRadius:
                "18px",
            }}
          >
            <div className="d-flex align-items-center gap-3">
              <span
                style={{
                  fontSize:
                    "28px",
                }}
              >
                💊
              </span>

              <div>
                <div className="fw-bold">
                  {medicines.length}{" "}
                  {medicines.length === 1
                    ? "medicine"
                    : "medicines"}{" "}
                  found
                </div>

                <div className="small">
                  Review the extracted
                  dosage, frequency,
                  duration and instructions.
                </div>
              </div>
            </div>
          </div>

          {/* ==================================================
              MEDICINES
          ================================================== */}

          <div className="row g-4">

            {medicines.map(
              (medicine, index) => {

                const medicineName =
                  firstValue(
                    medicine?.medicineName,
                    medicine?.name,
                    medicine?.medicine,
                    medicine?.drugName,
                    `Medicine ${index + 1}`
                  );

                const dosage =
                  firstValue(
                    medicine?.dosage,
                    medicine?.dose
                  );

                const frequency =
                  firstValue(
                    medicine?.frequency,
                    medicine?.schedule
                  );

                const duration =
                  firstValue(
                    medicine?.duration
                  );

                const instructions =
                  firstValue(
                    medicine?.instructions,
                    medicine?.instruction,
                    medicine?.notes
                  );

                return (
                  <div
                    className="col-12 col-lg-6"
                    key={
                      medicine?._id ||
                      medicine?.id ||
                      `${medicineName}-${index}`
                    }
                  >
                    <div
                      className="card border-0 shadow-sm h-100"
                      style={{
                        borderRadius:
                          "22px",
                      }}
                    >
                      <div className="card-body p-4">

                        <div className="d-flex gap-3 mb-4">

                          <div
                            className="d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{
                              width:
                                "58px",
                              height:
                                "58px",
                              borderRadius:
                                "18px",
                              background:
                                "#eaf2ff",
                              fontSize:
                                "28px",
                            }}
                          >
                            💊
                          </div>

                          <div>
                            <div className="small text-primary fw-bold">
                              MEDICINE{" "}
                              {index + 1}
                            </div>

                            <h4 className="fw-bold mb-0">
                              {displayText(
                                medicineName
                              )}
                            </h4>
                          </div>

                        </div>

                        <div className="row g-3">

                          <div className="col-sm-6">
                            <div
                              className="p-3 rounded-4 h-100"
                              style={{
                                background:
                                  "#f8f9fb",
                              }}
                            >
                              <div className="small text-secondary mb-1">
                                Dosage
                              </div>

                              <div className="fw-semibold">
                                {displayText(
                                  dosage
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="col-sm-6">
                            <div
                              className="p-3 rounded-4 h-100"
                              style={{
                                background:
                                  "#f8f9fb",
                              }}
                            >
                              <div className="small text-secondary mb-1">
                                Frequency
                              </div>

                              <div className="fw-semibold">
                                {displayText(
                                  frequency
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="col-sm-6">
                            <div
                              className="p-3 rounded-4 h-100"
                              style={{
                                background:
                                  "#f8f9fb",
                              }}
                            >
                              <div className="small text-secondary mb-1">
                                Duration
                              </div>

                              <div className="fw-semibold">
                                {displayText(
                                  duration
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="col-sm-6">
                            <div
                              className="p-3 rounded-4 h-100"
                              style={{
                                background:
                                  "#f8f9fb",
                              }}
                            >
                              <div className="small text-secondary mb-1">
                                Instructions
                              </div>

                              <div className="fw-semibold">
                                {displayText(
                                  instructions
                                )}
                              </div>
                            </div>
                          </div>

                        </div>

                      </div>
                    </div>
                  </div>
                );
              }
            )}

          </div>

          {/* ==================================================
              SAFETY NOTICE
          ================================================== */}

          <div
            className="card border-0 shadow-sm mt-4"
            style={{
              borderRadius:
                "22px",
            }}
          >
            <div className="card-body p-4">

              <div className="d-flex gap-3">

                <div
                  style={{
                    fontSize:
                      "28px",
                  }}
                >
                  ⚠️
                </div>

                <div>
                  <h5 className="fw-bold mb-2">
                    Medication Safety
                  </h5>

                  <p className="text-secondary mb-0">
                    This page displays medicine
                    information extracted from
                    the uploaded prescription.
                    Follow the prescription
                    provided by your qualified
                    healthcare professional.
                    Do not change dosage,
                    frequency or duration based
                    only on AI-extracted information.
                  </p>
                </div>

              </div>

            </div>
          </div>

          {/* ==================================================
              NEXT STEPS
          ================================================== */}

          <div
            className="card border-0 shadow-sm mt-4"
            style={{
              borderRadius:
                "22px",
            }}
          >
            <div className="card-body p-4">

              <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">

                <div>
                  <div className="text-primary fw-bold small">
                    HEALTHCARE JOURNEY
                  </div>

                  <h4 className="fw-bold mb-1">
                    Continue your personalized plan
                  </h4>

                  <p className="text-secondary mb-0">
                    Review the recommendations
                    connected to this patient case.
                  </p>
                </div>

                <div className="d-flex flex-wrap gap-2">

                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={
                      goToPatientCase
                    }
                  >
                    Patient Case
                  </button>

                  <button
                    type="button"
                    className="btn btn-primary px-4"
                    onClick={
                      goToRecommendations
                    }
                  >
                    Continue to Recommendations →
                  </button>

                </div>

              </div>

            </div>
          </div>
        </>
      )}

      {/* ====================================================
          FOOTER NAVIGATION
      ==================================================== */}

      <div className="text-center mt-5">

        <Link
          to="/dashboard"
          className="text-decoration-none"
        >
          ← Return to Dashboard
        </Link>

      </div>

    </div>
  );
}

export default Medicines;