import api from "./api";

export const getPatientTimeline = async (params = {}) => {
  const response = await api.get("/records/timeline", { params });
  return response.data;
};

export const getPatientSummary = async (patientId) => {
  const response = await api.get("/records/summary", {
    params: patientId ? { patientId } : {},
  });
  return response.data;
};
