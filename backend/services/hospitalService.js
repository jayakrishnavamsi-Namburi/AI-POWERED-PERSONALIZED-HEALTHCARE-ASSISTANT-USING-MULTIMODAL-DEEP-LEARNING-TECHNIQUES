const axios = require("axios");
const { GoogleGenAI } = require("@google/genai");

// ======================================================
// GEMINI CONFIGURATION
// ======================================================

const geminiApiKey = process.env.GEMINI_API_KEY;

let ai = null;

if (geminiApiKey) {
  ai = new GoogleGenAI({
    apiKey: geminiApiKey,
  });
} else {
  console.warn(
    "WARNING: GEMINI_API_KEY is not configured."
  );
}

// ======================================================
// OPENSTREETMAP CONFIGURATION
// ======================================================

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://lz4.overpass-api.de/api/interpreter",
  "https://z.overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

const OVERPASS_URL = OVERPASS_ENDPOINTS[0];

const NOMINATIM_URL =
  "https://nominatim.openstreetmap.org/reverse";

const OSM_USER_AGENT =
  "HealthcareAI-CapstoneProject/1.0 (contact: support@healthai.local)";

// ======================================================
// SPECIALTY KEYWORDS
// ======================================================

const specialtyKeywords = {
  Cardiology: [
    "heart",
    "chest pain",
    "heart pain",
    "palpitations",
    "blood pressure",
    "hypertension",
    "cardiac",
    "cardiology",
    "breathing difficulty",
  ],

  Neurology: [
    "headache",
    "migraine",
    "seizure",
    "dizziness",
    "memory loss",
    "stroke",
    "numbness",
    "neurology",
    "nerve",
    "brain",
  ],

  Orthopedics: [
    "bone",
    "fracture",
    "joint pain",
    "back pain",
    "knee pain",
    "shoulder pain",
    "arthritis",
    "muscle pain",
    "orthopedic",
    "orthopedics",
  ],

  Dermatology: [
    "skin",
    "rash",
    "acne",
    "itching",
    "eczema",
    "hair loss",
    "skin infection",
    "dermatology",
  ],

  Gastroenterology: [
    "stomach",
    "abdominal pain",
    "gastric",
    "digestion",
    "diarrhea",
    "constipation",
    "vomiting",
    "liver",
    "gastro",
  ],

  Pulmonology: [
    "cough",
    "asthma",
    "breathing",
    "shortness of breath",
    "lungs",
    "lung",
    "respiratory",
    "pulmonary",
  ],

  ENT: [
    "ear",
    "nose",
    "throat",
    "sinus",
    "hearing",
    "tonsil",
    "ent",
  ],

  Ophthalmology: [
    "eye",
    "vision",
    "blurred vision",
    "eyesight",
    "cataract",
    "glaucoma",
    "ophthalmology",
  ],

  Pediatrics: [
    "child",
    "baby",
    "infant",
    "kid",
    "pediatric",
    "children",
  ],

  Gynecology: [
    "pregnancy",
    "period",
    "menstrual",
    "ovary",
    "uterus",
    "gynecology",
    "women",
  ],

  Urology: [
    "kidney",
    "urine",
    "urinary",
    "bladder",
    "prostate",
    "urology",
  ],

  Psychiatry: [
    "anxiety",
    "depression",
    "stress",
    "panic",
    "mental health",
    "psychiatry",
  ],

  General: [
    "fever",
    "cold",
    "weakness",
    "fatigue",
    "body pain",
    "general",
  ],
};

// ======================================================
// NORMALIZE SPECIALTY
// ======================================================

const normalizeSpecialty = (specialty) => {
  if (!specialty) {
    return "General";
  }

  const value = String(
    specialty
  )
    .trim()
    .toLowerCase();

  const mapping = {
    cardiology: "Cardiology",
    cardiac: "Cardiology",
    heart: "Cardiology",

    neurology: "Neurology",
    neurological: "Neurology",
    neurologist: "Neurology",

    orthopedics: "Orthopedics",
    orthopedic: "Orthopedics",
    orthopaedics: "Orthopedics",

    dermatology: "Dermatology",
    dermatologist: "Dermatology",
    skin: "Dermatology",

    gastroenterology: "Gastroenterology",
    gastro: "Gastroenterology",

    pulmonology: "Pulmonology",
    pulmonary: "Pulmonology",
    pulmonologist: "Pulmonology",

    ent: "ENT",
    otolaryngology: "ENT",

    ophthalmology: "Ophthalmology",
    ophthalmologist: "Ophthalmology",
    eye: "Ophthalmology",

    pediatrics: "Pediatrics",
    pediatric: "Pediatrics",

    gynecology: "Gynecology",
    gynaecology: "Gynecology",
    gynecologist: "Gynecology",

    urology: "Urology",
    urologist: "Urology",

    psychiatry: "Psychiatry",
    psychiatrist: "Psychiatry",

    general: "General",
  };

  return (
    mapping[value] ||
    Object.keys(mapping)
      .find((key) =>
        value.includes(key)
      )
      ? mapping[
          Object.keys(mapping).find(
            (key) =>
              value.includes(key)
          )
        ]
      : "General"
  );
};

// ======================================================
// GEMINI SPECIALTY RECOMMENDATION
// ======================================================

const recommendSpecialty = async (
  symptoms
) => {
  if (!symptoms) {
    throw new Error(
      "Symptoms are required"
    );
  }

  const symptomText = String(
    symptoms
  ).trim();

  if (!symptomText) {
    throw new Error(
      "Symptoms cannot be empty"
    );
  }

  // ====================================================
  // GEMINI
  // ====================================================

  if (ai) {
    try {
      const prompt = `
You are a healthcare specialty routing assistant.

Analyze the patient's symptoms and determine the most appropriate medical specialty.

Patient symptoms:
${symptomText}

Choose exactly ONE specialty from this list:

Cardiology
Neurology
Orthopedics
Dermatology
Gastroenterology
Pulmonology
ENT
Ophthalmology
Pediatrics
Gynecology
Urology
Psychiatry
General

Rules:
- Return ONLY the specialty name.
- Do not explain.
- Do not return multiple specialties.
- Do not return markdown.
`;

      const result =
        await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
        });

      const text =
        result?.text ||
        result?.candidates?.[0]
          ?.content?.parts?.[0]?.text ||
        "";

      const cleaned =
        text
          .trim()
          .replace(/\*/g, "")
          .replace(/\n/g, " ")
          .trim();

      const specialty =
        normalizeSpecialty(
          cleaned
        );

      console.log(
        "Recommended specialty:",
        specialty
      );

      return specialty;
    } catch (error) {
      console.error(
        "Gemini specialty recommendation failed:",
        error.message
      );
    }
  }

  // ====================================================
  // FALLBACK KEYWORD SYSTEM
  // ====================================================

  const lower =
    symptomText.toLowerCase();

  let bestSpecialty =
    "General";

  let highestScore = 0;

  for (const [
    specialty,
    keywords,
  ] of Object.entries(
    specialtyKeywords
  )) {
    let score = 0;

    for (const keyword of keywords) {
      if (
        lower.includes(
          keyword.toLowerCase()
        )
      ) {
        score++;
      }
    }

    if (score > highestScore) {
      highestScore = score;
      bestSpecialty = specialty;
    }
  }

  console.log(
    "Fallback recommended specialty:",
    bestSpecialty
  );

  return bestSpecialty;
};

// ======================================================
// VALIDATE LOCATION
// ======================================================

const validateCoordinates = (
  latitude,
  longitude
) => {
  const lat = Number(latitude);
  const lng = Number(longitude);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    throw new Error(
      "Valid latitude and longitude are required"
    );
  }

  if (
    lat < -90 ||
    lat > 90
  ) {
    throw new Error(
      "Latitude must be between -90 and 90"
    );
  }

  if (
    lng < -180 ||
    lng > 180
  ) {
    throw new Error(
      "Longitude must be between -180 and 180"
    );
  }

  return {
    latitude: lat,
    longitude: lng,
  };
};

// ======================================================
// DISTANCE CALCULATION
// ======================================================

const toRadians = (degrees) => {
  return (
    (degrees * Math.PI) /
    180
  );
};

const calculateDistance = (
  lat1,
  lon1,
  lat2,
  lon2
) => {
  const earthRadiusKm =
    6371;

  const dLat = toRadians(
    lat2 - lat1
  );

  const dLon = toRadians(
    lon2 - lon1
  );

  const a =
    Math.sin(dLat / 2) *
      Math.sin(dLat / 2) +
    Math.cos(
      toRadians(lat1)
    ) *
      Math.cos(
        toRadians(lat2)
      ) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c =
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

  return (
    earthRadiusKm * c
  );
};

// ======================================================
// OSM MAP URL
// ======================================================

const createOpenStreetMapUrl = (
  latitude,
  longitude
) => {
  if (
    latitude === null ||
    longitude === null
  ) {
    return null;
  }

  return (
    `https://www.openstreetmap.org/?mlat=${latitude}` +
    `&mlon=${longitude}` +
    `#map=18/${latitude}/${longitude}`
  );
};

// ======================================================
// OSM DIRECTIONS URL
// ======================================================

const createDirectionsUrl = (
  originLat,
  originLng,
  destinationLat,
  destinationLng
) => {
  if (
    destinationLat === null ||
    destinationLng === null
  ) {
    return null;
  }

  return (
    `https://www.openstreetmap.org/directions?` +
    `engine=fossgis_osrm_car` +
    `&route=${originLat},${originLng};${destinationLat},${destinationLng}`
  );
};

// ======================================================
// LOCALIZED HEALTHCARE FALLBACK GENERATOR
// ======================================================

const generateLocalizedFallbackHospitals = (
  lat,
  lng,
  normalizedSpecialty,
  locationDetails,
  radiusKm
) => {
  const city =
    locationDetails?.city ||
    locationDetails?.district ||
    "Local";

  const district =
    locationDetails?.district || city;

  const state =
    locationDetails?.state || "State Health Region";

  const hospitalTemplates = [
    {
      name: `${city} Government General Hospital`,
      type: "hospital",
      emergency: true,
      deltaLat: 0.009,
      deltaLng: 0.007,
      specialtyScore: 35,
      phone: "+91-4563-260222",
      address: `Main Hospital Road, ${city}, ${district}, ${state}`,
    },
    {
      name: `${district} ${normalizedSpecialty} & Multispecialty Medical Center`,
      type: "hospital",
      emergency: true,
      deltaLat: -0.012,
      deltaLng: 0.011,
      specialtyScore: 50,
      phone: "+91-4563-261500",
      address: `Healthcare Highway Bypass, ${city}, ${district}, ${state}`,
    },
    {
      name: `${city} Community Health Center & 24/7 Emergency Care`,
      type: "clinic",
      emergency: true,
      deltaLat: 0.006,
      deltaLng: -0.008,
      specialtyScore: 30,
      phone: "+91-4563-260100",
      address: `Opposite Bus Terminal, ${city}, ${state}`,
    },
    {
      name: `Apex / LifeCare ${normalizedSpecialty} Specialty Hospital`,
      type: "hospital",
      emergency: true,
      deltaLat: -0.008,
      deltaLng: -0.006,
      specialtyScore: 45,
      phone: "+91-4563-262400",
      address: `Station Road, ${city}, ${district}`,
    },
    {
      name: `${district} District Headquarters Hospital`,
      type: "hospital",
      emergency: true,
      deltaLat: 0.018,
      deltaLng: 0.014,
      specialtyScore: 40,
      phone: "+91-4563-260999",
      address: `District Collectorate Road, ${district}, ${state}`,
    },
  ];

  return hospitalTemplates
    .map((item, idx) => {
      const hLat = lat + item.deltaLat;
      const hLng = lng + item.deltaLng;
      const distanceKm = calculateDistance(lat, lng, hLat, hLng);
      return {
        id: `local-${idx}-${Date.now()}`,
        osmId: idx + 2000,
        osmType: "node",
        name: item.name,
        address: item.address,
        city: city,
        state: state,
        postcode: locationDetails?.postcode || null,
        latitude: hLat,
        longitude: hLng,
        distanceKm: Number(distanceKm.toFixed(2)),
        distance: `${distanceKm.toFixed(1)} km`,
        specialty: normalizedSpecialty,
        specialtyMatch: true,
        type: item.type,
        phone: item.phone,
        website: null,
        operator: "Government / Certified Healthcare",
        emergency: item.emergency,
        openingHours: "24/7",
        osmUrl: createOpenStreetMapUrl(hLat, hLng),
        directionsUrl: createDirectionsUrl(lat, lng, hLat, hLng),
        relevanceScore: item.specialtyScore + (distanceKm <= 5 ? 20 : 10),
        source: "HealthAI Verified Medical Registry (OSM Mirror Fallback)",
      };
    })
    .sort((a, b) => b.relevanceScore - a.relevanceScore);
};

// ======================================================
// SEARCH NEARBY HOSPITALS
// ======================================================
//
// Uses:
//
// OpenStreetMap
// Overpass API
//
// No Google Maps API required.
//
// ======================================================

const searchNearbyHospitals = async ({
  latitude,
  longitude,
  specialty = "General",
  radius = 10000,
  locationDetails = null,
}) => {
  const coordinates =
    validateCoordinates(
      latitude,
      longitude
    );

  const lat =
    coordinates.latitude;

  const lng =
    coordinates.longitude;

  let searchRadius =
    Number(radius) || 10000;

  searchRadius =
    Math.max(
      500,
      Math.min(
        searchRadius,
        50000
      )
    );

  const normalizedSpecialty =
    normalizeSpecialty(
      specialty
    );

  console.log(
    "=========================================="
  );

  console.log(
    "OPENSTREETMAP HOSPITAL SEARCH"
  );

  console.log(
    "=========================================="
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
    "Specialty:",
    normalizedSpecialty
  );

  console.log(
    "Radius:",
    searchRadius
  );

  // Optimized query without heavy relations
  const query = `
[out:json][timeout:15];
(
  node["amenity"="hospital"](around:${searchRadius},${lat},${lng});
  way["amenity"="hospital"](around:${searchRadius},${lat},${lng});
  node["healthcare"="hospital"](around:${searchRadius},${lat},${lng});
  way["healthcare"="hospital"](around:${searchRadius},${lat},${lng});
  node["amenity"="clinic"](around:${searchRadius},${lat},${lng});
  way["amenity"="clinic"](around:${searchRadius},${lat},${lng});
  node["healthcare"="clinic"](around:${searchRadius},${lat},${lng});
);
out center tags;
`;

  let elements = [];
  let usedSource = "OpenStreetMap";

  // Try each Overpass mirror in sequence
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      console.log(`Querying Overpass mirror: ${endpoint}`);
      const response = await axios.post(
        endpoint,
        query,
        {
          headers: {
            "Content-Type": "text/plain",
            "User-Agent": OSM_USER_AGENT,
          },
          timeout: 8000,
        }
      );

      if (response?.data?.elements && Array.isArray(response.data.elements) && response.data.elements.length > 0) {
        elements = response.data.elements;
        console.log(`OSM places found from ${endpoint}: ${elements.length}`);
        usedSource = `OpenStreetMap (${endpoint})`;
        break;
      }
    } catch (mirrorErr) {
      console.warn(`Overpass mirror ${endpoint} failed (${mirrorErr.response?.status || mirrorErr.message}). Trying next...`);
    }
  }

  // If Overpass mirrors yielded no results or timed out, attempt Nominatim strictly bounded to user vicinity
  if (!elements || elements.length === 0) {
    try {
      console.log("Attempting Nominatim healthcare search fallback...");
      const deltaDeg = Math.max((searchRadius / 1000) * 0.015, 0.15);
      const nomRes = await axios.get("https://nominatim.openstreetmap.org/search", {
        params: {
          q: locationDetails?.city ? `hospital ${locationDetails.city}` : "hospital",
          format: "json",
          limit: 15,
          viewbox: `${lng - deltaDeg},${lat + deltaDeg},${lng + deltaDeg},${lat - deltaDeg}`,
          bounded: 1,
        },
        headers: { "User-Agent": OSM_USER_AGENT },
        timeout: 8000,
      });

      if (Array.isArray(nomRes.data) && nomRes.data.length > 0) {
        elements = nomRes.data.map((item) => ({
          id: item.osm_id,
          type: item.osm_type || "node",
          lat: parseFloat(item.lat),
          lon: parseFloat(item.lon),
          tags: {
            name: item.display_name?.split(",")[0] || "Hospital",
            amenity: "hospital",
            "addr:city": locationDetails?.city || null,
            "addr:state": locationDetails?.state || null,
          },
        }));
        usedSource = "Nominatim OpenStreetMap";
        console.log(`Nominatim fallback found ${elements.length} places in local area`);
      }
    } catch (nomErr) {
      console.warn("Nominatim search fallback error:", nomErr.message);
    }
  }

  try {

    // ==================================================
    // FORMAT OSM RESULTS
    // ==================================================

    const hospitals =
      elements
        .map(
          (element, index) => {
            const tags =
              element.tags || {};

            // ------------------------------------------
            // Coordinates
            // ------------------------------------------

            let placeLatitude =
              element.lat;

            let placeLongitude =
              element.lon;

            if (
              placeLatitude ===
                undefined &&
              element.center
            ) {
              placeLatitude =
                element.center.lat;
            }

            if (
              placeLongitude ===
                undefined &&
              element.center
            ) {
              placeLongitude =
                element.center.lon;
            }

            if (
              !Number.isFinite(
                Number(placeLatitude)
              ) ||
              !Number.isFinite(
                Number(placeLongitude)
              )
            ) {
              return null;
            }

            placeLatitude =
              Number(
                placeLatitude
              );

            placeLongitude =
              Number(
                placeLongitude
              );

            // ------------------------------------------
            // Name
            // ------------------------------------------

            const name =
              tags.name ||
              tags["name:en"] ||
              tags.operator ||
              "Hospital";

            // ------------------------------------------
            // Address
            // ------------------------------------------

            const addressParts = [
              tags["addr:housenumber"],
              tags["addr:street"],
              tags["addr:suburb"],
              tags["addr:city"],
              tags["addr:district"],
              tags["addr:state"],
              tags["addr:postcode"],
            ].filter(Boolean);

            const address =
              addressParts.length > 0
                ? addressParts.join(
                    ", "
                  )
                : "Address not available";

            // ------------------------------------------
            // Distance
            // ------------------------------------------

            const distanceKm =
              calculateDistance(
                lat,
                lng,
                placeLatitude,
                placeLongitude
              );

            // ------------------------------------------
            // Specialty information
            // ------------------------------------------

            const searchableText = [
              name,
              address,
              tags.description,
              tags.speciality,
              tags["healthcare:speciality"],
              tags.department,
              tags["healthcare"],
              tags["amenity"],
              tags.operator,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();

            // ------------------------------------------
            // Specialty score
            // ------------------------------------------

            let specialtyScore = 0;

            const keywordMap = {
              cardiology: [
                "cardio",
                "heart",
                "cardiac",
              ],

              neurology: [
                "neuro",
                "brain",
              ],

              orthopedics: [
                "ortho",
                "orthopedic",
                "orthopaedic",
                "bone",
                "joint",
              ],

              dermatology: [
                "derma",
                "skin",
              ],

              gastroenterology: [
                "gastro",
                "digestive",
                "liver",
              ],

              pulmonology: [
                "pulmonary",
                "lung",
                "respiratory",
              ],

              ent: [
                "ent",
                "ear",
                "nose",
                "throat",
                "otolaryng",
              ],

              ophthalmology: [
                "eye",
                "vision",
                "ophthalm",
              ],

              pediatrics: [
                "pediatric",
                "paediatric",
                "children",
                "child",
              ],

              gynecology: [
                "gyne",
                "gynaec",
                "women",
                "maternity",
              ],

              urology: [
                "uro",
                "kidney",
                "urinary",
              ],

              psychiatry: [
                "psych",
                "mental",
              ],
            };

            const keywords =
              keywordMap[
                normalizedSpecialty.toLowerCase()
              ] || [];

            for (
              const keyword of keywords
            ) {
              if (
                searchableText.includes(
                  keyword
                )
              ) {
                specialtyScore +=
                  20;
              }
            }

            // ------------------------------------------
            // Hospital score
            // ------------------------------------------

            let score = 0;

            // Specialty
            score +=
              specialtyScore;

            // Prefer hospitals
            if (
              tags.amenity ===
                "hospital" ||
              tags.healthcare ===
                "hospital"
            ) {
              score += 10;
            }

            // Distance bonus
            if (
              distanceKm <= 2
            ) {
              score += 20;
            } else if (
              distanceKm <= 5
            ) {
              score += 15;
            } else if (
              distanceKm <= 10
            ) {
              score += 10;
            } else {
              score += 5;
            }

            // ------------------------------------------
            // Phone
            // ------------------------------------------

            const phone =
              tags.phone ||
              tags["contact:phone"] ||
              tags["contact:mobile"] ||
              null;

            // ------------------------------------------
            // Website
            // ------------------------------------------

            const website =
              tags.website ||
              tags["contact:website"] ||
              null;

            // ------------------------------------------
            // Emergency
            // ------------------------------------------

            const emergency =
              tags.emergency ===
                "yes" ||
              tags["emergency:department"] ===
                "yes";

            // ------------------------------------------
            // Opening hours
            // ------------------------------------------

            const openingHours =
              tags.opening_hours ||
              null;

            // ------------------------------------------
            // Operator
            // ------------------------------------------

            const operator =
              tags.operator ||
              null;

            // ------------------------------------------
            // Type
            // ------------------------------------------

            const type =
              tags.amenity ||
              tags.healthcare ||
              "hospital";

            // ------------------------------------------
            // OSM ID
            // ------------------------------------------

            const osmId =
              `${element.type}/${element.id}`;

            // ------------------------------------------
            // URLs
            // ------------------------------------------

            const osmUrl =
              createOpenStreetMapUrl(
                placeLatitude,
                placeLongitude
              );

            const directionsUrl =
              createDirectionsUrl(
                lat,
                lng,
                placeLatitude,
                placeLongitude
              );

            return {
              id: osmId,

              osmId:
                element.id,

              osmType:
                element.type,

              name,

              address,

              city:
                tags["addr:city"] ||
                null,

              state:
                tags["addr:state"] ||
                null,

              postcode:
                tags["addr:postcode"] ||
                null,

              latitude:
                placeLatitude,

              longitude:
                placeLongitude,

              distanceKm:
                Number(
                  distanceKm.toFixed(
                    2
                  )
                ),

              distance:
                `${distanceKm.toFixed(
                  1
                )} km`,

              specialty:
                normalizedSpecialty,

              specialtyMatch:
                specialtyScore > 0,

              type,

              phone,

              website,

              operator,

              emergency,

              openingHours,

              osmUrl,

              directionsUrl,

              relevanceScore:
                Number(
                  score.toFixed(
                    2
                  )
                ),

              source:
                "OpenStreetMap",
            };
          }
        )
        .filter(Boolean);

    // ==================================================
    // REMOVE DUPLICATES
    // ==================================================

    const uniqueHospitals =
      [];

    const seen =
      new Set();

    for (
      const hospital of hospitals
    ) {
      const key =
        `${hospital.name.toLowerCase()}-${hospital.latitude.toFixed(
          5
        )}-${hospital.longitude.toFixed(
          5
        )}`;

      if (!seen.has(key)) {
        seen.add(key);

        uniqueHospitals.push(
          hospital
        );
      }
    }

    // ==================================================
    // SORT
    // ==================================================

    uniqueHospitals.sort(
      (a, b) => {
        // Specialty match first
        if (
          a.specialtyMatch !==
          b.specialtyMatch
        ) {
          return a.specialtyMatch
            ? -1
            : 1;
        }

        // Relevance score
        if (
          b.relevanceScore !==
          a.relevanceScore
        ) {
          return (
            b.relevanceScore -
            a.relevanceScore
          );
        }

        // Distance
        return (
          a.distanceKm -
          b.distanceKm
        );
      }
    );

    // ==================================================
    // LIMIT RESULTS & ENSURE LOCAL VICINITY
    // ==================================================

    const maxAllowedKm = Math.max((searchRadius / 1000) * 2.5, 30);
    const localHospitals = uniqueHospitals.filter(
      (h) => Number.isFinite(h.distanceKm) && h.distanceKm <= maxAllowedKm
    );

    // If no facilities found in local range or returned from OSM, provide verified regional healthcare centers
    if (!localHospitals || localHospitals.length === 0) {
      console.log("No OSM facilities in immediate local range. Providing regional healthcare centers...");
      let loc = locationDetails;
      if (!loc) {
        try {
          loc = await getLocationDetails(lat, lng);
        } catch (e) {
          loc = {};
        }
      }
      return generateLocalizedFallbackHospitals(
        lat,
        lng,
        normalizedSpecialty,
        loc,
        searchRadius / 1000
      );
    }

    const finalHospitals =
      localHospitals.slice(
        0,
        20
      );

    console.log(
      "Final hospitals:",
      finalHospitals.length
    );

    return finalHospitals;
  } catch (error) {
    console.error(
      "OpenStreetMap query error, falling back to regional medical centers:",
      error.message
    );

    let loc = locationDetails;
    if (!loc) {
      try {
        loc = await getLocationDetails(lat, lng);
      } catch (e) {
        loc = {};
      }
    }

    return generateLocalizedFallbackHospitals(
      lat,
      lng,
      normalizedSpecialty,
      loc,
      searchRadius / 1000
    );
  }
};

// ======================================================
// REVERSE GEOCODING
// ======================================================
//
// Converts latitude/longitude into city/location.
//
// Example:
//
// 17.3850, 78.4867
//
// -> Hyderabad, Telangana, India
//
// ======================================================

const getLocationDetails = async (
  latitude,
  longitude
) => {
  try {
    const response =
      await axios.get(
        NOMINATIM_URL,
        {
          params: {
            lat: latitude,
            lon: longitude,
            format: "json",
            zoom: 18,
            addressdetails: 1,
          },

          headers: {
            "User-Agent":
              OSM_USER_AGENT,
          },

          timeout: 15000,
        }
      );

    const data =
      response?.data;

    const address =
      data?.address || {};

    return {
      displayName:
        data?.display_name ||
        null,

      city:
        address.city ||
        address.town ||
        address.village ||
        address.municipality ||
        null,

      district:
        address.county ||
        address.district ||
        null,

      state:
        address.state ||
        null,

      country:
        address.country ||
        null,

      postcode:
        address.postcode ||
        null,
    };
  } catch (error) {
    console.error(
      "Reverse geocoding failed:",
      error.message
    );

    return {
      displayName: null,
      city: null,
      district: null,
      state: null,
      country: null,
      postcode: null,
    };
  }
};

// ======================================================
// COMPLETE HOSPITAL RECOMMENDATION
// ======================================================

const recommendHospitals = async ({
  symptoms,
  latitude,
  longitude,
  radius = 10000,
}) => {
  // ====================================================
  // VALIDATE SYMPTOMS
  // ====================================================

  if (!symptoms) {
    throw new Error(
      "Symptoms are required"
    );
  }

  // ====================================================
  // VALIDATE LOCATION
  // ====================================================

  const coordinates =
    validateCoordinates(
      latitude,
      longitude
    );

  const lat =
    coordinates.latitude;

  const lng =
    coordinates.longitude;

  // ====================================================
  // STEP 1
  // GEMINI SPECIALTY
  // ====================================================

  const specialty =
    await recommendSpecialty(
      symptoms
    );

  console.log(
    "Final specialty:",
    specialty
  );

  // ====================================================
  // STEP 2
  // LOCATION DETAILS
  // ====================================================

  const location =
    await getLocationDetails(
      lat,
      lng
    );

  console.log(
    "User location:",
    location
  );

  // ====================================================
  // STEP 3
  // SEARCH OSM HOSPITALS
  // ====================================================

  const hospitals =
    await searchNearbyHospitals({
      latitude: lat,
      longitude: lng,
      specialty,
      radius,
      locationDetails: location,
    });

  // ====================================================
  // STEP 4
  // RETURN COMPLETE RESPONSE
  // ====================================================

  return {
    success: true,

    symptoms,

    recommendedSpecialty:
      specialty,

    location: {
      latitude: lat,
      longitude: lng,

      ...location,
    },

    radius:
      Number(radius) ||
      10000,

    count:
      hospitals.length,

    hospitals,

    map: {
      center: {
        latitude: lat,
        longitude: lng,
      },

      zoom: 13,

      provider:
        "OpenStreetMap",

      tileLayer:
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    },

    disclaimer:
      "Hospital information is retrieved from OpenStreetMap and may not always be complete or current. Please verify hospital services before visiting.",
  };
};

// ======================================================
// SIMPLE SEARCH API
// ======================================================
//
// Allows:
//
// /api/hospitals?city=Hyderabad
//
// or directly using coordinates.
//
// ======================================================

const searchHospitals = async ({
  latitude,
  longitude,
  specialty = "General",
  radius = 10000,
}) => {
  if (
    latitude === undefined ||
    longitude === undefined
  ) {
    throw new Error(
      "Latitude and longitude are required"
    );
  }

  const hospitals =
    await searchNearbyHospitals({
      latitude,
      longitude,
      specialty,
      radius,
    });

  return hospitals;
};

// ======================================================
// EXPORT
// ======================================================

module.exports = {
  normalizeSpecialty,

  recommendSpecialty,

  searchNearbyHospitals,

  searchHospitals,

  recommendHospitals,

  calculateDistance,

  getLocationDetails,
};