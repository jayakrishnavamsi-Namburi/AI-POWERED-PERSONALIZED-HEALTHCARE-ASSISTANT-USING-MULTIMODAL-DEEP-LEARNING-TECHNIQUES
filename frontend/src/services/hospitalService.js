import api from "./api";

// ==========================================================
// HOSPITAL SERVICE
// ==========================================================
// Existing backend endpoints:
//
// POST /api/hospitals/recommend
// GET  /api/hospitals/nearby
//
// Personalized recommendation uses:
// 1. Patient symptoms
// 2. MRI / X-Ray scan result
// 3. Patient case context
// 4. Current location
//
// No backend route changes are required.
// ==========================================================


// ==========================================================
// HELPERS
// ==========================================================

const cleanText = (value) => {
  if (value === undefined || value === null) {
    return "";
  }

  if (typeof value === "string") {
    return value.trim();
  }

  return String(value).trim();
};


// ==========================================================
// EXTRACT SCAN PREDICTION
// ==========================================================

const extractScanPrediction = (scan) => {
  if (!scan) {
    return "";
  }

  if (typeof scan === "string") {
    return scan.trim();
  }

  const analysis =
    scan.analysis ||
    scan.result ||
    scan.mriResult ||
    scan.xrayResult ||
    null;

  const prediction =
    scan.prediction ||
    scan.diagnosis ||
    scan.finding ||
    scan.name ||
    scan.label ||
    scan.class ||
    analysis?.prediction ||
    analysis?.diagnosis ||
    analysis?.finding ||
    analysis?.label ||
    analysis?.class ||
    analysis?.mlPrediction?.class ||
    analysis?.mlPrediction?.label ||
    analysis?.mlPrediction?.prediction ||
    null;

  return cleanText(
    typeof prediction === "object"
      ? prediction.class ||
          prediction.label ||
          prediction.prediction ||
          prediction.name ||
          ""
      : prediction
  );
};


// ==========================================================
// EXTRACT SCAN CONFIDENCE
// ==========================================================

const extractScanConfidence = (scan) => {
  if (!scan || typeof scan === "string") {
    return null;
  }

  const analysis =
    scan.analysis ||
    scan.result ||
    scan.mriResult ||
    scan.xrayResult ||
    null;

  const prediction =
    scan.prediction ||
    scan.mlPrediction ||
    analysis?.prediction ||
    analysis?.mlPrediction ||
    null;

  const raw =
    scan.confidencePercent ??
    scan.confidence ??
    prediction?.confidencePercent ??
    prediction?.confidence ??
    analysis?.confidencePercent ??
    analysis?.confidence ??
    null;

  if (
    raw === null ||
    raw === undefined ||
    raw === ""
  ) {
    return null;
  }

  const number = Number(raw);

  if (!Number.isFinite(number)) {
    return null;
  }

  if (number <= 1) {
    return `${(number * 100).toFixed(2)}%`;
  }

  return `${number.toFixed(2)}%`;
};


// ==========================================================
// EXTRACT SCAN TYPE
// ==========================================================

const extractScanType = (scan) => {
  if (!scan || typeof scan === "string") {
    return "";
  }

  return cleanText(
    scan.type ||
      scan.scanType ||
      scan.modality ||
      scan.analysis?.type ||
      scan.analysis?.scanType ||
      ""
  );
};


// ==========================================================
// BUILD SCAN CONTEXT
// ==========================================================

const buildScanContext = (scan) => {
  if (!scan) {
    return "";
  }

  const type = extractScanType(scan);

  const prediction =
    extractScanPrediction(scan);

  const confidence =
    extractScanConfidence(scan);

  const parts = [];

  parts.push(
    type
      ? `${type} scan`
      : "Medical scan"
  );

  if (prediction) {
    parts.push(
      `result: ${prediction}`
    );
  }

  if (confidence) {
    parts.push(
      `confidence: ${confidence}`
    );
  }

  if (scan.summary) {
    parts.push(
      `summary: ${cleanText(scan.summary)}`
    );
  }

  if (
    scan.findings &&
    Array.isArray(scan.findings) &&
    scan.findings.length > 0
  ) {
    parts.push(
      `findings: ${scan.findings.join(", ")}`
    );
  }

  return parts.join(" | ");
};


// ==========================================================
// BUILD COMPLETE CLINICAL CONTEXT
// ==========================================================

const buildClinicalContext = ({
  symptoms,
  scan,
  patientCase,
}) => {
  const symptomText =
    cleanText(symptoms);

  const caseSymptoms =
    patientCase?.symptoms ||
    patientCase?.currentCase?.symptoms ||
    patientCase?.profile?.symptoms ||
    "";

  const finalSymptoms =
    symptomText ||
    cleanText(caseSymptoms);

  const scanText =
    buildScanContext(scan);

  const contextParts = [];

  if (finalSymptoms) {
    contextParts.push(
      `Patient symptoms: ${finalSymptoms}`
    );
  }

  if (scanText) {
    contextParts.push(
      `Medical imaging: ${scanText}`
    );
  }

  return contextParts.join("\n");
};


// ==========================================================
// RECOMMEND HOSPITALS
// ==========================================================
// POST /api/hospitals/recommend
//
// Uses:
// - symptoms
// - MRI/X-Ray result
// - patient case
// - latitude
// - longitude
// - radius
// ==========================================================

export const recommendHospitals = async ({
  symptoms,
  latitude,
  longitude,
  radius = 10000,
  scan = null,
  patientCase = null,
}) => {

  // ========================================================
  // BUILD PERSONALIZED CONTEXT
  // ========================================================

  const clinicalContext =
    buildClinicalContext({
      symptoms,
      scan,
      patientCase,
    });

  if (!clinicalContext) {
    throw new Error(
      "Symptoms or medical scan information is required."
    );
  }


  // ========================================================
  // LOCATION VALIDATION
  // ========================================================

  if (
    latitude === undefined ||
    latitude === null ||
    longitude === undefined ||
    longitude === null
  ) {
    throw new Error(
      "Location is required. Please allow location access."
    );
  }

  const lat = Number(latitude);
  const lng = Number(longitude);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    throw new Error(
      "Invalid latitude or longitude."
    );
  }


  // ========================================================
  // RADIUS VALIDATION
  // ========================================================

  let searchRadius =
    Number(radius);

  if (
    !Number.isFinite(searchRadius) ||
    searchRadius <= 0
  ) {
    searchRadius = 10000;
  }

  // Maximum 50 km
  if (searchRadius > 50000) {
    searchRadius = 50000;
  }


  // ========================================================
  // LOG REQUEST
  // ========================================================

  console.log(
    "=========================================="
  );

  console.log(
    "PERSONALIZED HOSPITAL RECOMMENDATION"
  );

  console.log(
    "Symptoms + Scan:"
  );

  console.log(
    clinicalContext
  );

  console.log(
    "Latitude:",
    lat
  );

  console.log(
    "Longitude:",
    lng
  );

  console.log(
    "Radius:",
    searchRadius
  );

  console.log(
    "Patient Case ID:",
    patientCase?._id ||
      patientCase?.caseId ||
      "Not available"
  );

  console.log(
    "=========================================="
  );


  // ========================================================
  // BACKEND REQUEST
  // ========================================================

  try {

    const response =
      await api.post(
        "/hospitals/recommend",
        {
          // IMPORTANT:
          // Existing backend expects `symptoms`.
          // We send the combined patient symptoms +
          // scan information through this field.
          symptoms:
            clinicalContext,

          latitude:
            lat,

          longitude:
            lng,

          radius:
            searchRadius,
        }
      );


    console.log(
      "HOSPITAL RECOMMENDATION RESPONSE:",
      response.data
    );


    // ======================================================
    // VALIDATE RESPONSE
    // ======================================================

    if (!response.data) {
      throw new Error(
        "No response received from hospital service."
      );
    }

    if (
      response.data.success === false
    ) {
      throw new Error(
        response.data.message ||
          "Failed to find personalized hospital recommendations."
      );
    }


    // ======================================================
    // RETURN RESULT
    // ======================================================

    return {
      ...response.data,

      clinicalContext,

      inputContext: {
        symptoms:
          cleanText(symptoms),

        scan:
          scan || null,

        patientCaseId:
          patientCase?._id ||
          patientCase?.caseId ||
          null,
      },
    };

  } catch (error) {

    console.error(
      "Hospital recommendation request failed:",
      error
    );


    // Backend error
    if (error.response) {

      console.error(
        "Backend response:",
        error.response.data
      );

      throw new Error(
        error.response.data?.message ||
          "Failed to get personalized hospital recommendations."
      );
    }


    // Network error
    if (error.request) {

      throw new Error(
        "Cannot connect to the backend server. Please make sure the backend is running."
      );
    }


    throw error;
  }
};


// ==========================================================
// GET NEARBY HOSPITALS
// ==========================================================
// GET /api/hospitals/nearby
//
// This is a normal nearby search.
// It does not require symptoms or scan information.
// ==========================================================

export const getNearbyHospitals = async ({
  latitude,
  longitude,
  radius = 10000,
  specialty,
}) => {

  // ========================================================
  // LOCATION VALIDATION
  // ========================================================

  if (
    latitude === undefined ||
    latitude === null ||
    longitude === undefined ||
    longitude === null
  ) {
    throw new Error(
      "Location is required. Please allow location access."
    );
  }

  const lat =
    Number(latitude);

  const lng =
    Number(longitude);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    throw new Error(
      "Invalid latitude or longitude."
    );
  }


  // ========================================================
  // RADIUS
  // ========================================================

  let searchRadius =
    Number(radius);

  if (
    !Number.isFinite(searchRadius) ||
    searchRadius <= 0
  ) {
    searchRadius = 10000;
  }

  if (searchRadius > 50000) {
    searchRadius = 50000;
  }


  // ========================================================
  // REQUEST
  // ========================================================

  try {

    console.log(
      "=========================================="
    );

    console.log(
      "SEARCHING NEARBY HOSPITALS"
    );

    console.log(
      "Latitude:",
      lat
    );

    console.log(
      "Longitude:",
      lng
    );

    console.log(
      "Radius:",
      searchRadius
    );

    console.log(
      "Specialty:",
      specialty || "All"
    );

    console.log(
      "=========================================="
    );


    const params = {
      latitude:
        lat,

      longitude:
        lng,

      radius:
        searchRadius,
    };


    // Add specialty only when available.
    if (
      specialty &&
      typeof specialty === "string"
    ) {
      params.specialty =
        specialty.trim();
    }


    const response =
      await api.get(
        "/hospitals/nearby",
        {
          params,
        }
      );


    console.log(
      "NEARBY HOSPITAL RESPONSE:",
      response.data
    );


    if (!response.data) {
      throw new Error(
        "No response received from hospital service."
      );
    }


    if (
      response.data.success === false
    ) {
      throw new Error(
        response.data.message ||
          "Failed to find nearby hospitals."
      );
    }


    return response.data;

  } catch (error) {

    console.error(
      "Nearby hospital request failed:",
      error
    );


    if (error.response) {

      console.error(
        "Backend response:",
        error.response.data
      );

      throw new Error(
        error.response.data?.message ||
          "Failed to get nearby hospitals."
      );
    }


    if (error.request) {

      throw new Error(
        "Cannot connect to the backend server. Please make sure the backend is running."
      );
    }


    throw error;
  }
};


// ==========================================================
// FIND HOSPITALS USING CURRENT LOCATION
// ==========================================================

export const findHospitalsNearMe = async ({
  radius = 10000,
  specialty,
} = {}) => {

  return new Promise(
    (resolve, reject) => {

      if (!navigator.geolocation) {

        reject(
          new Error(
            "Geolocation is not supported by this browser."
          )
        );

        return;
      }


      navigator.geolocation.getCurrentPosition(

        async (position) => {

          try {

            const latitude =
              position.coords.latitude;

            const longitude =
              position.coords.longitude;


            console.log(
              "Current user location:",
              {
                latitude,
                longitude,
              }
            );


            const result =
              await getNearbyHospitals({
                latitude,
                longitude,
                radius,
                specialty,
              });


            resolve({
              ...result,

              location: {
                latitude,
                longitude,
              },
            });

          } catch (error) {

            reject(error);
          }
        },


        (error) => {

          console.error(
            "Geolocation error:",
            error
          );


          let message =
            "Unable to get your location.";


          switch (error.code) {

            case error.PERMISSION_DENIED:

              message =
                "Location permission was denied. Please allow location access.";

              break;


            case error.POSITION_UNAVAILABLE:

              message =
                "Your location is currently unavailable.";

              break;


            case error.TIMEOUT:

              message =
                "Location request timed out. Please try again.";

              break;


            default:

              message =
                "Unable to determine your location.";
          }


          reject(
            new Error(message)
          );
        },


        {
          enableHighAccuracy:
            true,

          timeout:
            15000,

          maximumAge:
            0,
        }
      );
    }
  );
};


// ==========================================================
// RECOMMEND HOSPITALS USING CURRENT LOCATION
// ==========================================================
// Combines:
// - symptoms
// - MRI/X-Ray result
// - patient case
// - current location
// ==========================================================

export const recommendHospitalsNearMe = async ({
  symptoms,
  scan = null,
  patientCase = null,
  radius = 10000,
} = {}) => {

  const clinicalContext =
    buildClinicalContext({
      symptoms,
      scan,
      patientCase,
    });


  if (!clinicalContext) {

    throw new Error(
      "Symptoms or medical scan information is required."
    );
  }


  return new Promise(
    (resolve, reject) => {

      if (!navigator.geolocation) {

        reject(
          new Error(
            "Geolocation is not supported by this browser."
          )
        );

        return;
      }


      navigator.geolocation.getCurrentPosition(

        async (position) => {

          try {

            const latitude =
              position.coords.latitude;

            const longitude =
              position.coords.longitude;


            console.log(
              "User location for personalized hospital search:",
              {
                latitude,
                longitude,
              }
            );


            const result =
              await recommendHospitals({

                symptoms,

                scan,

                patientCase,

                latitude,

                longitude,

                radius,
              });


            resolve({

              ...result,

              location: {
                latitude,
                longitude,
              },

              clinicalContext,
            });

          } catch (error) {

            reject(error);
          }
        },


        (error) => {

          console.error(
            "Location permission error:",
            error
          );


          let message =
            "Unable to get your location.";


          if (
            error.code ===
            error.PERMISSION_DENIED
          ) {

            message =
              "Location permission was denied. Please allow location access to find nearby hospitals.";

          } else if (
            error.code ===
            error.POSITION_UNAVAILABLE
          ) {

            message =
              "Your location is unavailable. Please check your device location settings.";

          } else if (
            error.code ===
            error.TIMEOUT
          ) {

            message =
              "Location request timed out. Please try again.";
          }


          reject(
            new Error(message)
          );
        },


        {
          enableHighAccuracy:
            true,

          timeout:
            15000,

          maximumAge:
            0,
        }
      );
    }
  );
};


// ==========================================================
// DEFAULT EXPORT
// ==========================================================

export default {
  recommendHospitals,

  getNearbyHospitals,

  findHospitalsNearMe,

  recommendHospitalsNearMe,
};