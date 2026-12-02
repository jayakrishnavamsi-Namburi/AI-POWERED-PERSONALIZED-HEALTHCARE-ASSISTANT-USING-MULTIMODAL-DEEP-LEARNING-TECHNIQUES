import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api";

/* ============================================================
   HEALTHCARE JOURNEY
   Progress is calculated from real case data, not only backend status.
============================================================ */

const STEPS = [
  {
    key: "profile",
    label: "Patient Case",
    short: "Case",
    icon: "👤",
    route: "/patient-case",
  },
  {
    key: "symptoms",
    label: "Symptoms",
    short: "Symptoms",
    icon: "🩺",
    route: "/symptoms",
  },
  {
    key: "imaging",
    label: "Medical Imaging",
    short: "Imaging",
    icon: "🩻",
    route: "/mri",
  },
  {
    key: "hospital",
    label: "Recommended Hospital",
    short: "Hospital",
    icon: "🏥",
    route: "/hospitals",
  },
  {
    key: "prescription",
    label: "Prescription",
    short: "Prescription",
    icon: "📄",
    route: "/prescriptions",
  },
  {
    key: "medication",
    label: "Medication",
    short: "Medicine",
    icon: "💊",
    route: "/medicines",
  },
  {
    key: "completed",
    label: "Completed",
    short: "Complete",
    icon: "✅",
    route: "/dashboard",
  },
];

/* ============================================================
   HELPERS
============================================================ */

const first = (...values) =>
  values.find(
    (value) =>
      value !== undefined &&
      value !== null &&
      value !== ""
  );

const arr = (value) =>
  Array.isArray(value) ? value : [];

const text = (
  value,
  fallback = "Not provided"
) => {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return fallback;
  }

  if (Array.isArray(value)) {
    return (
      value
        .map((item) =>
          typeof item === "object"
            ? item?.name ||
              item?.label ||
              item?.symptom ||
              item?.medicineName ||
              item?.text ||
              ""
            : String(item)
        )
        .filter(Boolean)
        .join(", ") || fallback
    );
  }

  if (typeof value === "object") {
    return (
      value.name ||
      value.label ||
      value.text ||
      value.message ||
      value.title ||
      JSON.stringify(value)
    );
  }

  return String(value);
};

const dateTime = (value) => {
  if (!value) {
    return "Date not available";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return text(value);
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const confidence = (value) => {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return "";
  }

  const number = Number(value);

  if (Number.isNaN(number)) {
    return String(value);
  }

  return `${
    number <= 1
      ? Math.round(number * 100)
      : Math.round(number)
  }%`;
};

const caseFromResponse = (response) =>
  response?.patientCase ||
  response?.case ||
  response?.activeCase ||
  response?.data?.patientCase ||
  response?.data?.case ||
  response?.data?.activeCase ||
  (response?.data?._id
    ? response.data
    : null) ||
  (response?._id ? response : null);

const symptomsOf = (currentCase) =>
  arr(
    first(
      currentCase?.symptoms,
      currentCase?.currentSymptoms
    )
  );

const reportsOf = (currentCase) =>
  arr(
    first(
      currentCase?.medicalReports,
      currentCase?.reports
    )
  );

const medicinesOf = (currentCase) =>
  arr(
    first(
      currentCase?.medicines,
      currentCase?.medications
    )
  );

const recommendationsOf = (currentCase) =>
  arr(
    first(
      currentCase?.recommendations,
      currentCase?.personalizedRecommendations
    )
  );

const hospitalOf = (currentCase) =>
  currentCase?.selectedHospital ||
  currentCase?.hospital ||
  null;

const scanOf = (currentCase) => {
  const mri =
    currentCase?.mriAnalysis ||
    currentCase?.mriResult;

  if (mri) {
    return {
      type: "MRI",
      result: first(
        mri.prediction,
        mri.diagnosis,
        mri.className,
        mri.result,
        mri.label,
        mri.summary
      ),
      confidence: first(
        mri.confidence,
        mri.probability
      ),
      raw: mri,
    };
  }

  const xray =
    currentCase?.xrayAnalysis ||
    currentCase?.xrayResult;

  if (xray) {
    return {
      type: "X-Ray",
      result: first(
        xray.prediction,
        xray.diagnosis,
        xray.className,
        xray.result,
        xray.label,
        xray.summary
      ),
      confidence: first(
        xray.confidence,
        xray.probability
      ),
      raw: xray,
    };
  }

  const report = reportsOf(currentCase)[0];

  if (report) {
    return {
      type: "Medical Report",
      result: first(
        report.prediction,
        report.diagnosis,
        report.result,
        report.summary,
        report.title,
        "Report uploaded"
      ),
      confidence: first(
        report.confidence,
        report.probability
      ),
      raw: report,
    };
  }

  return null;
};

/* ============================================================
   PATIENT CASE
============================================================ */

const PatientCase = () => {
  const navigate = useNavigate();
  const location = useLocation();

  /* ----------------------------------------------------------
     DATA COMING FROM PREVIOUS PAGES
  ---------------------------------------------------------- */

  const navigationState =
    location?.state || {};

  const incomingCase =
    navigationState.patientCase ||
    navigationState.caseContext ||
    navigationState.case ||
    null;

  const incomingPrescription =
    navigationState.prescription ||
    null;

  const incomingMedicines =
    Array.isArray(
      navigationState.medicines
    )
      ? navigationState.medicines
      : [];

  const incomingHospital =
    navigationState.selectedHospital ||
    navigationState.hospital ||
    null;

  const incomingSymptoms =
    navigationState.symptoms ||
    null;

  const incomingScan =
    navigationState.scan ||
    null;

  const incomingRecommendations =
    navigationState.recommendations ||
    null;

  /* ----------------------------------------------------------
     STATE
  ---------------------------------------------------------- */

  const [patientCase, setPatientCase] =
    useState(incomingCase);

  const [loading, setLoading] =
    useState(!incomingCase);

  const [saving, setSaving] =
    useState(false);

  const [editing, setEditing] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [form, setForm] = useState({
    age: "",
    gender: "",
    medicalHistory: "",
    previousSymptoms: "",
    allergies: "",
    currentMedicines: "",
  });

  /* ==========================================================
     MERGE SERVER + NAVIGATION DATA

     This prevents Prescription/Medicine/Hospital information
     from disappearing when returning to Patient Case.
  ========================================================== */

  const mergeCase = (
    server,
    incoming
  ) => {
    const s = server || {};
    const i = incoming || {};

    const merged = {
      ...i,
      ...s,
    };

    if (
      incomingPrescription &&
      !s.prescription
    ) {
      merged.prescription =
        incomingPrescription;
    }

    if (
      incomingMedicines.length > 0 &&
      (
        !Array.isArray(s.medicines) ||
        s.medicines.length === 0
      )
    ) {
      merged.medicines =
        incomingMedicines;
    }

    if (
      incomingHospital &&
      !s.selectedHospital
    ) {
      merged.selectedHospital =
        incomingHospital;
    }

    if (
      incomingSymptoms &&
      (
        !Array.isArray(s.symptoms) ||
        s.symptoms.length === 0
      )
    ) {
      merged.symptoms =
        Array.isArray(incomingSymptoms)
          ? incomingSymptoms
          : String(incomingSymptoms)
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean);
    }

    if (
      incomingScan &&
      !s.mriAnalysis &&
      !s.xrayAnalysis
    ) {
      if (
        incomingScan.type === "MRI"
      ) {
        merged.mriAnalysis =
          incomingScan.raw ||
          incomingScan;
      }

      if (
        incomingScan.type === "X-Ray"
      ) {
        merged.xrayAnalysis =
          incomingScan.raw ||
          incomingScan;
      }
    }

    if (
      incomingRecommendations &&
      (
        !Array.isArray(
          s.recommendations
        ) ||
        s.recommendations.length === 0
      )
    ) {
      merged.recommendations =
        Array.isArray(
          incomingRecommendations
        )
          ? incomingRecommendations
          : [
              String(
                incomingRecommendations
              ),
            ];
    }

    return merged;
  };

  /* ==========================================================
     API
  ========================================================== */

  const request = async (
    endpoint,
    options = {}
  ) => {
    const token =
      localStorage.getItem("token");

    if (!token) {
      const authError =
        new Error("AUTH_REQUIRED");

      authError.status = 401;

      throw authError;
    }

    const response = await fetch(
      `${API}${endpoint}`,
      {
        ...options,
        headers: {
          "Content-Type":
            "application/json",
          Authorization:
            `Bearer ${token}`,
          ...(options.headers || {}),
        },
      }
    );

    let data = {};

    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok) {
      const requestError =
        new Error(
          data?.message ||
            data?.error ||
            `Request failed with status ${response.status}`
        );

      requestError.status =
        response.status;

      throw requestError;
    }

    return data;
  };

  /* ==========================================================
     FORM DATA
  ========================================================== */

  const populate = (
    currentCase
  ) => {
    const patient =
      currentCase?.patientSnapshot ||
      currentCase?.profile ||
      {};

    const convert = (value) => {
      if (Array.isArray(value)) {
        return value
          .map((item) =>
            typeof item ===
            "object"
              ? item?.name ||
                item?.label ||
                item?.symptom ||
                item?.medicineName ||
                item?.text ||
                ""
              : String(item)
          )
          .filter(Boolean)
          .join(", ");
      }

      if (
        value !== undefined &&
        value !== null
      ) {
        return String(value);
      }

      return "";
    };

    setForm({
      age:
        patient.age == null
          ? ""
          : String(patient.age),

      gender:
        patient.gender || "",

      medicalHistory:
        convert(
          patient.medicalHistory
        ),

      previousSymptoms:
        convert(
          patient.previousSymptoms
        ),

      allergies:
        convert(
          patient.allergies
        ),

      currentMedicines:
        convert(
          patient.currentMedicines
        ),
    });
  };

  /* ==========================================================
     INITIAL NAVIGATION DATA
  ========================================================== */

  useEffect(() => {
    if (incomingCase) {
      const merged =
        mergeCase(
          null,
          incomingCase
        );

      setPatientCase(merged);
      populate(merged);
      setLoading(false);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ==========================================================
     LOAD CURRENT SERVER CASE
  ========================================================== */

  useEffect(() => {
    let alive = true;

    const load = async () => {
      try {
        if (!incomingCase) {
          setLoading(true);
        }

        setError("");

        const response =
          await request(
            "/cases/current"
          );

        if (!alive) return;

        const serverCase =
          caseFromResponse(response);

        if (serverCase) {
          const merged =
            mergeCase(
              serverCase,
              incomingCase
            );

          setPatientCase(merged);
          populate(merged);
          setEditing(false);
        } else if (
          !incomingCase
        ) {
          setPatientCase(null);
          setEditing(true);
        }
      } catch (err) {
        if (!alive) return;

        console.error(
          "Load patient case error:",
          err
        );

        if (
          err.status === 401
        ) {
          localStorage.removeItem(
            "token"
          );

          localStorage.removeItem(
            "user"
          );

          navigate(
            "/login",
            {
              replace: true,
              state: {
                message:
                  "Your session has expired. Please login again.",
              },
            }
          );

          return;
        }

        if (incomingCase) {
          const merged =
            mergeCase(
              null,
              incomingCase
            );

          setPatientCase(merged);
          populate(merged);
          setEditing(false);

          setError(
            "Showing the case from the previous step. The latest server data could not be refreshed."
          );
        } else if (
          err.status === 404
        ) {
          setPatientCase(null);
          setEditing(true);
        } else {
          setError(
            err.message ||
              "Unable to load your healthcare case."
          );
        }
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      alive = false;
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ==========================================================
     CASE DATA
  ========================================================== */

  const symptoms = useMemo(
    () =>
      symptomsOf(
        patientCase
      ),
    [patientCase]
  );

  const reports = useMemo(
    () =>
      reportsOf(
        patientCase
      ),
    [patientCase]
  );

  const medicines = useMemo(
    () =>
      medicinesOf(
        patientCase
      ),
    [patientCase]
  );

  const recommendations =
    useMemo(
      () =>
        recommendationsOf(
          patientCase
        ),
      [patientCase]
    );

  const hospital = useMemo(
    () =>
      hospitalOf(
        patientCase
      ),
    [patientCase]
  );

  const scan = useMemo(
    () =>
      scanOf(
        patientCase
      ),
    [patientCase]
  );

  const patient =
    patientCase?.patientSnapshot ||
    patientCase?.profile ||
    {};

  /* ==========================================================
     ⭐ DYNAMIC JOURNEY PROGRESS ⭐

     DO NOT USE patientCase.status HERE.

     Every stage is checked against the actual patient-case
     data. This fixes the problem where the UI remained at 50%
     even though Prescription was already added.
  ========================================================== */

  const completed = [
    /* 1. Patient Case */
    !!(
      patientCase?._id ||
      patientCase?.id
    ),

    /* 2. Symptoms */
    symptoms.length > 0 ||
      (
        Array.isArray(
          incomingSymptoms
        ) &&
        incomingSymptoms.length > 0
      ) ||
      (
        typeof incomingSymptoms ===
          "string" &&
        incomingSymptoms.trim()
          .length > 0
      ),

    /* 3. Imaging */
    !!patientCase?.mriAnalysis ||
      !!patientCase?.mriResult ||
      !!patientCase?.xrayAnalysis ||
      !!patientCase?.xrayResult ||
      reports.length > 0 ||
      !!incomingScan,

    /* 4. Hospital */
    !!hospital?.name ||
      !!hospital?._id ||
      !!incomingHospital?.name ||
      !!incomingHospital?._id,

    /* 5. Prescription */
    !!patientCase?.prescription ||
      !!incomingPrescription,

    /* 6. Medicine */
    medicines.length > 0 ||
      incomingMedicines.length > 0,

    /* 7. Completed / Recommendations */
    recommendations.length > 0 ||
      (
        Array.isArray(
          incomingRecommendations
        ) &&
        incomingRecommendations.length > 0
      ) ||
      patientCase?.status ===
        "completed",
  ].map(Boolean);

  /* ==========================================================
     PROGRESS
  ========================================================== */

  const completedCount =
    completed.filter(Boolean).length;

  const progress = Math.round(
    (
      completedCount /
      STEPS.length
    ) * 100
  );

  /* ==========================================================
     CURRENT STAGE

     First incomplete step becomes the current stage.
  ========================================================== */

  const firstIncomplete =
    completed.findIndex(
      (item) => !item
    );

  const currentIndex =
    firstIncomplete === -1
      ? STEPS.length - 1
      : firstIncomplete;

  const currentKey =
    STEPS[currentIndex]?.key ||
    "profile";

  /* ==========================================================
     CASE CONTEXT
  ========================================================== */

  const caseContext =
    useMemo(
      () =>
        [
          scan?.result,
          text(
            symptoms,
            ""
          ),
        ]
          .filter(Boolean)
          .join(" • "),
      [scan, symptoms]
    );

  /* ==========================================================
     NAVIGATION STATE

     Every page receives the complete case context.
  ========================================================== */

  const journeyState = {
    patientCase,
    caseContext:
      patientCase,

    symptoms,
    scan,

    hospital,
    selectedHospital:
      hospital,

    prescription:
      patientCase?.prescription ||
      incomingPrescription ||
      null,

    medicines:
      medicines.length > 0
        ? medicines
        : incomingMedicines,

    recommendations,
  };

  const go = (route) => {
    navigate(
      route,
      {
        state:
          journeyState,
      }
    );
  };

  /* ==========================================================
     NEXT STEP
  ========================================================== */

  const nextSteps = {
    profile: [
      "Tell us about your symptoms",
      "Record your current symptoms so they can be connected to this patient case.",
      "Enter Symptoms",
      "/symptoms",
      "🩺",
    ],

    symptoms: [
      "Continue with medical imaging",
      "Continue with X-Ray, MRI, or medical report analysis.",
      "Continue to Imaging",
      "/mri",
      "🩻",
    ],

    imaging: [
      "Find the right healthcare facility",
      "Use your symptoms and scan context to find suitable hospitals.",
      "Find Hospitals",
      "/hospitals",
      "🏥",
    ],

    hospital: [
      "Connect your prescription",
      "Upload or review your prescription and connect the medicines to this case.",
      "Open Prescription",
      "/prescriptions",
      "📄",
    ],

    prescription: [
      "Review your medicines",
      "Review the medicines extracted from your prescription and continue.",
      "View Medicines",
      "/medicines",
      "💊",
    ],

    medication: [
      "Continue to personalized recommendations",
      "Review personalized healthcare recommendations based on your connected case.",
      "View Recommendations",
      "/recommendations",
      "💡",
    ],

    completed: [
      "Healthcare journey completed",
      "Your connected case is complete. Review all information from the dashboard.",
      "Open Dashboard",
      "/dashboard",
      "✅",
    ],
  };

  const next =
    nextSteps[currentKey] ||
    nextSteps.profile;

  const handleNext = () => {
    go(next[3]);
  };

  /* ==========================================================
     FORM
  ========================================================== */

  const handleChange = (
    event
  ) => {
    const {
      name,
      value,
    } = event.target;

    setForm(
      (previous) => ({
        ...previous,
        [name]: value,
      })
    );

    setError("");
    setSuccess("");
  };

  const submit = async (
    event
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const age =
      Number(form.age);

    if (
      !form.age ||
      !Number.isFinite(age) ||
      age < 1 ||
      age > 120
    ) {
      setError(
        "Please enter a valid age between 1 and 120."
      );
      return;
    }

    if (!form.gender) {
      setError(
        "Please select your gender."
      );
      return;
    }

    try {
      setSaving(true);

      const payload = {
        age,
        gender: form.gender,

        medicalHistory:
          form.medicalHistory.trim(),

        previousSymptoms:
          form.previousSymptoms.trim(),

        allergies:
          form.allergies.trim(),

        currentMedicines:
          form.currentMedicines.trim(),
      };

      /* CREATE */

      if (!patientCase) {
        const response =
          await request(
            "/cases",
            {
              method: "POST",
              body: JSON.stringify({
                title:
                  "My Healthcare Case",
                ...payload,
              }),
            }
          );

        const created =
          caseFromResponse(
            response
          );

        if (!created) {
          throw new Error(
            "Patient case was created, but the server did not return the case."
          );
        }

        setPatientCase(
          created
        );

        populate(created);

        setEditing(false);

        setSuccess(
          "Your patient case has been created successfully."
        );

        setTimeout(() => {
          navigate(
            "/symptoms",
            {
              state: {
                patientCase:
                  created,
                caseContext:
                  created,
              },
            }
          );
        }, 500);

        return;
      }

      /* UPDATE */

      const caseId =
        patientCase._id ||
        patientCase.id;

      if (!caseId) {
        throw new Error(
          "Patient case ID is missing."
        );
      }

      const response =
        await request(
          `/cases/${caseId}/profile`,
          {
            method: "PUT",
            body:
              JSON.stringify(
                payload
              ),
          }
        );

      const updated =
        caseFromResponse(
          response
        );

      const merged =
        updated
          ? mergeCase(
              updated,
              patientCase
            )
          : patientCase;

      setPatientCase(
        merged
      );

      populate(merged);

      setEditing(false);

      setSuccess(
        "Your patient profile has been updated successfully."
      );
    } catch (err) {
      console.error(
        "Save patient profile error:",
        err
      );

      if (
        err.status === 401
      ) {
        localStorage.removeItem(
          "token"
        );

        localStorage.removeItem(
          "user"
        );

        navigate(
          "/login",
          {
            replace: true,
          }
        );

        return;
      }

      setError(
        err.message ||
          "Unable to save your patient profile."
      );
    } finally {
      setSaving(false);
    }
  };

  /* ==========================================================
     LOADING
  ========================================================== */

  if (loading) {
    return (
      <div
        className="min-vh-100 d-flex align-items-center justify-content-center"
        style={{
          background:
            "#f6f9fc",
        }}
      >
        <div className="text-center">
          <div
            className="spinner-border text-primary mb-3"
            style={{
              width: "3rem",
              height: "3rem",
            }}
          />

          <h4 className="fw-bold">
            Loading your patient case...
          </h4>

          <p className="text-muted">
            Preparing your personalized healthcare journey.
          </p>
        </div>
      </div>
    );
  }

  /* ==========================================================
     NEW USER / EDIT PROFILE
  ========================================================== */

  if (
    !patientCase ||
    editing
  ) {
    return (
      <ProfileForm
        form={form}
        error={error}
        success={success}
        saving={saving}
        patientCase={
          patientCase
        }
        onChange={
          handleChange
        }
        onSubmit={
          submit
        }
        onCancel={() => {
          populate(
            patientCase
          );
          setEditing(false);
          setError("");
          setSuccess("");
        }}
        onDashboard={() =>
          navigate(
            "/dashboard"
          )
        }
      />
    );
  }

  /* ==========================================================
     EXISTING PATIENT CASE
  ========================================================== */

  return (
    <div
      className="min-vh-100 py-4 py-md-5"
      style={{
        background:
          "#f6f9fc",
      }}
    >
      <div className="container">

        {/* HEADER */}

        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-4">

          <div>
            <div className="d-flex flex-wrap gap-2 mb-2">

              <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2">
                PERSONALIZED HEALTHCARE
              </span>

              <span className="badge bg-success-subtle text-success rounded-pill px-3 py-2">
                ● Active Case
              </span>

            </div>

            <h1 className="fw-bold mb-1">
              {patientCase.title ||
                "My Healthcare Case"}
            </h1>

            <p className="text-muted mb-0">
              Patient case created / updated:{" "}
              <strong>
                {dateTime(
                  first(
                    patientCase.updatedAt,
                    patientCase.createdAt,
                    patientCase.caseDate,
                    patientCase.visitDate,
                    patientCase.date
                  )
                )}
              </strong>
            </p>
          </div>

          <div className="d-flex gap-2">

            <button
              className="btn btn-outline-primary"
              onClick={() =>
                navigate(
                  "/dashboard",
                  {
                    state:
                      journeyState,
                  }
                )
              }
            >
              Dashboard
            </button>

            <button
              className="btn btn-outline-secondary"
              onClick={() => {
                localStorage.removeItem(
                  "token"
                );

                localStorage.removeItem(
                  "user"
                );

                navigate(
                  "/login",
                  {
                    replace: true,
                  }
                );
              }}
            >
              Logout
            </button>

          </div>
        </div>

        {error && (
          <div className="alert alert-warning border-0 rounded-4">
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success border-0 rounded-4">
            ✓ {success}
          </div>
        )}

        {/* ======================================================
            HEALTHCARE JOURNEY
        ====================================================== */}

        <div className="card border-0 shadow-sm rounded-4 mb-4">

          <div className="card-body p-4">

            <div className="d-flex justify-content-between align-items-center mb-3">

              <div>
                <h4 className="fw-bold mb-1">
                  Your Healthcare Journey
                </h4>

                <p className="text-muted small mb-0">
                  Current stage:{" "}
                  <strong>
                    {
                      STEPS[
                        currentIndex
                      ]?.label
                    }
                  </strong>
                </p>
              </div>

              <span className="badge bg-primary rounded-pill px-3 py-2">
                {progress}% Complete
              </span>

            </div>

            {/* PROGRESS BAR */}

            <div
              className="progress mb-4"
              style={{
                height: "10px",
              }}
            >
              <div
                className="progress-bar"
                role="progressbar"
                aria-valuenow={
                  progress
                }
                aria-valuemin="0"
                aria-valuemax="100"
                style={{
                  width:
                    `${progress}%`,
                  transition:
                    "width .4s ease",
                }}
              />
            </div>

            {/* STEPS */}

            <div className="row g-2">

              {STEPS.map(
                (
                  step,
                  index
                ) => {

                  const done =
                    completed[
                      index
                    ];

                  const current =
                    index ===
                    currentIndex;

                  return (
                    <div
                      className="col-6 col-md"
                      key={
                        step.key
                      }
                    >

                      <button
                        type="button"
                        className="w-100 border-0 bg-transparent p-0"
                        onClick={() =>
                          go(
                            step.route
                          )
                        }
                      >

                        <div
                          className="text-center rounded-4 p-3"
                          style={{
                            background:
                              current
                                ? "#e7f1ff"
                                : done
                                  ? "#eaf8ef"
                                  : "#f8f9fa",

                            border:
                              current
                                ? "1px solid #86b7fe"
                                : done
                                  ? "1px solid #b7e4c7"
                                  : "1px solid #e9ecef",

                            minHeight:
                              "100px",
                          }}
                        >

                          <div
                            style={{
                              fontSize:
                                "25px",
                            }}
                          >
                            {done
                              ? "✓"
                              : step.icon}
                          </div>

                          <div
                            className={
                              `small mt-1 ${
                                current
                                  ? "fw-bold text-primary"
                                  : done
                                    ? "fw-semibold text-success"
                                    : "text-muted"
                              }`
                            }
                          >
                            {
                              step.short
                            }
                          </div>

                        </div>

                      </button>

                    </div>
                  );
                }
              )}

            </div>

          </div>

        </div>

        {/* ======================================================
            NEXT STEP
        ====================================================== */}

        <div className="card border-0 shadow-sm rounded-4 mb-4">

          <div
            className="card-body p-4 p-md-5"
            style={{
              borderLeft:
                "5px solid #0d6efd",
            }}
          >

            <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center gap-4">

              <div
                className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center"
                style={{
                  width: "64px",
                  height: "64px",
                  fontSize: "29px",
                }}
              >
                {next[4]}
              </div>

              <div className="flex-grow-1">

                <span className="badge bg-primary-subtle text-primary rounded-pill mb-2">
                  NEXT STEP
                </span>

                <h3 className="fw-bold mb-2">
                  {next[0]}
                </h3>

                <p className="text-muted mb-0">
                  {next[1]}
                </p>

              </div>

              <button
                className="btn btn-primary btn-lg px-4 fw-semibold"
                onClick={
                  handleNext
                }
              >
                {next[2]} →
              </button>

            </div>

          </div>

        </div>

        {/* ======================================================
            PATIENT SUMMARY
        ====================================================== */}

        <Section
          title="👤 Patient Case Summary"
          action="Edit Profile"
          onAction={() => {
            populate(
              patientCase
            );
            setEditing(true);
          }}
        >

          <div className="row g-3">

            <Info
              label="Age"
              value={
                patient.age
                  ? `${patient.age} years`
                  : "Not provided"
              }
            />

            <Info
              label="Gender"
              value={
                patient.gender
              }
            />

            <Info
              label="Allergies"
              value={
                patient.allergies ||
                "None recorded"
              }
            />

            <Info
              label="Current Medicines"
              value={
                patient.currentMedicines ||
                "None recorded"
              }
            />

          </div>

          <div className="row g-3 mt-1">

            <Box
              label="Medical History"
              value={
                patient.medicalHistory ||
                "No medical history recorded."
              }
            />

            <Box
              label="Previous Symptoms"
              value={
                patient.previousSymptoms ||
                "No previous symptoms recorded."
              }
            />

          </div>

        </Section>

        {/* ======================================================
            SYMPTOMS
        ====================================================== */}

        <Section
          title="🩺 Symptoms"
          action="Open Symptoms"
          onAction={() =>
            go("/symptoms")
          }
        >

          {symptoms.length ? (

            <div className="d-flex flex-wrap gap-2">

              {symptoms.map(
                (
                  symptom,
                  index
                ) => (
                  <span
                    className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2"
                    key={index}
                  >
                    {text(
                      symptom
                    )}
                  </span>
                )
              )}

            </div>

          ) : (

            <Empty>
              No symptoms are connected to this patient case yet.
            </Empty>

          )}

        </Section>

        {/* ======================================================
            IMAGING
        ====================================================== */}

        <Section
          title="🩻 Medical Imaging"
          action="Open Imaging"
          onAction={() =>
            go("/mri")
          }
        >

          <div className="row g-3">

            <Imaging
              title="MRI Analysis"
              icon="🧠"
              data={
                patientCase.mriAnalysis ||
                patientCase.mriResult
              }
              onOpen={() =>
                go("/mri")
              }
            />

            <Imaging
              title="X-Ray Analysis"
              icon="🫁"
              data={
                patientCase.xrayAnalysis ||
                patientCase.xrayResult
              }
              onOpen={() =>
                go("/mri")
              }
            />

          </div>

          {reports.length > 0 && (

            <div className="mt-3 p-3 rounded-4 bg-light">

              <small className="text-muted d-block">
                Medical Reports
              </small>

              <strong>
                {reports.length} report(s)
                connected
              </strong>

            </div>

          )}

        </Section>

        {/* ======================================================
            HOSPITAL
        ====================================================== */}

        <Section
          title="🏥 Recommended / Selected Hospital"
          action="Open Hospitals"
          onAction={() =>
            go("/hospitals")
          }
        >

          {hospital ? (

            <div className="border rounded-4 p-4">

              <h5 className="fw-bold mb-2">
                {
                  hospital.name ||
                  "Hospital selected"
                }
              </h5>

              {hospital.address && (
                <p className="text-muted mb-2">
                  📍{" "}
                  {
                    hospital.address
                  }
                </p>
              )}

              {hospital.phone && (
                <p className="text-muted mb-0">
                  📞{" "}
                  {
                    hospital.phone
                  }
                </p>
              )}

            </div>

          ) : (

            <Empty>
              No hospital has been connected to this case yet.
            </Empty>

          )}

        </Section>

        {/* ======================================================
            PRESCRIPTION
        ====================================================== */}

        <Section
          title="📄 Prescription"
          action="Open Prescription"
          onAction={() =>
            go(
              "/prescriptions"
            )
          }
        >

          {(
            patientCase.prescription ||
            incomingPrescription
          ) ? (

            <div className="border rounded-4 p-4">

              <div className="row g-3">

                <Info
                  label="Doctor"
                  value={
                    patientCase
                      .prescription
                      ?.doctorName ||
                    patientCase
                      .prescription
                      ?.doctor ||
                    "Doctor information not available"
                  }
                />

                <Info
                  label="Hospital"
                  value={
                    patientCase
                      .prescription
                      ?.hospitalName ||
                    hospital?.name ||
                    "Hospital information not available"
                  }
                />

                <Info
                  label="Prescription Date"
                  value={
                    dateTime(
                      patientCase
                        .prescription
                        ?.prescriptionDate ||
                      patientCase
                        .prescription
                        ?.createdAt
                    )
                  }
                />

                <Info
                  label="Status"
                  value="Connected"
                />

              </div>

            </div>

          ) : (

            <Empty>
              No prescription has been connected to this case yet.
            </Empty>

          )}

        </Section>

        {/* ======================================================
            MEDICINES
        ====================================================== */}

        <Section
          title="💊 Medicines"
          action="Open Medicines"
          onAction={() =>
            go("/medicines")
          }
        >

          {medicines.length ? (

            <div className="row g-3">

              {medicines.map(
                (
                  medicine,
                  index
                ) => (

                  <div
                    className="col-md-6"
                    key={index}
                  >

                    <div className="border rounded-4 p-4 h-100">

                      <h6 className="fw-bold mb-3">
                        {text(
                          medicine?.medicineName ||
                            medicine?.name ||
                            medicine?.medicine,
                          "Medicine"
                        )}
                      </h6>

                      <p className="mb-1">
                        <small className="text-muted">
                          Dosage:
                        </small>{" "}
                        {text(
                          medicine?.dosage ||
                            medicine?.dose
                        )}
                      </p>

                      <p className="mb-1">
                        <small className="text-muted">
                          Frequency:
                        </small>{" "}
                        {text(
                          medicine?.frequency ||
                            medicine?.times
                        )}
                      </p>

                      <p className="mb-0">
                        <small className="text-muted">
                          Duration:
                        </small>{" "}
                        {text(
                          medicine?.duration ||
                            medicine?.days
                        )}
                      </p>

                    </div>

                  </div>

                )
              )}

            </div>

          ) : (

            <Empty>
              No medicines are connected to this patient case yet.
            </Empty>

          )}

        </Section>

        {/* ======================================================
            RECOMMENDATIONS
        ====================================================== */}

        <Section
          title="💡 Personalized Recommendations"
          action="Open Recommendations"
          onAction={() =>
            go(
              "/recommendations"
            )
          }
        >

          {recommendations.length ? (

            <div className="row g-3">

              {recommendations.map(
                (
                  recommendation,
                  index
                ) => (

                  <div
                    className="col-md-6"
                    key={index}
                  >

                    <div className="border rounded-4 p-3 h-100">

                      <strong className="text-primary me-2">
                        {index + 1}.
                      </strong>

                      {text(
                        recommendation
                      )}

                    </div>

                  </div>

                )
              )}

            </div>

          ) : (

            <Empty>
              Personalized recommendations have not been generated yet.
            </Empty>

          )}

        </Section>

        {/* ======================================================
            FINAL PROGRESS
        ====================================================== */}

        <div className="card border-0 shadow-sm rounded-4 mb-4">

          <div className="card-body p-4">

            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">

              <div>

                <h5 className="fw-bold mb-1">
                  Journey Progress
                </h5>

                <p className="text-muted mb-0">
                  {completedCount} of{" "}
                  {STEPS.length} stages
                  completed.
                </p>

              </div>

              <button
                className="btn btn-primary px-4"
                onClick={
                  handleNext
                }
              >
                {next[2]} →
              </button>

            </div>

          </div>

        </div>

        <div className="text-center pb-4">

          <button
            className="btn btn-link text-secondary"
            onClick={() =>
              navigate(
                "/dashboard",
                {
                  state:
                    journeyState,
                }
              )
            }
          >
            ← Back to Dashboard
          </button>

        </div>

      </div>
    </div>
  );
};

/* ============================================================
   PROFILE FORM
============================================================ */

const ProfileForm = ({
  form,
  error,
  success,
  saving,
  patientCase,
  onChange,
  onSubmit,
  onCancel,
  onDashboard,
}) => (
  <div
    className="min-vh-100 py-5"
    style={{
      background:
        "linear-gradient(135deg,#f5f9ff,#eef6ff)",
    }}
  >

    <div className="container">

      <div className="row justify-content-center">

        <div className="col-12 col-lg-8">

          <div className="text-center mb-4">

            <div
              className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-4 bg-primary text-white"
              style={{
                width: 82,
                height: 82,
                fontSize: 38,
              }}
            >
              👤
            </div>

            <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2">
              STEP 1 · PATIENT CASE
            </span>

            <h1 className="fw-bold mt-3">
              {patientCase
                ? "Update Your Patient Case"
                : "Create Your Patient Case"}
            </h1>

            <p className="text-muted">
              {patientCase
                ? "Keep your patient information accurate and up to date."
                : "Start your connected personalized healthcare journey."}
            </p>

          </div>

          {error && (
            <div className="alert alert-danger rounded-4">
              ⚠️ {error}
            </div>
          )}

          {success && (
            <div className="alert alert-success rounded-4">
              ✓ {success}
            </div>
          )}

          <div className="card border-0 shadow-sm rounded-4">

            <div className="card-body p-4 p-md-5">

              <h3 className="fw-bold">
                Patient Information
              </h3>

              <p className="text-muted">
                These details stay connected to symptoms, scans,
                hospitals, prescriptions and medicines.
              </p>

              <form
                onSubmit={
                  onSubmit
                }
              >

                <div className="row g-4">

                  <div className="col-md-6">

                    <label className="form-label fw-semibold">
                      Age *
                    </label>

                    <input
                      name="age"
                      type="number"
                      min="1"
                      max="120"
                      className="form-control form-control-lg"
                      value={
                        form.age
                      }
                      onChange={
                        onChange
                      }
                      disabled={
                        saving
                      }
                    />

                  </div>

                  <div className="col-md-6">

                    <label className="form-label fw-semibold">
                      Gender *
                    </label>

                    <select
                      name="gender"
                      className="form-select form-select-lg"
                      value={
                        form.gender
                      }
                      onChange={
                        onChange
                      }
                      disabled={
                        saving
                      }
                    >

                      <option value="">
                        Select gender
                      </option>

                      <option value="male">
                        Male
                      </option>

                      <option value="female">
                        Female
                      </option>

                      <option value="other">
                        Other
                      </option>

                    </select>

                  </div>

                </div>

                <Field
                  name="medicalHistory"
                  label="Medical History"
                  value={
                    form.medicalHistory
                  }
                  onChange={
                    onChange
                  }
                  disabled={
                    saving
                  }
                  rows={4}
                />

                <Field
                  name="previousSymptoms"
                  label="Previous Symptoms"
                  value={
                    form.previousSymptoms
                  }
                  onChange={
                    onChange
                  }
                  disabled={
                    saving
                  }
                  rows={3}
                />

                <Field
                  name="allergies"
                  label="Allergies"
                  value={
                    form.allergies
                  }
                  onChange={
                    onChange
                  }
                  disabled={
                    saving
                  }
                  rows={3}
                />

                <Field
                  name="currentMedicines"
                  label="Current Medicines"
                  value={
                    form.currentMedicines
                  }
                  onChange={
                    onChange
                  }
                  disabled={
                    saving
                  }
                  rows={3}
                />

                <div className="alert alert-info rounded-4 small">
                  🔗 Your profile is connected with symptoms,
                  imaging, hospitals, prescriptions, medicines
                  and personalized recommendations.
                </div>

                <div className="alert alert-warning rounded-4 small">
                  ⚠️ AI-assisted information for research and
                  demonstration only. It does not replace
                  professional medical diagnosis or treatment.
                </div>

                <div className="d-flex gap-3">

                  {patientCase && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-lg"
                      onClick={
                        onCancel
                      }
                    >
                      Cancel
                    </button>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary btn-lg flex-grow-1"
                    disabled={
                      saving
                    }
                  >
                    {saving
                      ? "Saving..."
                      : patientCase
                        ? "Save Profile Changes"
                        : "Create My Healthcare Case"}{" "}
                    →
                  </button>

                </div>

              </form>

            </div>

          </div>

          <div className="text-center mt-3">

            <button
              className="btn btn-link text-secondary"
              onClick={
                onDashboard
              }
            >
              ← Back to Dashboard
            </button>

          </div>

        </div>

      </div>

    </div>

  </div>
);

/* ============================================================
   SMALL COMPONENTS
============================================================ */

const Field = ({
  name,
  label,
  value,
  onChange,
  disabled,
  rows,
}) => (
  <div className="mb-3">

    <label className="form-label fw-semibold">
      {label}
    </label>

    <textarea
      name={name}
      className="form-control"
      rows={rows}
      value={value}
      onChange={onChange}
      disabled={disabled}
    />

  </div>
);

const Info = ({
  label,
  value,
}) => (
  <div className="col-6 col-md-3">

    <div className="bg-light rounded-4 p-3 h-100">

      <small className="text-muted d-block mb-1">
        {label}
      </small>

      <div className="fw-semibold">
        {text(value)}
      </div>

    </div>

  </div>
);

const Box = ({
  label,
  value,
}) => (
  <div className="col-md-6">

    <div className="bg-light rounded-4 p-3 h-100">

      <small className="text-muted d-block mb-1">
        {label}
      </small>

      <div className="fw-semibold">
        {text(value)}
      </div>

    </div>

  </div>
);

const Empty = ({
  children,
}) => (
  <div className="p-4 rounded-4 bg-light text-muted">
    {children}
  </div>
);

const Section = ({
  title,
  action,
  onAction,
  children,
}) => (
  <div className="card border-0 shadow-sm rounded-4 mb-4">

    <div className="card-body p-4">

      <div className="d-flex justify-content-between align-items-center gap-3 mb-4">

        <h4 className="fw-bold mb-0">
          {title}
        </h4>

        {action && (
          <button
            className="btn btn-sm btn-outline-primary"
            onClick={
              onAction
            }
          >
            {action}
          </button>
        )}

      </div>

      {children}

    </div>

  </div>
);

const Imaging = ({
  title,
  icon,
  data,
  onOpen,
}) => (
  <div className="col-md-6">

    <div className="border rounded-4 p-4 h-100">

      <div className="d-flex justify-content-between align-items-center mb-3">

        <h6 className="fw-bold mb-0">
          {icon} {title}
        </h6>

        <button
          className="btn btn-sm btn-outline-primary"
          onClick={
            onOpen
          }
        >
          Open
        </button>

      </div>

      {data ? (
        <>

          <small className="text-muted">
            Prediction
          </small>

          <div className="fw-semibold">
            {first(
              data.prediction,
              data.diagnosis,
              data.result,
              data.label,
              "Available"
            )}
          </div>

          {data.confidence !=
            null && (
            <div className="mt-2">

              <small className="text-muted">
                Confidence
              </small>

              <div className="fw-semibold">
                {confidence(
                  data.confidence
                )}
              </div>

            </div>
          )}

        </>
      ) : (

        <p className="text-muted small mb-0">
          No analysis connected to this case yet.
        </p>

      )}

    </div>

  </div>
);

export default PatientCase;