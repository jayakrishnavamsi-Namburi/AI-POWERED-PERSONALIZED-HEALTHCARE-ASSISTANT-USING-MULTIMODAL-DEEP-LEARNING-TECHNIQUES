// import axios from "axios";

// const api = axios.create({
//   baseURL: "http://localhost:5000/api",
//   headers: {
//     "Content-Type": "application/json",
//   },
// });

// // Automatically attach JWT token
// api.interceptors.request.use(
//   (config) => {
//     const token = localStorage.getItem("token");

//     if (token) {
//       config.headers.Authorization = `Bearer ${token}`;
//     }

//     return config;
//   },
//   (error) => {
//     return Promise.reject(error);
//   }
// );

// export default api;



import axios from "axios";

// ==========================================
// AXIOS API INSTANCE
// ==========================================

const api = axios.create({
  baseURL: "http://localhost:5000/api",

  // DO NOT set Content-Type globally.
  // Axios will automatically choose the correct
  // Content-Type for JSON and FormData requests.
});

// ==========================================
// REQUEST INTERCEPTOR
// ==========================================

api.interceptors.request.use(
  (config) => {
    // ------------------------------------------
    // JWT TOKEN
    // ------------------------------------------

    const token =
      localStorage.getItem("token");

    if (token) {
      config.headers.Authorization =
        `Bearer ${token}`;
    }

    const activePatientId =
      localStorage.getItem("activePatientId");
    if (activePatientId) {
      config.headers["x-patient-id"] = activePatientId;
    }

    // ------------------------------------------
    // FORM DATA
    // ------------------------------------------

    if (config.data instanceof FormData) {
      // Let the browser/Axios set:
      // multipart/form-data; boundary=...
      //
      // Important: don't manually set it.
      delete config.headers["Content-Type"];
    }

    return config;
  },

  (error) => {
    return Promise.reject(error);
  }
);

// ==========================================
// RESPONSE INTERCEPTOR
// ==========================================

api.interceptors.response.use(
  (response) => {
    return response;
  },

  (error) => {
    // Log backend error during development
    console.error(
      "API Error:",
      error.response?.data || error.message
    );

    // Optional authentication handling
    if (error.response?.status === 401) {
      console.warn(
        "Authentication failed or token expired."
      );

      // Don't automatically redirect here yet.
      // We can add logout/redirect later.
    }

    return Promise.reject(error);
  }
);

export default api;

