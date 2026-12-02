import axios from "axios";

const API_URL = "http://localhost:5000/api/mri";

const api = axios.create({
  baseURL: API_URL,
});

// =====================================================
// ATTACH JWT TOKEN
// =====================================================

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Let Axios automatically create the multipart boundary
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }

    return config;
  },
  (error) => Promise.reject(error)
);


// =====================================================
// ANALYZE MRI
// =====================================================

export const analyzeMRI = async (file) => {
  if (!file) {
    throw new Error("Please select an MRI image.");
  }

  const formData = new FormData();

  formData.append("mri", file);

  const response = await api.post(
    "/analyze",
    formData
  );

  return response.data;
};


// =====================================================
// GET ALL MRI ANALYSES
// =====================================================

export const getMRIAnalyses = async () => {
  const response = await api.get("/");

  return response.data;
};


// =====================================================
// GET SINGLE MRI ANALYSIS
// =====================================================

export const getMRIAnalysis = async (id) => {
  const response = await api.get(`/${id}`);

  return response.data;
};


// =====================================================
// DELETE MRI ANALYSIS
// =====================================================

export const deleteMRIAnalysis = async (id) => {
  const response = await api.delete(`/${id}`);

  return response.data;
};


export default api;