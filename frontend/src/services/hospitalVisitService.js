import api from "./api";

export const getHospitalVisits = async (patientId) => {
  const response = await api.get("/hospital-visits", {
    params: patientId ? { patientId } : {},
  });
  return response.data;
};

export const getHospitalVisit = async (id) => {
  const response = await api.get(`/hospital-visits/${id}`);
  return response.data;
};

export const createHospitalVisit = async (visitData) => {
  const response = await api.post("/hospital-visits", visitData);
  return response.data;
};

export const updateHospitalVisit = async (id, visitData) => {
  const response = await api.put(`/hospital-visits/${id}`, visitData);
  return response.data;
};

export const deleteHospitalVisit = async (id) => {
  const response = await api.delete(`/hospital-visits/${id}`);
  return response.data;
};
