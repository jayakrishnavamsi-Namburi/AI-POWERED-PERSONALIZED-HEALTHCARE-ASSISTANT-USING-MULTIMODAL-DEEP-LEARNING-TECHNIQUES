import api from "./api";

export const getFamily = async () => {
  const response = await api.get("/family");
  return response.data;
};

export const saveFamily = async (familyData) => {
  const response = await api.post("/family", familyData);
  return response.data;
};

export const addFamilyMember = async (memberData) => {
  const response = await api.post("/family/members", memberData);
  return response.data;
};

export const updateFamilyMember = async (memberId, memberData) => {
  const response = await api.put(`/family/members/${memberId}`, memberData);
  return response.data;
};

export const deleteFamilyMember = async (memberId) => {
  const response = await api.delete(`/family/members/${memberId}`);
  return response.data;
};

export const switchProfile = async (patientId) => {
  const response = await api.post("/family/switch-profile", { patientId });
  return response.data;
};

export const getFamilySummary = async () => {
  const response = await api.get("/family/summary");
  return response.data;
};
