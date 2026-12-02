import React, { useEffect, useMemo, useState } from "react";

import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Form,
  Alert,
  Spinner,
  Badge,
} from "react-bootstrap";

import {
  FaHospital,
  FaMapMarkerAlt,
  FaDirections,
  FaPhone,
  FaStar,
  FaSearch,
  FaLocationArrow,
  FaStethoscope,
  FaExclamationTriangle,
  FaClock,
  FaRedo,
} from "react-icons/fa";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  useMap,
} from "react-leaflet";

import L from "leaflet";

import "leaflet/dist/leaflet.css";

import { useLocation, useNavigate } from "react-router-dom";

import {
  recommendHospitals,
  getNearbyHospitals,
} from "../services/hospitalService";

import "./Hospitals.css";


// ======================================================
// FIX DEFAULT LEAFLET MARKER
// ======================================================

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",

  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",

  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});


// ======================================================
// USER LOCATION ICON
// ======================================================

const userLocationIcon = L.divIcon({
  className: "user-location-marker",
  html: `
    <div style="
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: #2563EB;
      border: 3px solid #FFFFFF;
      box-shadow: 0 2px 10px rgba(37,99,235,0.5);
      position: relative;
    ">
      <div style="
        position: absolute;
        inset: -6px;
        border-radius: 50%;
        background: rgba(37,99,235,0.25);
        animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
      "></div>
    </div>
  `,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

// ======================================================
// HOSPITAL MARKER ICONS (SELF-CONTAINED SVG)
// ======================================================

const hospitalIcon = L.divIcon({
  className: "custom-hospital-marker",
  html: `
    <div style="
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #DC2626;
      border: 3px solid #FFFFFF;
      box-shadow: 0 3px 10px rgba(0,0,0,0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #FFFFFF;
      cursor: pointer;
      transition: transform 0.2s;
    ">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </div>
  `,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16],
});

const selectedHospitalIcon = L.divIcon({
  className: "custom-hospital-marker-selected",
  html: `
    <div style="
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: #0A2540;
      border: 4px solid #38BDF8;
      box-shadow: 0 4px 14px rgba(10,37,64,0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #38BDF8;
      cursor: pointer;
      transform: scale(1.15);
    ">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </div>
  `,
  iconSize: [42, 42],
  iconAnchor: [21, 21],
  popupAnchor: [0, -21],
});

// ======================================================
// MAP CENTER & AUTO-FIT COMPONENT
// ======================================================

const MapCenter = ({ location, hospitals, selectedHospital }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    // If user clicked a specific hospital, pan directly to it
    if (selectedHospital) {
      const lat =
        selectedHospital.latitude ??
        selectedHospital.location?.latitude ??
        selectedHospital.lat;
      const lng =
        selectedHospital.longitude ??
        selectedHospital.location?.longitude ??
        selectedHospital.lng;

      if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
        map.setView([Number(lat), Number(lng)], 15, { animate: true });
        return;
      }
    }

    // Auto-fit all points (user location + nearby hospitals)
    const points = [];
    if (
      location &&
      Number.isFinite(Number(location.latitude)) &&
      Number.isFinite(Number(location.longitude))
    ) {
      points.push([Number(location.latitude), Number(location.longitude)]);
    }

    if (Array.isArray(hospitals)) {
      hospitals.forEach((h) => {
        const hLat = h.latitude ?? h.location?.latitude ?? h.lat;
        const hLng = h.longitude ?? h.location?.longitude ?? h.lng;
        if (Number.isFinite(Number(hLat)) && Number.isFinite(Number(hLng))) {
          points.push([Number(hLat), Number(hLng)]);
        }
      });
    }

    if (points.length > 1) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    } else if (points.length === 1) {
      map.setView(points[0], 13, { animate: true });
    }
  }, [location, hospitals, selectedHospital, map]);

  return null;
};


// ======================================================
// HOSPITALS PAGE
// ======================================================

const Hospitals = () => {

  // ====================================================
  // STATE
  // ====================================================

  const routerLocation = useLocation();
  const navigate = useNavigate();

  const incomingContext =
    routerLocation?.state?.caseContext ||
    routerLocation?.state?.patientCase ||
    null;

  const incomingSymptoms =
    routerLocation?.state?.symptoms ||
    incomingContext?.symptoms ||
    incomingContext?.currentCase?.symptoms ||
    "";

  const incomingScan =
    routerLocation?.state?.scan ||
    incomingContext?.scan ||
    incomingContext?.mri ||
    incomingContext?.xray ||
    null;

  const [symptoms, setSymptoms] = useState(
    typeof incomingSymptoms === "string"
      ? incomingSymptoms
      : Array.isArray(incomingSymptoms)
        ? incomingSymptoms.join(", ")
        : ""
  );

  const [hospitals, setHospitals] = useState([]);

  const [recommendation, setRecommendation] =
    useState(null);

  const [caseContext, setCaseContext] =
    useState(incomingContext);

  const [location, setLocation] =
    useState(null);

  const [loading, setLoading] =
    useState(false);

  const [locationLoading, setLocationLoading] =
    useState(false);

  const [error, setError] = useState("");

  const [searchRadius, setSearchRadius] =
    useState(10000);

  const [selectedHospital, setSelectedHospital] =
    useState(null);


  // ====================================================
  // PATIENT CASE CONTEXT
  // ====================================================

  useEffect(() => {
    if (incomingContext) {
      setCaseContext(incomingContext);
    }

    if (
      typeof incomingSymptoms === "string" &&
      incomingSymptoms.trim()
    ) {
      setSymptoms(incomingSymptoms.trim());
    }
  }, [incomingContext, incomingSymptoms]);

  const scanSummary = useMemo(() => {
    if (!incomingScan) return null;

    if (typeof incomingScan === "string") {
      return incomingScan;
    }

    return (
      incomingScan?.diagnosis ||
      incomingScan?.prediction ||
      incomingScan?.result ||
      incomingScan?.finding ||
      incomingScan?.name ||
      incomingScan?.analysis?.prediction ||
      incomingScan?.analysis?.diagnosis ||
      incomingScan?.analysis?.result ||
      incomingScan?.analysis?.mlPrediction?.class ||
      incomingScan?.analysis?.mlPrediction?.label ||
      null
    );
  }, [incomingScan]);

  // ====================================================
  // COMPLETE SCAN CONTEXT
  // ====================================================

  const scanDetails = useMemo(() => {
    if (!incomingScan) return null;

    if (typeof incomingScan === "string") {
      return {
        type: "Medical Scan",
        prediction: incomingScan,
        confidence: null,
      };
    }

    const prediction =
      incomingScan?.prediction ||
      incomingScan?.diagnosis ||
      incomingScan?.result ||
      incomingScan?.finding ||
      incomingScan?.label ||
      incomingScan?.class ||
      incomingScan?.analysis?.prediction ||
      incomingScan?.analysis?.diagnosis ||
      incomingScan?.analysis?.result ||
      incomingScan?.analysis?.mlPrediction?.class ||
      incomingScan?.analysis?.mlPrediction?.label ||
      "Scan result available";

    const rawConfidence =
      incomingScan?.confidencePercent ??
      incomingScan?.confidence ??
      incomingScan?.analysis?.confidencePercent ??
      incomingScan?.analysis?.confidence ??
      incomingScan?.analysis?.mlPrediction?.confidencePercent ??
      incomingScan?.analysis?.mlPrediction?.confidence ??
      null;

    let confidence = null;

    if (
      rawConfidence !== null &&
      rawConfidence !== undefined &&
      Number.isFinite(Number(rawConfidence))
    ) {
      const numeric = Number(rawConfidence);
      confidence = numeric <= 1 ? numeric * 100 : numeric;
    }

    return {
      type:
        incomingScan?.type ||
        incomingScan?.scanType ||
        "MRI / X-Ray",
      prediction,
      confidence,
    };
  }, [incomingScan]);

  const clinicalSummary = useMemo(() => {
    const parts = [];

    if (symptoms.trim()) {
      parts.push(`Symptoms: ${symptoms.trim()}`);
    }

    if (scanDetails) {
      let scanText =
        `${scanDetails.type}: ${scanDetails.prediction}`;

      if (scanDetails.confidence !== null) {
        scanText += ` (${scanDetails.confidence.toFixed(2)}% confidence)`;
      }

      parts.push(scanText);
    }

    return parts.join(" • ");
  }, [symptoms, scanDetails]);

  const casePatientName =
    caseContext?.name ||
    caseContext?.patientName ||
    caseContext?.patient?.name ||
    caseContext?.profile?.name ||
    "Patient";

  const goBackToPatientCase = () => {
    navigate("/patient-case", {
      state: {
        patientCase: caseContext,
      },
    });
  };

  // ====================================================
  // GET CURRENT LOCATION
  // ====================================================

  const getUserLocation = () => {
    return new Promise((resolve, reject) => {

      if (!navigator.geolocation) {
        reject(
          new Error(
            "Geolocation is not supported by your browser."
          )
        );

        return;
      }

      navigator.geolocation.getCurrentPosition(

        (position) => {

          const coords = {
            latitude:
              position.coords.latitude,

            longitude:
              position.coords.longitude,
          };

          console.log(
            "CURRENT USER LOCATION:",
            coords
          );

          resolve(coords);
        },

        (geoError) => {

          console.error(
            "GEOLOCATION ERROR:",
            geoError
          );

          let message =
            "Unable to get your location.";

          if (geoError.code === 1) {
            message =
              "Location permission was denied. Please allow location access in your browser.";
          }

          if (geoError.code === 2) {
            message =
              "Your location could not be determined.";
          }

          if (geoError.code === 3) {
            message =
              "Location request timed out. Please try again.";
          }

          reject(
            new Error(message)
          );
        },

        {
          enableHighAccuracy: true,

          timeout: 15000,

          maximumAge: 0,
        }
      );
    });
  };


  // ====================================================
  // FIND HOSPITALS BASED ON SYMPTOMS
  // ====================================================

  const handleFindHospitals = async () => {

    if (!symptoms.trim()) {

      setError(
        "Please enter your symptoms first."
      );

      return;
    }

    try {

      setLoading(true);

      setError("");

      setHospitals([]);

      setRecommendation(null);

      setSelectedHospital(null);

      // -----------------------------------------------
      // GET LOCATION
      // -----------------------------------------------

      setLocationLoading(true);

      const coords =
        await getUserLocation();

      setLocation(coords);

      setLocationLoading(false);

      // -----------------------------------------------
      // SEND TO BACKEND
      // -----------------------------------------------

      console.log(
        "Sending hospital recommendation request..."
      );

      const response =
        await recommendHospitals({
          symptoms: symptoms.trim(),
          scan: incomingScan || undefined,
          latitude: coords.latitude,
          longitude: coords.longitude,
          radius: searchRadius,
        });


      console.log(
        "HOSPITAL RECOMMENDATION:",
        response
      );


      if (
        !response ||
        response.success !== true
      ) {

        throw new Error(
          response?.message ||
            "Unable to find hospitals."
        );
      }


      // -----------------------------------------------
      // AI RECOMMENDATION
      // -----------------------------------------------

      setRecommendation(
        response.recommendation ||
          response.specialty ||
          null
      );


      // -----------------------------------------------
      // HOSPITAL RESULTS
      // -----------------------------------------------

      setHospitals(
        Array.isArray(response.hospitals)
          ? response.hospitals
          : []
      );

    } catch (err) {

      console.error(
        "Hospital search error:",
        err
      );

      setError(
        err?.message ||
          err?.response?.data?.message ||
          "Unable to find nearby hospitals."
      );

    } finally {

      setLoading(false);

      setLocationLoading(false);
    }
  };


  // ====================================================
  // NEARBY HOSPITALS ONLY
  // ====================================================

  const handleNearbyHospitals = async () => {

    try {

      setLoading(true);

      setLocationLoading(true);

      setError("");

      setHospitals([]);

      setRecommendation(null);

      setSelectedHospital(null);


      // -----------------------------------------------
      // GET LOCATION
      // -----------------------------------------------

      const coords =
        await getUserLocation();

      setLocation(coords);

      setLocationLoading(false);


      // -----------------------------------------------
      // SEARCH NEARBY
      // -----------------------------------------------

      const response =
        await getNearbyHospitals({

          latitude:
            coords.latitude,

          longitude:
            coords.longitude,

          radius:
            searchRadius,
        });


      console.log(
        "NEARBY HOSPITALS:",
        response
      );


      if (
        !response ||
        response.success !== true
      ) {

        throw new Error(
          response?.message ||
            "Unable to find nearby hospitals."
        );
      }


      setHospitals(
        Array.isArray(response.hospitals)
          ? response.hospitals
          : []
      );

    } catch (err) {

      console.error(
        "Nearby hospital error:",
        err
      );

      setError(
        err?.message ||
          err?.response?.data?.message ||
          "Unable to find nearby hospitals."
      );

    } finally {

      setLoading(false);

      setLocationLoading(false);
    }
  };


  // ====================================================
  // RETRY LOCATION
  // ====================================================

  const handleRetryLocation = async () => {

    try {

      setError("");

      setLocationLoading(true);

      const coords =
        await getUserLocation();

      setLocation(coords);

    } catch (err) {

      setError(
        err.message ||
          "Unable to get your location."
      );

    } finally {

      setLocationLoading(false);
    }
  };


  // ====================================================
  // URGENCY BADGE
  // ====================================================

  const getUrgencyVariant =
    (urgency) => {

      switch (
        urgency?.toLowerCase()
      ) {

        case "emergency":
          return "danger";

        case "urgent":
          return "warning";

        case "soon":
          return "info";

        default:
          return "success";
      }
    };


  // ====================================================
  // DISTANCE FORMAT
  // ====================================================

  const formatDistance = (
    distance
  ) => {

    if (
      distance === undefined ||
      distance === null
    ) {
      return null;
    }

    const value =
      Number(distance);

    if (!Number.isFinite(value)) {
      return null;
    }

    if (value < 1) {

      return `${Math.round(
        value * 1000
      )} m away`;

    }

    return `${value.toFixed(1)} km away`;
  };


  // ====================================================
  // GET HOSPITAL COORDINATES
  // ====================================================

  const getHospitalCoordinates =
    (hospital) => {

      const latitude =
        hospital.latitude ??
        hospital.location?.latitude ??
        hospital.geometry?.location?.lat ??
        hospital.lat;

      const longitude =
        hospital.longitude ??
        hospital.location?.longitude ??
        hospital.geometry?.location?.lng ??
        hospital.lng;

      if (
        latitude === undefined ||
        longitude === undefined
      ) {
        return null;
      }

      const lat =
        Number(latitude);

      const lng =
        Number(longitude);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng)
      ) {
        return null;
      }

      return {
        latitude: lat,
        longitude: lng,
      };
    };


  // ====================================================
  // DIRECTIONS URL
  // ====================================================

  const getDirectionsUrl =
    (hospital) => {

      const coords =
        getHospitalCoordinates(
          hospital
        );

      if (
        coords &&
        location
      ) {

        return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${location.latitude}%2C${location.longitude}%3B${coords.latitude}%2C${coords.longitude}`;
      }

      if (
        hospital.mapsUrl
      ) {
        return hospital.mapsUrl;
      }

      if (
        hospital.latitude &&
        hospital.longitude
      ) {

        return `https://www.openstreetmap.org/?mlat=${hospital.latitude}&mlon=${hospital.longitude}#map=16/${hospital.latitude}/${hospital.longitude}`;
      }

      return "#";
    };


  // ====================================================
  // MAP DEFAULT CENTER
  // ====================================================

  const mapCenter = location
    ? [
        location.latitude,
        location.longitude,
      ]
    : [20.5937, 78.9629];


  // ====================================================
  // RENDER
  // ====================================================

  return (
    <div className="hospitals-page">

      <Container className="py-4">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="hospital-header mb-4">

          <div className="hospital-header-icon">
            <FaHospital />
          </div>

          <div>

            <h1>
              Find Nearby Hospitals
            </h1>

            <p>
              Find nearby healthcare facilities using
              the patient's symptoms plus the available
              MRI/X-Ray scan information.
            </p>

          </div>

        </div>

        {caseContext && (
          <Card className="mb-4 border-0 shadow-sm">
            <Card.Body>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div>
                  <div className="text-muted small text-uppercase fw-semibold">
                    Patient Case
                  </div>
                  <h5 className="mb-1">
                    {casePatientName}'s personalized hospital search
                  </h5>
                  <p className="mb-0 text-muted">
                    Using the symptoms and scan information from the current
                    patient case. You can edit the symptoms below before searching.
                  </p>
                  {scanSummary && (
                    <div className="mt-2">
                      <Badge bg="info" text="dark">
                        Scan context: {scanSummary}
                      </Badge>
                    </div>
                  )}
                </div>

                <Button
                  variant="outline-primary"
                  onClick={goBackToPatientCase}
                >
                  Back to Patient Case
                </Button>
              </div>
            </Card.Body>
          </Card>
        )}

        {/* =================================================
            SEARCH CARD
        ================================================= */}

        <Card className="hospital-search-card">

          <Card.Body>

            <div className="search-title">

              <FaStethoscope />

              <div>

                <h5>
                  Tell us what you're
                  experiencing
                </h5>

                <p>
                  Our recommendation uses the
                  patient's symptoms together with
                  the available MRI/X-Ray scan result
                  to identify the most relevant
                  healthcare specialty and nearby
                  hospitals.
                </p>

              </div>

            </div>


            {/* SYMPTOMS */}

            <Form.Group className="mb-3">

              <Form.Label>
                Symptoms
              </Form.Label>

              <Form.Control
                as="textarea"
                rows={4}
                value={symptoms}
                onChange={(e) =>
                  setSymptoms(
                    e.target.value
                  )
                }
                placeholder="Example: chest pain, shortness of breath, dizziness..."
              />

              {caseContext && (
                <Form.Text className="text-muted">
                  Symptoms were pre-filled from the current patient case.
                </Form.Text>
              )}

            </Form.Group>

            {scanDetails && (
              <div
                className="mb-3 p-3 border rounded-3"
                style={{ background: "#f8f9fa" }}
              >
                <div className="d-flex align-items-start gap-3">
                  <div style={{ fontSize: "28px", lineHeight: 1 }}>
                    🧠
                  </div>
                  <div className="flex-grow-1">
                    <div className="small text-muted text-uppercase fw-semibold">
                      Scan Context
                    </div>
                    <div className="fw-bold mt-1">
                      {scanDetails.type}: {scanDetails.prediction}
                    </div>
                    {scanDetails.confidence !== null && (
                      <div className="small text-muted mt-1">
                        Model confidence: {scanDetails.confidence.toFixed(2)}%
                      </div>
                    )}
                    <div className="small text-muted mt-2">
                      This scan result will be considered together with
                      the symptoms when requesting the hospital recommendation.
                    </div>
                  </div>
                </div>
              </div>
            )}


            {/* RADIUS */}

            <Form.Group className="mb-3">

              <Form.Label>
                Search radius
              </Form.Label>

              <Form.Select
                value={searchRadius}
                onChange={(e) =>
                  setSearchRadius(
                    Number(e.target.value)
                  )
                }
              >

                <option value={5000}>
                  Within 5 km
                </option>

                <option value={10000}>
                  Within 10 km
                </option>

                <option value={20000}>
                  Within 20 km
                </option>

                <option value={50000}>
                  Within 50 km
                </option>

              </Form.Select>

            </Form.Group>


            {/* ERROR */}

            {error && (

              <Alert
                variant="danger"
                className="d-flex align-items-center justify-content-between gap-2"
              >

                <div className="d-flex align-items-center gap-2">

                  <FaExclamationTriangle />

                  <span>
                    {error}
                  </span>

                </div>

                <Button
                  variant="outline-danger"
                  size="sm"
                  onClick={
                    handleRetryLocation
                  }
                >

                  <FaRedo />

                </Button>

              </Alert>

            )}


            {/* ACTIONS */}

            <div className="hospital-actions">

              <Button
                className="find-hospital-btn"
                onClick={
                  handleFindHospitals
                }
                disabled={
                  loading ||
                  locationLoading
                }
              >

                {loading ||
                locationLoading ? (

                  <>

                    <Spinner
                      size="sm"
                      className="me-2"
                    />

                    Finding hospitals...

                  </>

                ) : (

                  <>

                    <FaSearch
                      className="me-2"
                    />

                    Find Hospitals
                    Near Me

                  </>

                )}

              </Button>


              <Button
                variant="outline-secondary"
                onClick={
                  handleNearbyHospitals
                }
                disabled={
                  loading ||
                  locationLoading
                }
              >

                <FaLocationArrow
                  className="me-2"
                />

                Nearby Hospitals

              </Button>

            </div>

          </Card.Body>

        </Card>


        {/* =================================================
            LOCATION STATUS
        ================================================= */}

        {location && (

          <div className="location-info mt-3">

            <FaMapMarkerAlt />

            <span>
              Your current location is being
              used to find nearby hospitals.
            </span>

            <small>
              {location.latitude.toFixed(5)},
              {" "}
              {location.longitude.toFixed(5)}
            </small>

          </div>

        )}


        {/* =================================================
            AI RECOMMENDATION
        ================================================= */}

        {recommendation && (

          <>
            {clinicalSummary && (
              <Card className="mt-4 border-0 shadow-sm">
                <Card.Body>
                  <div className="text-muted small text-uppercase fw-semibold mb-2">
                    Personalized Clinical Context
                  </div>
                  <p className="mb-0">{clinicalSummary}</p>
                </Card.Body>
              </Card>
            )}

            <Card
              className="recommendation-card mt-4"
            >

            <Card.Body>

              <div className="recommendation-header">

                <div className="recommendation-icon">

                  <FaStethoscope />

                </div>

                <div>

                  <small>
                    AI HEALTHCARE
                    RECOMMENDATION
                  </small>

                  <h4>
                    Recommended Healthcare Specialty
                  </h4>

                </div>

              </div>


              <Row className="mt-3">

                <Col
                  md={6}
                  className="mb-3"
                >

                  <div className="recommendation-item">

                    <span>
                      Specialty
                    </span>

                    <strong>

                      {typeof recommendation ===
                      "string"
                        ? recommendation
                        : recommendation.specialty ||
                          recommendation.recommendedSpecialty ||
                          "General Medicine"}

                    </strong>

                  </div>

                </Col>


                <Col
                  md={6}
                  className="mb-3"
                >

                  <div className="recommendation-item">

                    <span>
                      Urgency
                    </span>

                    <Badge
                      bg={getUrgencyVariant(
                        recommendation?.urgency
                      )}
                    >

                      {recommendation?.urgency ||
                        "routine"}

                    </Badge>

                  </div>

                </Col>

              </Row>


              {recommendation?.reason && (

                <div className="recommendation-reason">

                  <strong>
                    Why:
                  </strong>

                  <span>
                    {recommendation.reason}
                  </span>

                </div>

              )}

            </Card.Body>

            </Card>
          </>

        )}


        {/* =================================================
            MAP
        ================================================= */}

        {location && (

          <Card className="hospital-map-card mt-4">

            <Card.Body className="p-0">

              <div className="map-header">

                <div>

                  <h4>
                    <FaMapMarkerAlt />
                    Hospitals Near You
                  </h4>

                  <span>
                    OpenStreetMap
                  </span>

                </div>

                <Badge bg="primary">

                  {hospitals.length} found

                </Badge>

              </div>


              <div
                className="hospital-map-container"
              >

                <MapContainer
                  center={mapCenter}
                  zoom={13}
                  scrollWheelZoom={true}
                  style={{
                    height: "500px",
                    width: "100%",
                  }}
                >

                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />


                  <MapCenter
                    location={location}
                    hospitals={hospitals}
                    selectedHospital={selectedHospital}
                  />


                  {/* USER */}

                  <Marker
                    position={[
                      location.latitude,
                      location.longitude,
                    ]}
                    icon={
                      userLocationIcon
                    }
                  >

                    <Popup>

                      <strong>
                        Your Location
                      </strong>

                      <br />

                      You are here.

                    </Popup>

                  </Marker>


                  {/* SEARCH RADIUS */}

                  <Circle
                    center={[
                      location.latitude,
                      location.longitude,
                    ]}
                    radius={
                      searchRadius
                    }
                    pathOptions={{
                      fillOpacity: 0.08,
                    }}
                  />


                  {/* HOSPITALS */}

                  {hospitals.map(
                    (hospital, index) => {

                      const coords =
                        getHospitalCoordinates(
                          hospital
                        );

                      if (!coords) {
                        return null;
                      }

                      return (

                        <Marker
                          key={
                            hospital.placeId ||
                            hospital.id ||
                            hospital._id ||
                            index
                          }
                          position={[
                            coords.latitude,
                            coords.longitude,
                          ]}
                          icon={
                            selectedHospital === hospital
                              ? selectedHospitalIcon
                              : hospitalIcon
                          }
                          eventHandlers={{
                            click: () =>
                              setSelectedHospital(
                                hospital
                              ),
                          }}
                        >

                          <Popup>

                            <div
                              style={{
                                minWidth:
                                  "220px",
                              }}
                            >

                              <strong>
                                {hospital.name ||
                                  "Hospital"}
                              </strong>

                              <br />

                              <small>

                                {hospital.address ||
                                  "Address unavailable"}

                              </small>

                              <br />

                              {formatDistance(
                                hospital.distance
                              ) && (

                                <Badge
                                  bg="primary"
                                  className="mt-2"
                                >

                                  {formatDistance(
                                    hospital.distance
                                  )}

                                </Badge>

                              )}

                            </div>

                          </Popup>

                        </Marker>

                      );
                    }
                  )}

                </MapContainer>

              </div>

            </Card.Body>

          </Card>

        )}


        {/* =================================================
            RESULTS HEADER
        ================================================= */}

        {hospitals.length > 0 && (

          <div className="hospital-results mt-4">

            <div className="results-heading">

              <div>

                <h3>
                  Recommended Hospitals
                </h3>

                <p>
                  {hospitals.length} healthcare
                  facilities found near you
                </p>

              </div>

              <FaHospital />

            </div>


            {/* =================================================
                HOSPITAL CARDS
            ================================================= */}

            <Row>

              {hospitals.map(
                (hospital, index) => {

                  const coordinates =
                    getHospitalCoordinates(
                      hospital
                    );

                  const distance =
                    formatDistance(
                      hospital.distance
                    );

                  return (

                    <Col
                      lg={6}
                      key={
                        hospital.placeId ||
                        hospital.id ||
                        hospital._id ||
                        index
                      }
                      className="mb-4"
                    >

                      <Card
                        className={`hospital-card h-100 ${
                          selectedHospital ===
                          hospital
                            ? "hospital-card-selected"
                            : ""
                        }`}
                        onClick={() =>
                          setSelectedHospital(
                            hospital
                          )
                        }
                      >

                        <Card.Body>

                          {/* TOP */}

                          <div className="hospital-card-top">

                            <div className="hospital-icon">

                              <FaHospital />

                            </div>


                            <div className="hospital-main">

                              <h4>
                                {hospital.name ||
                                  "Hospital"}
                              </h4>


                              <div className="hospital-address">

                                <FaMapMarkerAlt />

                                <span>
                                  {hospital.address ||
                                    hospital.formattedAddress ||
                                    "Address unavailable"}
                                </span>

                              </div>

                            </div>

                          </div>


                          {/* META */}

                          <div className="hospital-meta">

                            {distance && (

                              <span>

                                <FaMapMarkerAlt />

                                {distance}

                              </span>

                            )}


                            {hospital.rating !==
                              undefined &&
                              Number(
                                hospital.rating
                              ) > 0 && (

                                <span>

                                  <FaStar />

                                  {Number(
                                    hospital.rating
                                  ).toFixed(1)}

                                </span>

                              )}


                            {hospital.openNow !==
                              undefined &&
                              hospital.openNow !==
                                null && (

                                <Badge
                                  bg={
                                    hospital.openNow
                                      ? "success"
                                      : "secondary"
                                  }
                                >

                                  <FaClock className="me-1" />

                                  {hospital.openNow
                                    ? "Open now"
                                    : "Closed"}

                                </Badge>

                              )}

                          </div>


                          {/* SPECIALTY */}

                          {(hospital.specialty ||
                            recommendation) && (

                            <div className="hospital-specialty mt-3">

                              <FaStethoscope />

                              <span>

                                {hospital.specialty ||
                                  (typeof recommendation ===
                                  "string"
                                    ? recommendation
                                    : recommendation?.specialty ||
                                      "Recommended specialty")}

                              </span>

                            </div>

                          )}


                          {/* BUTTONS */}

                          <div className="hospital-buttons mt-3">

                            {coordinates && (

                              <Button
                                variant="outline-primary"
                                href={getDirectionsUrl(
                                  hospital
                                )}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) =>
                                  e.stopPropagation()
                                }
                              >

                                <FaDirections
                                  className="me-2"
                                />

                                Directions

                              </Button>

                            )}


                            {hospital.phone && (

                              <Button
                                variant="outline-success"
                                href={`tel:${hospital.phone}`}
                                onClick={(e) =>
                                  e.stopPropagation()
                                }
                              >

                                <FaPhone
                                  className="me-2"
                                />

                                Call

                              </Button>

                            )}

                          </div>

                        </Card.Body>

                      </Card>

                    </Col>

                  );
                }
              )}

            </Row>

          </div>

        )}


        {selectedHospital && caseContext && (
          <Card className="mt-4 border-0 shadow-sm">
            <Card.Body>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div>
                  <div className="text-muted small text-uppercase fw-semibold">
                    Next Step
                  </div>
                  <h5 className="mb-1">
                    {selectedHospital.name || "Selected hospital"}
                  </h5>
                  <p className="mb-0 text-muted">
                    This hospital was selected using the patient's
                    symptoms and available scan context. Continue
                    to prescription and medicines.
                  </p>
                </div>

                <Button
                  variant="primary"
                  onClick={() =>
                    navigate("/prescriptions", {
                      state: {
                        patientCase: caseContext,
                        caseContext,
                        selectedHospital,
                        hospital: selectedHospital,
                        symptoms,
                        scan: incomingScan || null,
                      },
                    })
                  }
                >
                  Continue to Prescription →
                </Button>
              </div>
            </Card.Body>
          </Card>
        )}

        {/* =================================================
            NO RESULTS
        ================================================= */}

        {!loading &&
          !error &&
          location &&
          hospitals.length === 0 && (

            <Alert
              variant="info"
              className="mt-4"
            >

              <FaHospital className="me-2" />

              No hospitals were found within{" "}
              {searchRadius / 1000} km of your
              current location.

            </Alert>

          )}

      </Container>

    </div>
  );
};


export default Hospitals;