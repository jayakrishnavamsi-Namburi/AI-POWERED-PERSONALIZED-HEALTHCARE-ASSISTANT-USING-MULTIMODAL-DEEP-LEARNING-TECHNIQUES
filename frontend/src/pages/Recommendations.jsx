import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

// ============================================================
// CONFIG
// ============================================================

const API_URL =
  "http://localhost:5000/api";

// ============================================================
// HELPERS
// ============================================================

const first = (...values) => {
  return values.find(
    (value) =>
      value !== undefined &&
      value !== null &&
      value !== ""
  );
};

const safeArray = (value) => {
  return Array.isArray(value)
    ? value
    : [];
};

const text = (
  value,
  fallback = "Not available"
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
        if (
          typeof item === "string"
        ) {
          return item;
        }

        if (
          item &&
          typeof item === "object"
        ) {
          return (
            item.name ||
            item.label ||
            item.title ||
            item.medicineName ||
            item.text ||
            ""
          );
        }

        return String(item);
      })
      .filter(Boolean)
      .join(", ");
  }

  if (
    typeof value === "object"
  ) {
    return (
      value.name ||
      value.label ||
      value.title ||
      value.text ||
      value.message ||
      JSON.stringify(value)
    );
  }

  return String(value);
};

const getToken = () => {
  return localStorage.getItem(
    "token"
  );
};

const apiRequest = async (
  endpoint,
  options = {}
) => {
  const token =
    getToken();

  const response =
    await fetch(
      `${API_URL}${endpoint}`,
      {
        ...options,

        headers: {
          "Content-Type":
            "application/json",

          ...(token
            ? {
                Authorization:
                  `Bearer ${token}`,
              }
            : {}),

          ...(options.headers || {}),
        },
      }
    );

  let data = null;

  try {
    data =
      await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
        "Request failed."
    );
  }

  return data;
};

// ============================================================
// EXTRACT ACTIVE CASE
// ============================================================

const extractCase = (
  response
) => {
  return (
    response?.activeCase ||
    response?.patientCase ||
    response?.case ||
    response?.context?.activeCase ||
    response?.data?.activeCase ||
    response?.data?.patientCase ||
    response?.data?.case ||
    null
  );
};

// ============================================================
// EXTRACT RECOMMENDATIONS
// ============================================================

const extractRecommendations = (
  response
) => {
  const possible =
    first(
      response?.recommendations,
      response?.plan?.recommendations,
      response?.result?.recommendations,
      response?.analysis?.recommendations,
      response?.data?.recommendations,
      response?.data?.plan?.recommendations,
      response?.data?.result?.recommendations,
      response?.patientCase?.recommendations,
      response?.activeCase?.recommendations
    );

  return safeArray(
    possible
  );
};

// ============================================================
// NORMALIZE RECOMMENDATION ITEM
// ============================================================

const normalizeRecommendation = (
  item
) => {
  if (
    typeof item === "string"
  ) {
    return {
      title:
        "Personalized Recommendation",

      description:
        item,
    };
  }

  if (
    item &&
    typeof item === "object"
  ) {
    return {
      title:
        first(
          item.title,
          item.name,
          item.category,
          "Personalized Recommendation"
        ),

      description:
        first(
          item.description,
          item.text,
          item.recommendation,
          item.message,
          item.advice,
          "No additional details available."
        ),

      category:
        first(
          item.category,
          ""
        ),
    };
  }

  return {
    title:
      "Personalized Recommendation",

    description:
      String(item),
  };
};

// ============================================================
// RECOMMENDATIONS PAGE
// ============================================================

function Recommendations() {
  const location =
    useLocation();

  const navigate =
    useNavigate();

  // ----------------------------------------------------------
  // Incoming state
  // ----------------------------------------------------------

  const incomingCase =
    location.state?.patientCase ||
    location.state?.caseContext ||
    null;

  const incomingPrescription =
    location.state?.prescription ||
    location.state?.selectedPrescription ||
    null;

  const incomingMedicines =
    location.state?.medicines ||
    null;

  const incomingSymptoms =
    location.state?.symptoms ||
    null;

  const incomingHospital =
    location.state?.hospital ||
    location.state?.selectedHospital ||
    null;

  // ----------------------------------------------------------
  // State
  // ----------------------------------------------------------

  const [
    patientCase,
    setPatientCase,
  ] = useState(
    incomingCase
  );

  const [
    recommendations,
    setRecommendations,
  ] = useState([]);

  const [
    plan,
    setPlan,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    generating,
    setGenerating,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    success,
    setSuccess,
  ] = useState("");

  // ==========================================================
  // LOAD CASE
  // ==========================================================

  useEffect(() => {
    loadPatientCase();
  }, []);

  const loadPatientCase =
    async () => {
      try {
        setLoading(true);
        setError("");

        const token =
          getToken();

        if (!token) {
          navigate(
            "/login",
            {
              replace: true,
            }
          );

          return;
        }

        // ----------------------------------------------------
        // If router already has case
        // ----------------------------------------------------

        if (incomingCase) {
          setPatientCase(
            incomingCase
          );

          const existing =
            safeArray(
              incomingCase.recommendations
            );

          if (
            existing.length > 0
          ) {
            setRecommendations(
              existing
            );
          }
        }

        // ----------------------------------------------------
        // Get latest patient context
        // ----------------------------------------------------

        const response =
          await apiRequest(
            "/patient/context"
          );

        const activeCase =
          extractCase(
            response
          );

        if (activeCase) {
          setPatientCase(
            activeCase
          );

          const existing =
            safeArray(
              activeCase.recommendations
            );

          if (
            existing.length > 0
          ) {
            setRecommendations(
              existing
            );
          }
        }

      } catch (err) {
        console.error(
          "Load recommendations case error:",
          err
        );

        if (
          !incomingCase
        ) {
          setError(
            err?.message ||
              "Unable to load patient case."
          );
        }
      } finally {
        setLoading(false);
      }
    };

  // ==========================================================
  // PATIENT
  // ==========================================================

  const patient = useMemo(() => {
    return (
      patientCase?.patientSnapshot ||
      patientCase?.profile ||
      patientCase?.patient ||
      {}
    );
  }, [patientCase]);

  const patientName =
    first(
      patient?.name,
      patient?.fullName,
      patientCase?.patientName,
      "Current Patient"
    );

  const caseId =
    first(
      patientCase?._id,
      patientCase?.caseId,
      patientCase?.id
    );

  // ==========================================================
  // SYMPTOMS
  // ==========================================================

  const symptoms = useMemo(() => {
    return first(
      incomingSymptoms,
      patientCase?.symptoms,
      []
    );
  }, [
    incomingSymptoms,
    patientCase,
  ]);

  const symptomText =
    text(
      symptoms,
      "No symptoms recorded"
    );

  // ==========================================================
  // IMAGING
  // ==========================================================

  const mri =
    patientCase?.mriAnalysis ||
    patientCase?.mri ||
    null;

  const xray =
    patientCase?.xrayAnalysis ||
    patientCase?.xray ||
    null;

  const medicalReports =
    safeArray(
      patientCase?.medicalReports
    );

  const scanResult =
    first(
      mri?.prediction,
      mri?.diagnosis,
      mri?.result,
      mri?.finding,
      mri?.label,
      mri?.class,

      xray?.prediction,
      xray?.diagnosis,
      xray?.result,
      xray?.finding,
      xray?.label,
      xray?.class
    );

  const scanText =
    scanResult ||
    (
      mri
        ? "MRI analysis available"
        : xray
        ? "X-Ray analysis available"
        : medicalReports.length
        ? "Medical report available"
        : "No imaging result recorded"
    );

  // ==========================================================
  // HOSPITAL
  // ==========================================================

  const hospital =
    first(
      incomingHospital,
      patientCase?.selectedHospital
    );

  const hospitalName =
    first(
      hospital?.name,
      hospital?.hospitalName,
      "Not selected"
    );

  // ==========================================================
  // PRESCRIPTION
  // ==========================================================

  const prescription =
    first(
      incomingPrescription,
      patientCase?.prescription
    );

  // ==========================================================
  // MEDICINES
  // ==========================================================

  const medicines = useMemo(() => {
    const caseMedicines =
      safeArray(
        patientCase?.medicines
      );

    if (
      caseMedicines.length > 0
    ) {
      return caseMedicines;
    }

    if (
      Array.isArray(
        incomingMedicines
      )
    ) {
      return incomingMedicines;
    }

    return safeArray(
      prescription?.medicines
    );
  }, [
    patientCase,
    incomingMedicines,
    prescription,
  ]);

  // ==========================================================
  // GENERATE FINAL PLAN
  // ==========================================================

  const generateRecommendations =
    async () => {
      if (!caseId) {
        setError(
          "Patient case was not found. Please complete the patient case first."
        );

        return;
      }

      try {
        setGenerating(true);
        setError("");
        setSuccess("");

        const response =
          await apiRequest(
            "/recommendations/generate",
            {
              method: "POST",

              body:
                JSON.stringify({
                  caseId,
                }),
            }
          );

        console.log(
          "FINAL RECOMMENDATIONS RESPONSE:",
          response
        );

        const resultRecommendations =
          extractRecommendations(
            response
          );

        setRecommendations(
          resultRecommendations
        );

        setPlan(
          response?.plan ||
            response?.result ||
            response?.analysis ||
            response?.data?.plan ||
            null
        );

        const updatedCase =
          response?.patientCase ||
          response?.activeCase ||
          response?.case ||
          null;

        if (
          updatedCase
        ) {
          setPatientCase(
            updatedCase
          );
        }

        setSuccess(
          "Your personalized healthcare plan has been generated."
        );

      } catch (err) {
        console.error(
          "Recommendation generation error:",
          err
        );

        setError(
          err?.message ||
            "Unable to generate personalized recommendations."
        );
      } finally {
        setGenerating(false);
      }
    };

  // ==========================================================
  // EXISTING PLAN
  // ==========================================================

  const hasExistingPlan =
    recommendations.length >
      0;

  // ==========================================================
  // NAVIGATION
  // ==========================================================

  const goToMedicines =
    () => {
      navigate(
        "/medicines",
        {
          state: {
            patientCase,
            caseContext:
              patientCase,
            prescription,
            selectedPrescription:
              prescription,
            medicines,
            selectedHospital:
              hospital,
            hospital,
            symptoms,
          },
        }
      );
    };

  const goToDashboard =
    () => {
      navigate(
        "/dashboard",
        {
          state: {
            patientCase,
            caseContext:
              patientCase,
            recommendations,
            plan,
          },
        }
      );
    };

  const goToPatientCase =
    () => {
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

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <div
        className="container-fluid bg-light min-vh-100 d-flex align-items-center justify-content-center"
      >
        <div className="text-center">

          <div
            className="spinner-border text-primary mb-3"
            role="status"
          />

          <h5 className="fw-bold">
            Loading Personalized Plan
          </h5>

          <p className="text-secondary mb-0">
            Loading your connected patient case...
          </p>

        </div>
      </div>
    );
  }

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <div
      className="container-fluid bg-light min-vh-100 py-4"
    >
      <div className="container">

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
                  FINAL HEALTHCARE STEP
                </div>

                <h1
                  className="fw-bold mb-2"
                  style={{
                    fontSize:
                      "clamp(30px, 4vw, 46px)",
                  }}
                >
                  Personalized Healthcare Plan
                </h1>

                <p className="text-secondary mb-0">
                  A connected summary based on
                  your patient profile, symptoms,
                  medical imaging, hospital and
                  prescription information.
                </p>

              </div>

              <div className="d-flex flex-wrap gap-2">

                <button
                  type="button"
                  className="btn btn-outline-primary"
                  onClick={
                    goToMedicines
                  }
                >
                  ← Medicines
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
            className="alert alert-danger border-0 shadow-sm"
            style={{
              borderRadius:
                "16px",
            }}
          >
            <strong>
              Error:
            </strong>{" "}
            {error}
          </div>
        )}

        {/* ====================================================
            SUCCESS
        ==================================================== */}

        {success && (
          <div
            className="alert alert-success border-0 shadow-sm"
            style={{
              borderRadius:
                "16px",
            }}
          >
            <strong>
              ✓
            </strong>{" "}
            {success}
          </div>
        )}

        {/* ====================================================
            PATIENT SUMMARY
        ==================================================== */}

        <div
          className="card border-0 shadow-sm mb-4"
          style={{
            borderRadius:
              "22px",
          }}
        >
          <div className="card-body p-4">

            <div className="d-flex align-items-center gap-3 mb-4">

              <div
                className="d-flex align-items-center justify-content-center"
                style={{
                  width:
                    "58px",
                  height:
                    "58px",
                  borderRadius:
                    "18px",
                  background:
                    "#e8f0ff",
                  fontSize:
                    "28px",
                }}
              >
                👤
              </div>

              <div>

                <h4 className="fw-bold mb-1">
                  {text(
                    patientName
                  )}
                </h4>

                <div className="small text-secondary">
                  Connected Patient Case
                  {caseId
                    ? ` • ${caseId}`
                    : ""}
                </div>

              </div>

            </div>

            <div className="row g-3">

              {/* SYMPTOMS */}

              <div className="col-md-6 col-xl-3">

                <div
                  className="p-3 rounded-4 h-100"
                  style={{
                    background:
                      "#f8f9fb",
                  }}
                >

                  <div className="small text-secondary mb-2">
                    🩺 Symptoms
                  </div>

                  <div className="fw-semibold">
                    {symptomText}
                  </div>

                </div>

              </div>

              {/* SCAN */}

              <div className="col-md-6 col-xl-3">

                <div
                  className="p-3 rounded-4 h-100"
                  style={{
                    background:
                      "#f8f9fb",
                  }}
                >

                  <div className="small text-secondary mb-2">
                    🩻 Medical Imaging
                  </div>

                  <div className="fw-semibold">
                    {text(
                      scanText
                    )}
                  </div>

                </div>

              </div>

              {/* HOSPITAL */}

              <div className="col-md-6 col-xl-3">

                <div
                  className="p-3 rounded-4 h-100"
                  style={{
                    background:
                      "#f8f9fb",
                  }}
                >

                  <div className="small text-secondary mb-2">
                    🏥 Healthcare Facility
                  </div>

                  <div className="fw-semibold">
                    {text(
                      hospitalName
                    )}
                  </div>

                </div>

              </div>

              {/* MEDICINES */}

              <div className="col-md-6 col-xl-3">

                <div
                  className="p-3 rounded-4 h-100"
                  style={{
                    background:
                      "#f8f9fb",
                  }}
                >

                  <div className="small text-secondary mb-2">
                    💊 Medicines
                  </div>

                  <div className="fw-semibold">
                    {medicines.length}{" "}
                    {medicines.length === 1
                      ? "medicine"
                      : "medicines"}
                  </div>

                </div>

              </div>

            </div>

          </div>
        </div>

        {/* ====================================================
            GENERATE BUTTON
        ==================================================== */}

        {!hasExistingPlan && (
          <div
            className="card border-0 shadow-sm mb-4"
            style={{
              borderRadius:
                "22px",
            }}
          >
            <div className="card-body p-4 p-md-5 text-center">

              <div
                style={{
                  fontSize:
                    "60px",
                }}
              >
                🧠
              </div>

              <h3 className="fw-bold mt-3">
                Generate Your Personalized Plan
              </h3>

              <p
                className="text-secondary mx-auto"
                style={{
                  maxWidth:
                    "720px",
                }}
              >
                Generate an AI-assisted educational
                healthcare plan using the information
                connected to your current patient case.
              </p>

              <button
                type="button"
                className="btn btn-primary btn-lg px-5 mt-2"
                onClick={
                  generateRecommendations
                }
                disabled={
                  generating
                }
              >

                {generating ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                    />

                    Generating Plan...
                  </>
                ) : (
                  <>
                    ✨ Generate Personalized Plan
                  </>
                )}

              </button>

            </div>
          </div>
        )}

        {/* ====================================================
            PLAN RESULT
        ==================================================== */}

        {hasExistingPlan && (
          <>
            <div
              className="card border-0 shadow-sm mb-4"
              style={{
                borderRadius:
                  "22px",
              }}
            >
              <div className="card-body p-4">

                <div className="d-flex align-items-center gap-3">

                  <div
                    className="d-flex align-items-center justify-content-center"
                    style={{
                      width:
                        "58px",
                      height:
                        "58px",
                      borderRadius:
                        "18px",
                      background:
                        "#e8f7ef",
                      fontSize:
                        "28px",
                    }}
                  >
                    ✨
                  </div>

                  <div>

                    <div className="small text-success fw-bold">
                      PERSONALIZED PLAN READY
                    </div>

                    <h3 className="fw-bold mb-0">
                      Your Healthcare Recommendations
                    </h3>

                  </div>

                </div>

              </div>
            </div>

            {/* ==================================================
                RECOMMENDATION CARDS
            ================================================== */}

            <div className="row g-4">

              {recommendations.map(
                (
                  item,
                  index
                ) => {

                  const recommendation =
                    normalizeRecommendation(
                      item
                    );

                  return (
                    <div
                      className="col-12 col-md-6"
                      key={
                        `${index}-${recommendation.title}`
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

                          <div className="d-flex gap-3">

                            <div
                              className="d-flex align-items-center justify-content-center flex-shrink-0"
                              style={{
                                width:
                                  "48px",
                                height:
                                  "48px",
                                borderRadius:
                                  "15px",
                                background:
                                  "#eef3ff",
                                fontSize:
                                  "22px",
                              }}
                            >
                              ✓
                            </div>

                            <div>

                              {recommendation.category && (
                                <div className="small text-primary fw-bold mb-1">
                                  {recommendation.category}
                                </div>
                              )}

                              <h5 className="fw-bold mb-2">
                                {text(
                                  recommendation.title
                                )}
                              </h5>

                              <p className="text-secondary mb-0">
                                {text(
                                  recommendation.description
                                )}
                              </p>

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
                AI PLAN DETAILS
            ================================================== */}

            {plan && (
              <div
                className="card border-0 shadow-sm mt-4"
                style={{
                  borderRadius:
                    "22px",
                }}
              >
                <div className="card-body p-4">

                  <h4 className="fw-bold mb-3">
                    Healthcare Plan Summary
                  </h4>

                  {typeof plan === "string" ? (
                    <p className="text-secondary mb-0">
                      {plan}
                    </p>
                  ) : (
                    <pre
                      className="mb-0"
                      style={{
                        whiteSpace:
                          "pre-wrap",
                        fontFamily:
                          "inherit",
                        color:
                          "#495057",
                      }}
                    >
                      {JSON.stringify(
                        plan,
                        null,
                        2
                      )}
                    </pre>
                  )}

                </div>
              </div>
            )}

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

                    <div className="small text-primary fw-bold">
                      HEALTHCARE JOURNEY COMPLETE
                    </div>

                    <h4 className="fw-bold mb-1">
                      Review your complete case
                    </h4>

                    <p className="text-secondary mb-0">
                      Your symptoms, imaging,
                      healthcare facility,
                      prescription, medicines and
                      recommendations are connected.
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
                        goToDashboard
                      }
                    >
                      Open Dashboard →
                    </button>

                  </div>

                </div>

              </div>
            </div>
          </>
        )}

        {/* ====================================================
            NOTICE
        ==================================================== */}

        <div
          className="rounded-4 p-4 mt-4 mb-5"
          style={{
            background:
              "#fff8e1",
            border:
              "1px solid #ffe082",
          }}
        >

          <div className="d-flex gap-3">

            <div
              style={{
                fontSize:
                  "25px",
              }}
            >
              ⚠️
            </div>

            <div>

              <h6 className="fw-bold mb-2">
                Important Healthcare Notice
              </h6>

              <p className="text-secondary small mb-0">
                This personalized plan is AI-assisted
                educational information for research
                and demonstration purposes. It does not
                provide a definitive diagnosis, prescribe
                treatment, or replace evaluation by a
                qualified healthcare professional. Do not
                change medicines or treatment based only
                on these recommendations.
              </p>

            </div>

          </div>

        </div>

        <div className="text-center mb-4">

          <Link
            to="/dashboard"
            className="text-decoration-none"
          >
            ← Return to Dashboard
          </Link>

        </div>

      </div>
    </div>
  );
}

export default Recommendations;