import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { PatientProvider } from "./context/PatientContext";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import PatientCase from "./pages/PatientCase";
import Dashboard from "./pages/Dashboard";
import Assistant from "./pages/Assistant";
import FamilyMembers from "./pages/FamilyMembers";
import FamilyDashboard from "./pages/FamilyDashboard";
import MedicalHistory from "./pages/MedicalHistory";
import HospitalVisits from "./pages/HospitalVisits";
import Xray from "./pages/Xray";
import MRI from "./pages/MRI";
import Reports from "./pages/Reports";
import Prescriptions from "./pages/Prescriptions";
import Symptoms from "./pages/Symptoms";
import Recommendations from "./pages/Recommendations";
import Reminders from "./pages/Reminders";
import Hospitals from "./pages/Hospitals";
import Medicines from "./pages/Medicines";
import About from "./pages/About";

function AppContent() {
  const location = useLocation();

  // Hide Navbar and Footer on authentication pages
  const hideLayout =
    location.pathname === "/login" ||
    location.pathname === "/register";

  return (
    <>
      {!hideLayout && <Navbar />}

      <Routes>
        {/* HOME & MARKETING */}
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />

        {/* AUTHENTICATION */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* CLINICAL DASHBOARD & AI ASSISTANT */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/assistant" element={<Assistant />} />

        {/* FAMILY MANAGEMENT & UNIFIED TIMELINE */}
        <Route path="/family" element={<FamilyMembers />} />
        <Route path="/family-dashboard" element={<FamilyDashboard />} />
        <Route path="/medical-history" element={<MedicalHistory />} />
        <Route path="/hospital-visits" element={<HospitalVisits />} />

        {/* AI DIAGNOSTICS & IMAGING */}
        <Route path="/xray" element={<Xray />} />
        <Route path="/mri" element={<MRI />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/prescriptions" element={<Prescriptions />} />
        <Route path="/symptoms" element={<Symptoms />} />

        {/* CARE PLAN & FACILITY FINDER */}
        <Route path="/recommendations" element={<Recommendations />} />
        <Route path="/reminders" element={<Reminders />} />
        <Route path="/hospitals" element={<Hospitals />} />
        <Route path="/medicines" element={<Medicines />} />
        <Route path="/patient-case" element={<PatientCase />} />
      </Routes>

      {!hideLayout && <Footer />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PatientProvider>
          <AppContent />
        </PatientProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
