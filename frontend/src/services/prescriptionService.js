import api from "./api";

// =========================================================
// ANALYZE PRESCRIPTION
// =========================================================

export const analyzePrescription = async ({
  file,
  doctorName = "",
  hospitalName = "",
  patientId = null,
}) => {
  if (!file) {
    throw new Error(
      "Please upload a prescription image."
    );
  }

  const formData = new FormData();
  formData.append("prescription", file);

  if (doctorName) {
    formData.append("doctorName", doctorName);
  }

  if (hospitalName) {
    formData.append("hospitalName", hospitalName);
  }

  if (patientId) {
    formData.append("patientId", patientId);
  }

  const response = await api.post(
    "/prescriptions/analyze",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

// =========================================================
// GET ALL PRESCRIPTIONS (FILTERED BY PATIENT)
// =========================================================

export const getPrescriptions = async (patientId = null) => {
  const response = await api.get(
    "/prescriptions",
    {
      params: patientId ? { patientId } : {},
    }
  );

  return response.data;
};

// =========================================================
// GET ONE PRESCRIPTION
// =========================================================

export const getPrescription = async (id) => {
  const response = await api.get(
    `/prescriptions/${id}`
  );

  return response.data;
};

// =========================================================
// DELETE PRESCRIPTION
// =========================================================

export const deletePrescription = async (id) => {
  const response = await api.delete(
    `/prescriptions/${id}`
  );

  return response.data;
};
