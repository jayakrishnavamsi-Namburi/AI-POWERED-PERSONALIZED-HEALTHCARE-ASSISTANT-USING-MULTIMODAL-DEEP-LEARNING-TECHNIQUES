// import axios from "axios";

// // =====================================================
// // API URL
// // =====================================================

// const API_URL = "http://localhost:5000/api/symptoms";

// // =====================================================
// // AXIOS INSTANCE
// // =====================================================

// const api = axios.create({
//   baseURL: API_URL,
// });

// // =====================================================
// // REQUEST INTERCEPTOR
// // =====================================================

// api.interceptors.request.use(
//   (config) => {
//     const token = localStorage.getItem("token");

//     if (token) {
//       config.headers.Authorization = `Bearer ${token}`;
//     }

//     // Do not manually set Content-Type for FormData
//     if (config.data instanceof FormData) {
//       delete config.headers["Content-Type"];
//     }

//     return config;
//   },
//   (error) => {
//     return Promise.reject(error);
//   }
// );

// // =====================================================
// // RESPONSE INTERCEPTOR
// // =====================================================

// api.interceptors.response.use(
//   (response) => {
//     return response;
//   },

//   (error) => {
//     console.error(
//       "Symptoms API Error:",
//       error.response?.data || error.message
//     );

//     return Promise.reject(error);
//   }
// );

// // =====================================================
// // NORMALIZE SYMPTOMS
// // =====================================================

// const normalizeSymptoms = (value) => {
//   // String
//   if (typeof value === "string") {
//     return value.trim();
//   }

//   // Array
//   if (Array.isArray(value)) {
//     return value
//       .map((item) => {
//         if (typeof item === "string") {
//           return item.trim();
//         }

//         if (
//           item &&
//           typeof item === "object"
//         ) {
//           return (
//             item.name ||
//             item.symptom ||
//             item.label ||
//             item.value ||
//             JSON.stringify(item)
//           );
//         }

//         return String(item);
//       })
//       .filter(Boolean)
//       .join(", ");
//   }

//   // Object
//   if (
//     value &&
//     typeof value === "object"
//   ) {
//     return (
//       value.name ||
//       value.symptom ||
//       value.label ||
//       value.value ||
//       ""
//     ).toString().trim();
//   }

//   return "";
// };

// // =====================================================
// // ANALYZE SYMPTOMS
// // =====================================================

// export const analyzeSymptoms = async ({
//   symptoms,
//   duration = "",
//   severity = "",
//   additionalInfo = "",
// } = {}) => {
//   try {
//     console.log(
//       "Original symptoms:",
//       symptoms
//     );

//     // Convert whatever frontend sends into a string
//     const normalizedSymptoms =
//       normalizeSymptoms(symptoms);

//     console.log(
//       "Normalized symptoms:",
//       normalizedSymptoms
//     );

//     if (!normalizedSymptoms) {
//       throw new Error(
//         "Please enter at least one symptom."
//       );
//     }

//     const payload = {
//       symptoms: normalizedSymptoms,
//       duration:
//         typeof duration === "string"
//           ? duration.trim()
//           : String(duration || ""),

//       severity:
//         typeof severity === "string"
//           ? severity.trim()
//           : String(severity || ""),

//       additionalInfo:
//         typeof additionalInfo === "string"
//           ? additionalInfo.trim()
//           : String(additionalInfo || ""),
//     };

//     console.log(
//       "Sending symptom analysis:",
//       payload
//     );

//     const response = await api.post(
//       "/analyze",
//       payload
//     );

//     console.log(
//       "Symptom analysis response:",
//       response.data
//     );

//     return response.data;
//   } catch (error) {
//     console.error(
//       "analyzeSymptoms error:",
//       error.response?.data || error.message
//     );

//     throw error;
//   }
// };

// // =====================================================
// // GET ALL SYMPTOMS
// // =====================================================

// export const getSymptoms = async () => {
//   try {
//     const response = await api.get("/");

//     console.log(
//       "Symptoms history response:",
//       response.data
//     );

//     return response.data;
//   } catch (error) {
//     console.error(
//       "getSymptoms error:",
//       error.response?.data || error.message
//     );

//     throw error;
//   }
// };

// // =====================================================
// // GET ONE SYMPTOM
// // =====================================================

// export const getSymptom = async (id) => {
//   try {
//     if (!id) {
//       throw new Error(
//         "Symptom ID is required."
//       );
//     }

//     const response = await api.get(
//       `/${id}`
//     );

//     return response.data;
//   } catch (error) {
//     console.error(
//       "getSymptom error:",
//       error.response?.data || error.message
//     );

//     throw error;
//   }
// };

// // =====================================================
// // DELETE SYMPTOM
// // =====================================================

// export const deleteSymptom = async (id) => {
//   try {
//     if (!id) {
//       throw new Error(
//         "Symptom ID is required."
//       );
//     }

//     const response = await api.delete(
//       `/${id}`
//     );

//     return response.data;
//   } catch (error) {
//     console.error(
//       "deleteSymptom error:",
//       error.response?.data || error.message
//     );

//     throw error;
//   }
// };

// // =====================================================
// // DEFAULT EXPORT
// // =====================================================

// export default api;


import axios from "axios";

// ============================================================
// API URL
// ============================================================

const API_URL = "http://localhost:5000/api";

// ============================================================
// AXIOS INSTANCE
// ============================================================

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ============================================================
// REQUEST INTERCEPTOR
// ============================================================

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ============================================================
// RESPONSE INTERCEPTOR
// ============================================================

api.interceptors.response.use(
  (response) => response,

  (error) => {
    console.error(
      "Symptoms API Error:",
      error.response?.data || error.message
    );

    return Promise.reject(error);
  }
);

// ============================================================
// NORMALIZE SYMPTOMS
// ============================================================

const normalizeSymptoms = (value) => {
  // String
  if (typeof value === "string") {
    return value.trim();
  }

  // Array
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") {
          return item.trim();
        }

        if (item && typeof item === "object") {
          return String(
            item.name ||
              item.symptom ||
              item.label ||
              item.value ||
              ""
          ).trim();
        }

        return String(item).trim();
      })
      .filter(Boolean)
      .join(", ");
  }

  // Object
  if (value && typeof value === "object") {
    return String(
      value.name ||
        value.symptom ||
        value.label ||
        value.value ||
        ""
    ).trim();
  }

  return "";
};

// ============================================================
// NORMALIZE TEXT
// ============================================================

const normalizeText = (value) => {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
};

// ============================================================
// ANALYZE SYMPTOMS
// ============================================================

export const analyzeSymptoms = async ({
  symptoms,
  duration = "",
  severity = "",
  additionalInfo = "",
  caseId = null,
} = {}) => {
  const normalizedSymptoms =
    normalizeSymptoms(symptoms);

  if (!normalizedSymptoms) {
    throw new Error(
      "Please enter at least one symptom."
    );
  }

  const payload = {
    symptoms: normalizedSymptoms,

    duration:
      normalizeText(duration),

    severity:
      normalizeText(severity),

    additionalInfo:
      normalizeText(additionalInfo),
  };

  // Include caseId when available
  if (caseId) {
    payload.caseId = caseId;
  }

  console.log(
    "Sending symptom analysis:",
    payload
  );

  try {
    const response = await api.post(
      "/symptoms/analyze",
      payload
    );

    console.log(
      "Symptom analysis response:",
      response.data
    );

    return response.data;
  } catch (error) {
    console.error(
      "analyzeSymptoms error:",
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to analyze symptoms."
    );
  }
};

// ============================================================
// PERSONALIZED SYMPTOM ANALYSIS
// ============================================================

export const analyzePersonalizedSymptoms = async ({
  caseId,
  symptoms,
  duration = "",
  severity = "",
  additionalInfo = "",
} = {}) => {
  if (!caseId) {
    throw new Error(
      "Patient case ID is required."
    );
  }

  const normalizedSymptoms =
    normalizeSymptoms(symptoms);

  if (!normalizedSymptoms) {
    throw new Error(
      "Please enter at least one symptom."
    );
  }

  const payload = {
    caseId,

    symptoms:
      normalizedSymptoms,

    duration:
      normalizeText(duration),

    severity:
      normalizeText(severity),

    additionalInfo:
      normalizeText(additionalInfo),
  };

  console.log(
    "Sending personalized symptom analysis:",
    payload
  );

  try {
    const response = await api.post(
      "/symptoms/analyze/personalized",
      payload
    );

    console.log(
      "Personalized symptom response:",
      response.data
    );

    return response.data;
  } catch (error) {
    console.error(
      "analyzePersonalizedSymptoms error:",
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to perform personalized symptom analysis."
    );
  }
};

// ============================================================
// SAVE SYMPTOMS TO PATIENT CASE
// ============================================================

export const saveSymptomsToCase = async ({
  caseId,
  symptoms,
  duration = "",
  severity = "",
  additionalInfo = "",
} = {}) => {
  if (!caseId) {
    throw new Error(
      "Patient case ID is required."
    );
  }

  const normalizedSymptoms =
    Array.isArray(symptoms)
      ? symptoms
          .map((item) =>
            String(item).trim()
          )
          .filter(Boolean)
      : normalizeSymptoms(symptoms)
          .split(",")
          .map((item) =>
            item.trim()
          )
          .filter(Boolean);

  if (
    normalizedSymptoms.length === 0
  ) {
    throw new Error(
      "At least one symptom is required."
    );
  }

  const payload = {
    symptoms:
      normalizedSymptoms,

    duration:
      normalizeText(duration),

    severity:
      normalizeText(severity),

    additionalInfo:
      normalizeText(additionalInfo),
  };

  console.log(
    "Saving symptoms to patient case:",
    caseId,
    payload
  );

  try {
    const response = await api.put(
      `/cases/${caseId}/symptoms`,
      payload
    );

    console.log(
      "Patient case symptoms saved:",
      response.data
    );

    return response.data;
  } catch (error) {
    console.error(
      "saveSymptomsToCase error:",
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to save symptoms to patient case."
    );
  }
};

// ============================================================
// SAVE SYMPTOM ANALYSIS TO PATIENT CASE
// ============================================================

export const saveSymptomAnalysisToCase = async ({
  caseId,
  analysis,
} = {}) => {
  if (!caseId) {
    throw new Error(
      "Patient case ID is required."
    );
  }

  if (!analysis) {
    throw new Error(
      "Symptom analysis is required."
    );
  }

  try {
    const response = await api.put(
      `/cases/${caseId}/symptom-analysis`,
      {
        analysis,
      }
    );

    console.log(
      "Symptom analysis saved to case:",
      response.data
    );

    return response.data;
  } catch (error) {
    console.error(
      "saveSymptomAnalysisToCase error:",
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to save symptom analysis."
    );
  }
};

// ============================================================
// GET ALL SYMPTOMS
// ============================================================

export const getSymptoms = async () => {
  try {
    const response = await api.get(
      "/symptoms"
    );

    console.log(
      "Symptoms history:",
      response.data
    );

    return response.data;
  } catch (error) {
    console.error(
      "getSymptoms error:",
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to load symptoms."
    );
  }
};

// ============================================================
// GET ONE SYMPTOM
// ============================================================

export const getSymptom = async (
  id
) => {
  if (!id) {
    throw new Error(
      "Symptom ID is required."
    );
  }

  try {
    const response = await api.get(
      `/symptoms/${id}`
    );

    return response.data;
  } catch (error) {
    console.error(
      "getSymptom error:",
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to load symptom."
    );
  }
};

// ============================================================
// DELETE SYMPTOM
// ============================================================

export const deleteSymptom = async (
  id
) => {
  if (!id) {
    throw new Error(
      "Symptom ID is required."
    );
  }

  try {
    const response = await api.delete(
      `/symptoms/${id}`
    );

    return response.data;
  } catch (error) {
    console.error(
      "deleteSymptom error:",
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Unable to delete symptom."
    );
  }
};

// ============================================================
// DEFAULT EXPORT
// ============================================================

export default {
  analyzeSymptoms,
  analyzePersonalizedSymptoms,
  saveSymptomsToCase,
  saveSymptomAnalysisToCase,
  getSymptoms,
  getSymptom,
  deleteSymptom,
};