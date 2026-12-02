// const {
//   getPatientCaseById,
//   attachHospital,
// } = require("../services/patientCaseService");

// const recommendHospitalsController = async (
//   req,
//   res,
//   next
// ) => {
//   try {
//     const {
//       symptoms,
//       latitude,
//       longitude,
//       radius,
//     } = req.body || {};

//     // ========================================
//     // VALIDATE SYMPTOMS
//     // ========================================

//     if (
//       !symptoms ||
//       typeof symptoms !== "string" ||
//       !symptoms.trim()
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Symptoms are required.",
//       });
//     }

//     // ========================================
//     // VALIDATE LOCATION
//     // ========================================

//     const location =
//       validateCoordinates(
//         latitude,
//         longitude
//       );

//     if (!location.valid) {
//       return res.status(400).json({
//         success: false,
//         message: location.message,
//       });
//     }

//     // ========================================
//     // RADIUS
//     // ========================================

//     let searchRadius =
//       radius !== undefined
//         ? Number(radius)
//         : 10000;

//     if (
//       !Number.isFinite(searchRadius) ||
//       searchRadius <= 0
//     ) {
//       searchRadius = 10000;
//     }

//     // Maximum 50 KM
//     if (searchRadius > 50000) {
//       searchRadius = 50000;
//     }

//     console.log(
//       "=========================================="
//     );

//     console.log(
//       "HOSPITAL RECOMMENDATION REQUEST"
//     );

//     console.log(
//       "Symptoms:",
//       symptoms.trim()
//     );

//     console.log(
//       "Latitude:",
//       location.latitude
//     );

//     console.log(
//       "Longitude:",
//       location.longitude
//     );

//     console.log(
//       "Radius:",
//       searchRadius
//     );

//     console.log(
//       "=========================================="
//     );

//     // ========================================
//     // CALL HOSPITAL SERVICE
//     // ========================================

//     const result =
//       await recommendHospitals({
//         symptoms: symptoms.trim(),
//         latitude: location.latitude,
//         longitude: location.longitude,
//         radius: searchRadius,
//       });

//     // ========================================
//     // RESPONSE
//     // ========================================

//     return res.status(200).json({
//       success: true,

//       message:
//         "Nearby hospitals recommended successfully.",

//       location: {
//         latitude: location.latitude,
//         longitude: location.longitude,
//       },

//       symptoms: symptoms.trim(),

//       radius: searchRadius,

//       specialty:
//         result?.specialty || null,

//       hospitals:
//         result?.hospitals || [],

//       count:
//         result?.hospitals?.length || 0,
//     });
//   } catch (error) {
//     console.error(
//       "=========================================="
//     );

//     console.error(
//       "HOSPITAL RECOMMENDATION ERROR"
//     );

//     console.error(error);

//     console.error(
//       "=========================================="
//     );

//     next(error);
//   }
// };

// // ==========================================
// // FIND NEARBY HOSPITALS
// // ==========================================
// // GET /api/hospitals/nearby
// //
// // Example:
// //
// // /api/hospitals/nearby?latitude=16.5062&longitude=80.6480&radius=10000
// //
// // ==========================================

// const nearbyHospitalsController = async (
//   req,
//   res,
//   next
// ) => {
//   try {
//     const {
//       latitude,
//       longitude,
//       radius,
//       specialty,
//     } = req.query || {};

//     // ========================================
//     // VALIDATE LOCATION
//     // ========================================

//     const location =
//       validateCoordinates(
//         latitude,
//         longitude
//       );

//     if (!location.valid) {
//       return res.status(400).json({
//         success: false,
//         message: location.message,
//       });
//     }

//     // ========================================
//     // RADIUS
//     // ========================================

//     let searchRadius =
//       radius !== undefined
//         ? Number(radius)
//         : 10000;

//     if (
//       !Number.isFinite(searchRadius) ||
//       searchRadius <= 0
//     ) {
//       searchRadius = 10000;
//     }

//     // Maximum 50 KM
//     if (searchRadius > 50000) {
//       searchRadius = 50000;
//     }

//     console.log(
//       "=========================================="
//     );

//     console.log(
//       "NEARBY HOSPITAL SEARCH"
//     );

//     console.log(
//       "Latitude:",
//       location.latitude
//     );

//     console.log(
//       "Longitude:",
//       location.longitude
//     );

//     console.log(
//       "Radius:",
//       searchRadius
//     );

//     console.log(
//       "Specialty:",
//       specialty || "All"
//     );

//     console.log(
//       "=========================================="
//     );

//     // ========================================
//     // SEARCH HOSPITALS
//     // ========================================

//     const hospitals =
//       await searchNearbyHospitals({
//         latitude: location.latitude,
//         longitude: location.longitude,
//         radius: searchRadius,
//         specialty:
//           specialty?.trim() || undefined,
//       });

//     // ========================================
//     // RESPONSE
//     // ========================================

//     return res.status(200).json({
//       success: true,

//       message:
//         "Nearby hospitals found successfully.",

//       location: {
//         latitude: location.latitude,
//         longitude: location.longitude,
//       },

//       radius: searchRadius,

//       specialty:
//         specialty || null,

//       count:
//         hospitals?.length || 0,

//       hospitals:
//         hospitals || [],
//     });
//   } catch (error) {
//     console.error(
//       "=========================================="
//     );

//     console.error(
//       "NEARBY HOSPITAL SEARCH ERROR"
//     );

//     console.error(error);

//     console.error(
//       "=========================================="
//     );

//     next(error);
//   }
// };

// // =====================================================
// // PERSONALIZED HOSPITAL RECOMMENDATION
// // =====================================================
// // POST /api/hospitals/recommend/personalized
// // =====================================================

// const recommendPersonalizedHospitalsController = async (
//   req,
//   res,
//   next
// ) => {
//   try {
//     const {
//       caseId,
//       latitude,
//       longitude,
//       radius,
//     } = req.body || {};

//     // ---------------------------------------------------
//     // Validate case
//     // ---------------------------------------------------

//     if (!caseId) {
//       return res.status(400).json({
//         success: false,
//         message: "Case ID is required.",
//       });
//     }

//     // ---------------------------------------------------
//     // Get patient's case
//     // ---------------------------------------------------

//     const patientCase =
//       await getPatientCaseById(
//         caseId,
//         req.user._id
//       );

//     // ---------------------------------------------------
//     // Validate location
//     // ---------------------------------------------------

//     const location =
//       validateCoordinates(
//         latitude,
//         longitude
//       );

//     if (!location.valid) {
//       return res.status(400).json({
//         success: false,
//         message: location.message,
//       });
//     }

//     // ---------------------------------------------------
//     // Get symptoms from PatientCase
//     // ---------------------------------------------------

//     const symptoms =
//       Array.isArray(patientCase.symptoms)
//         ? patientCase.symptoms
//             .filter(Boolean)
//             .join(", ")
//         : "";

//     if (!symptoms.trim()) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "No symptoms are available in this patient case. Please analyze symptoms first.",
//       });
//     }

//     // ---------------------------------------------------
//     // Radius
//     // ---------------------------------------------------

//     let searchRadius =
//       radius !== undefined
//         ? Number(radius)
//         : 10000;

//     if (
//       !Number.isFinite(searchRadius) ||
//       searchRadius <= 0
//     ) {
//       searchRadius = 10000;
//     }

//     if (searchRadius > 50000) {
//       searchRadius = 50000;
//     }

//     console.log(
//       "=========================================="
//     );

//     console.log(
//       "PERSONALIZED HOSPITAL RECOMMENDATION"
//     );

//     console.log(
//       "Case ID:",
//       caseId
//     );

//     console.log(
//       "Symptoms:",
//       symptoms
//     );

//     console.log(
//       "Location:",
//       location.latitude,
//       location.longitude
//     );

//     console.log(
//       "=========================================="
//     );

//     // ---------------------------------------------------
//     // Search hospitals
//     // ---------------------------------------------------

//     const result =
//       await recommendHospitals({
//         symptoms: symptoms.trim(),
//         latitude: location.latitude,
//         longitude: location.longitude,
//         radius: searchRadius,
//       });

//     // ---------------------------------------------------
//     // Response
//     // ---------------------------------------------------

//     return res.status(200).json({
//       success: true,

//       mode: "personalized",

//       caseId,

//       message:
//         "Personalized nearby hospitals found successfully.",

//       symptoms: symptoms.trim(),

//       recommendedSpecialty:
//         result?.recommendedSpecialty ||
//         result?.specialty ||
//         null,

//       location:
//         result?.location || {
//           latitude: location.latitude,
//           longitude: location.longitude,
//         },

//       radius: searchRadius,

//       count:
//         result?.hospitals?.length || 0,

//       hospitals:
//         result?.hospitals || [],

//       disclaimer:
//         "Hospital information is retrieved from OpenStreetMap and may not always be complete or current. The specialty suggestion is AI-assisted educational routing and is not a medical diagnosis.",
//     });
//   } catch (error) {
//     console.error(
//       "PERSONALIZED HOSPITAL ERROR:",
//       error
//     );

//     next(error);
//   }
// };


// // =====================================================
// // SELECT HOSPITAL FOR PATIENT CASE
// // =====================================================
// // PUT /api/hospitals/select
// // =====================================================

// const selectHospitalController = async (
//   req,
//   res,
//   next
// ) => {
//   try {
//     const {
//       caseId,
//       hospital,
//     } = req.body || {};

//     // ---------------------------------------------------
//     // Validate case
//     // ---------------------------------------------------

//     if (!caseId) {
//       return res.status(400).json({
//         success: false,
//         message: "Case ID is required.",
//       });
//     }

//     // ---------------------------------------------------
//     // Validate hospital
//     // ---------------------------------------------------

//     if (
//       !hospital ||
//       typeof hospital !== "object"
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Hospital information is required.",
//       });
//     }

//     if (
//       !hospital.name ||
//       !String(hospital.name).trim()
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Hospital name is required.",
//       });
//     }

//     // ---------------------------------------------------
//     // Prepare hospital data
//     // ---------------------------------------------------

//     const hospitalData = {
//       name: String(
//         hospital.name
//       ).trim(),

//       address:
//         hospital.address
//           ? String(
//               hospital.address
//             ).trim()
//           : "",

//       phone:
//         hospital.phone
//           ? String(
//               hospital.phone
//             ).trim()
//           : "",

//       location: {
//         latitude:
//           hospital.location?.latitude ??
//           null,

//         longitude:
//           hospital.location?.longitude ??
//           null,
//       },
//     };

//     // ---------------------------------------------------
//     // Save to PatientCase
//     // ---------------------------------------------------

//     const updatedCase =
//       await attachHospital(
//         caseId,
//         req.user._id,
//         hospitalData
//       );

//     // ---------------------------------------------------
//     // Response
//     // ---------------------------------------------------

//     return res.status(200).json({
//       success: true,

//       message:
//         "Hospital selected and connected to patient case.",

//       mode: "personalized",

//       caseId:

//         updatedCase._id,

//       selectedHospital:
//         updatedCase.selectedHospital,

//       status:
//         updatedCase.status,

//       nextStep:
//         updatedCase.nextStep,
//     });
//   } catch (error) {
//     console.error(
//       "SELECT HOSPITAL ERROR:",
//       error
//     );

//     next(error);
//   }
// };

// // ==========================================
// // EXPORT
// // ==========================================

// module.exports = {
//   recommendHospitalsController,
//   nearbyHospitalsController,
//   recommendPersonalizedHospitalsController,
//   selectHospitalController,
// };


// =====================================================
// HOSPITAL CONTROLLER
// =====================================================

const {
  recommendHospitals,
  searchNearbyHospitals,
} = require("../services/hospitalService");

const {
  getPatientCaseById,
  attachHospital,
} = require("../services/patientCaseService");

// =====================================================
// VALIDATE COORDINATES
// =====================================================

const validateCoordinates = (
  latitude,
  longitude
) => {
  if (
    latitude === undefined ||
    latitude === null ||
    longitude === undefined ||
    longitude === null
  ) {
    return {
      valid: false,
      message:
        "Location is required. Please allow location access.",
    };
  }

  const lat = Number(latitude);
  const lng = Number(longitude);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return {
      valid: false,
      message:
        "Invalid latitude or longitude.",
    };
  }

  if (lat < -90 || lat > 90) {
    return {
      valid: false,
      message:
        "Latitude must be between -90 and 90.",
    };
  }

  if (lng < -180 || lng > 180) {
    return {
      valid: false,
      message:
        "Longitude must be between -180 and 180.",
    };
  }

  return {
    valid: true,
    latitude: lat,
    longitude: lng,
  };
};

// =====================================================
// NORMALIZE RADIUS
// =====================================================

const normalizeRadius = (radius) => {
  let value =
    radius !== undefined &&
    radius !== null
      ? Number(radius)
      : 10000;

  if (
    !Number.isFinite(value) ||
    value <= 0
  ) {
    value = 10000;
  }

  // Maximum 50 KM
  if (value > 50000) {
    value = 50000;
  }

  // Minimum 500 meters
  if (value < 500) {
    value = 500;
  }

  return value;
};

// =====================================================
// POST /api/hospitals/recommend
//
// Symptoms + GPS location
//
// Gemini
//   ↓
// Specialty
//
// OpenStreetMap / Overpass
//   ↓
// Nearby hospitals
// =====================================================

const recommendHospitalsController =
  async (req, res, next) => {
    try {
      const {
        symptoms,
        latitude,
        longitude,
        radius,
      } = req.body || {};

      // =================================================
      // VALIDATE SYMPTOMS
      // =================================================

      if (
        !symptoms ||
        typeof symptoms !== "string" ||
        !symptoms.trim()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Symptoms are required.",
        });
      }

      // =================================================
      // VALIDATE LOCATION
      // =================================================

      const location =
        validateCoordinates(
          latitude,
          longitude
        );

      if (!location.valid) {
        return res.status(400).json({
          success: false,
          message:
            location.message,
        });
      }

      // =================================================
      // RADIUS
      // =================================================

      const searchRadius =
        normalizeRadius(radius);

      console.log(
        "=========================================="
      );

      console.log(
        "HOSPITAL RECOMMENDATION REQUEST"
      );

      console.log(
        "Symptoms:",
        symptoms.trim()
      );

      console.log(
        "Latitude:",
        location.latitude
      );

      console.log(
        "Longitude:",
        location.longitude
      );

      console.log(
        "Radius:",
        searchRadius
      );

      console.log(
        "=========================================="
      );

      // =================================================
      // CALL SERVICE
      // =================================================

      const result =
        await recommendHospitals({
          symptoms:
            symptoms.trim(),

          latitude:
            location.latitude,

          longitude:
            location.longitude,

          radius:
            searchRadius,
        });

      // =================================================
      // HOSPITALS
      // =================================================

      const hospitals =
        Array.isArray(
          result?.hospitals
        )
          ? result.hospitals
          : [];

      // =================================================
      // SPECIALTY
      // =================================================

      const specialty =
        result?.recommendedSpecialty ||
        result?.specialty ||
        null;

      // =================================================
      // RESPONSE
      // =================================================

      return res.status(200).json({
        success: true,

        message:
          "Nearby hospitals recommended successfully.",

        symptoms:
          symptoms.trim(),

        recommendedSpecialty:
          specialty,

        specialty,

        location: {
          latitude:
            location.latitude,

          longitude:
            location.longitude,
        },

        radius:
          searchRadius,

        count:
          hospitals.length,

        hospitals,

        map: {
          provider:
            "OpenStreetMap",

          center: {
            latitude:
              location.latitude,

            longitude:
              location.longitude,
          },

          zoom: 13,
        },

        disclaimer:
          "Hospital information is retrieved from OpenStreetMap and may not always be complete or current. The specialty suggestion is AI-assisted and is not a medical diagnosis.",
      });
    } catch (error) {
      console.error(
        "=========================================="
      );

      console.error(
        "HOSPITAL RECOMMENDATION ERROR"
      );

      console.error(error);

      console.error(
        "=========================================="
      );

      next(error);
    }
  };

// =====================================================
// GET /api/hospitals/nearby
//
// Latitude
// Longitude
// Radius
// Specialty
// =====================================================

const nearbyHospitalsController =
  async (req, res, next) => {
    try {
      const {
        latitude,
        longitude,
        radius,
        specialty,
      } = req.query || {};

      // =================================================
      // VALIDATE LOCATION
      // =================================================

      const location =
        validateCoordinates(
          latitude,
          longitude
        );

      if (!location.valid) {
        return res.status(400).json({
          success: false,
          message:
            location.message,
        });
      }

      // =================================================
      // RADIUS
      // =================================================

      const searchRadius =
        normalizeRadius(radius);

      console.log(
        "=========================================="
      );

      console.log(
        "NEARBY HOSPITAL SEARCH"
      );

      console.log(
        "Latitude:",
        location.latitude
      );

      console.log(
        "Longitude:",
        location.longitude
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

      // =================================================
      // SEARCH
      // =================================================

      const hospitals =
        await searchNearbyHospitals({
          latitude:
            location.latitude,

          longitude:
            location.longitude,

          radius:
            searchRadius,

          specialty:
            specialty &&
            typeof specialty ===
              "string"
              ? specialty.trim()
              : undefined,
        });

      const result =
        Array.isArray(hospitals)
          ? hospitals
          : [];

      // =================================================
      // RESPONSE
      // =================================================

      return res.status(200).json({
        success: true,

        message:
          "Nearby hospitals found successfully.",

        location: {
          latitude:
            location.latitude,

          longitude:
            location.longitude,
        },

        radius:
          searchRadius,

        specialty:
          specialty || null,

        count:
          result.length,

        hospitals:
          result,

        map: {
          provider:
            "OpenStreetMap",

          center: {
            latitude:
              location.latitude,

            longitude:
              location.longitude,
          },

          zoom: 13,
        },
      });
    } catch (error) {
      console.error(
        "=========================================="
      );

      console.error(
        "NEARBY HOSPITAL SEARCH ERROR"
      );

      console.error(error);

      console.error(
        "=========================================="
      );

      next(error);
    }
  };

// =====================================================
// PERSONALIZED HOSPITAL RECOMMENDATION
//
// POST /api/hospitals/recommend/personalized
//
// PatientCase
//     ↓
// Symptoms
//     ↓
// Gemini
//     ↓
// Specialty
//     ↓
// OpenStreetMap
//     ↓
// Nearby Hospitals
// =====================================================

const recommendPersonalizedHospitalsController =
  async (req, res, next) => {
    try {
      const {
        caseId,
        latitude,
        longitude,
        radius,
      } = req.body || {};

      // =================================================
      // VALIDATE CASE ID
      // =================================================

      if (!caseId) {
        return res.status(400).json({
          success: false,
          message:
            "Case ID is required.",
        });
      }

      // =================================================
      // GET PATIENT CASE
      // =================================================

      const patientCase =
        await getPatientCaseById(
          caseId,
          req.user._id
        );

      if (!patientCase) {
        return res.status(404).json({
          success: false,
          message:
            "Patient case not found.",
        });
      }

      // =================================================
      // VALIDATE LOCATION
      // =================================================

      const location =
        validateCoordinates(
          latitude,
          longitude
        );

      if (!location.valid) {
        return res.status(400).json({
          success: false,
          message:
            location.message,
        });
      }

      // =================================================
      // GET SYMPTOMS
      // =================================================

      let symptoms = "";

      if (
        Array.isArray(
          patientCase.symptoms
        )
      ) {
        symptoms =
          patientCase.symptoms
            .filter(Boolean)
            .join(", ");
      } else if (
        typeof patientCase.symptoms ===
        "string"
      ) {
        symptoms =
          patientCase.symptoms;
      }

      if (!symptoms.trim()) {
        return res.status(400).json({
          success: false,
          message:
            "No symptoms are available in this patient case. Please analyze symptoms first.",
        });
      }

      // =================================================
      // RADIUS
      // =================================================

      const searchRadius =
        normalizeRadius(radius);

      console.log(
        "=========================================="
      );

      console.log(
        "PERSONALIZED HOSPITAL RECOMMENDATION"
      );

      console.log(
        "Case ID:",
        caseId
      );

      console.log(
        "Symptoms:",
        symptoms
      );

      console.log(
        "Latitude:",
        location.latitude
      );

      console.log(
        "Longitude:",
        location.longitude
      );

      console.log(
        "Radius:",
        searchRadius
      );

      console.log(
        "=========================================="
      );

      // =================================================
      // FIND HOSPITALS
      // =================================================

      const result =
        await recommendHospitals({
          symptoms:
            symptoms.trim(),

          latitude:
            location.latitude,

          longitude:
            location.longitude,

          radius:
            searchRadius,
        });

      const hospitals =
        Array.isArray(
          result?.hospitals
        )
          ? result.hospitals
          : [];

      const specialty =
        result?.recommendedSpecialty ||
        result?.specialty ||
        null;

      // =================================================
      // RESPONSE
      // =================================================

      return res.status(200).json({
        success: true,

        mode:
          "personalized",

        caseId,

        message:
          "Personalized nearby hospitals found successfully.",

        symptoms:
          symptoms.trim(),

        recommendedSpecialty:
          specialty,

        specialty,

        location: {
          latitude:
            location.latitude,

          longitude:
            location.longitude,
        },

        radius:
          searchRadius,

        count:
          hospitals.length,

        hospitals,

        map: {
          provider:
            "OpenStreetMap",

          center: {
            latitude:
              location.latitude,

            longitude:
              location.longitude,
          },

          zoom: 13,
        },

        disclaimer:
          "Hospital information is retrieved from OpenStreetMap and may not always be complete or current. The specialty suggestion is AI-assisted educational routing and is not a medical diagnosis.",
      });
    } catch (error) {
      console.error(
        "=========================================="
      );

      console.error(
        "PERSONALIZED HOSPITAL ERROR"
      );

      console.error(error);

      console.error(
        "=========================================="
      );

      next(error);
    }
  };

// =====================================================
// SELECT HOSPITAL
//
// PUT /api/hospitals/select
//
// Saves selected hospital to PatientCase
// =====================================================

const selectHospitalController =
  async (req, res, next) => {
    try {
      const {
        caseId,
        hospital,
      } = req.body || {};

      // =================================================
      // VALIDATE CASE
      // =================================================

      if (!caseId) {
        return res.status(400).json({
          success: false,
          message:
            "Case ID is required.",
        });
      }

      // =================================================
      // VALIDATE HOSPITAL
      // =================================================

      if (
        !hospital ||
        typeof hospital !== "object"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Hospital information is required.",
        });
      }

      if (
        !hospital.name ||
        !String(
          hospital.name
        ).trim()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Hospital name is required.",
        });
      }

      // =================================================
      // COORDINATES
      // =================================================

      let latitude = null;
      let longitude = null;

      if (
        hospital.latitude !==
        undefined
      ) {
        latitude =
          Number(
            hospital.latitude
          );
      } else if (
        hospital.location?.latitude !==
        undefined
      ) {
        latitude =
          Number(
            hospital.location.latitude
          );
      }

      if (
        hospital.longitude !==
        undefined
      ) {
        longitude =
          Number(
            hospital.longitude
          );
      } else if (
        hospital.location?.longitude !==
        undefined
      ) {
        longitude =
          Number(
            hospital.location.longitude
          );
      }

      if (
        !Number.isFinite(
          latitude
        )
      ) {
        latitude = null;
      }

      if (
        !Number.isFinite(
          longitude
        )
      ) {
        longitude = null;
      }

      // =================================================
      // PREPARE HOSPITAL DATA
      // =================================================

      const hospitalData = {
        name: String(
          hospital.name
        ).trim(),

        address:
          hospital.address
            ? String(
                hospital.address
              ).trim()
            : "",

        phone:
          hospital.phone
            ? String(
                hospital.phone
              ).trim()
            : "",

        website:
          hospital.website
            ? String(
                hospital.website
              ).trim()
            : "",

        specialty:
          hospital.specialty
            ? String(
                hospital.specialty
              ).trim()
            : "",

        distance:
          hospital.distance ??
          null,

        distanceKm:
          hospital.distanceKm ??
          null,

        emergency:
          hospital.emergency ===
          true,

        location: {
          latitude,

          longitude,
        },

        osmId:
          hospital.osmId ??
          null,

        osmType:
          hospital.osmType ??
          null,

        osmUrl:
          hospital.osmUrl ??
          null,

        directionsUrl:
          hospital.directionsUrl ??
          null,

        source:
          hospital.source ||
          "OpenStreetMap",
      };

      // =================================================
      // SAVE TO PATIENT CASE
      // =================================================

      const updatedCase =
        await attachHospital(
          caseId,
          req.user._id,
          hospitalData
        );

      // =================================================
      // RESPONSE
      // =================================================

      return res.status(200).json({
        success: true,

        message:
          "Hospital selected and connected to patient case.",

        mode:
          "personalized",

        caseId:
          updatedCase._id,

        selectedHospital:
          updatedCase.selectedHospital,

        status:
          updatedCase.status,

        nextStep:
          updatedCase.nextStep,
      });
    } catch (error) {
      console.error(
        "=========================================="
      );

      console.error(
        "SELECT HOSPITAL ERROR"
      );

      console.error(error);

      console.error(
        "=========================================="
      );

      next(error);
    }
  };

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  recommendHospitalsController,

  nearbyHospitalsController,

  recommendPersonalizedHospitalsController,

  selectHospitalController,
};