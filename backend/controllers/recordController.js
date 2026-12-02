const FamilyMember = require("../models/FamilyMember");
const MedicalReport = require("../models/MedicalReport");
const Prescription = require("../models/Prescription");
const Analysis = require("../models/Analysis");
const HospitalVisit = require("../models/HospitalVisit");
const Appointment = require("../models/Appointment");

// ========================================================
// GET COMPREHENSIVE MEDICAL TIMELINE FOR PATIENT
// ========================================================
const getPatientTimeline = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { patientId, type, search, startDate, endDate } = req.query;

    let targetPatientId = patientId;
    if (!targetPatientId) {
      const activeMember = await FamilyMember.findOne({
        user: userId,
        isActive: true,
      }).sort({ isSelf: -1 });
      targetPatientId = activeMember ? activeMember._id : null;
    }

    if (!targetPatientId) {
      return res.status(200).json({
        success: true,
        timeline: [],
        patient: null,
      });
    }

    const patient = await FamilyMember.findById(targetPatientId);

    // Queries scoped by user and patientId (or legacy fallback for user)
    const patientFilter = {
      user: userId,
      $or: [{ patientId: targetPatientId }, { patientId: { $exists: false } }],
    };

    const [reports, prescriptions, analyses, visits, appointments] =
      await Promise.all([
        MedicalReport.find(patientFilter).sort({ createdAt: -1 }),
        Prescription.find(patientFilter).sort({ createdAt: -1 }),
        Analysis.find(patientFilter)
          .populate("medicalReport")
          .sort({ createdAt: -1 }),
        HospitalVisit.find({ user: userId, patientId: targetPatientId }).sort({
          visitDate: -1,
        }),
        Appointment.find({ user: userId, patientId: targetPatientId }).sort({
          appointmentDate: -1,
        }),
      ]);

    const timelineItems = [];

    // Map Medical Reports
    reports.forEach((r) => {
      timelineItems.push({
        id: r._id,
        recordType: "report",
        title: r.fileName || "Medical Report",
        date: r.createdAt || r.uploadDate,
        documentUrl: r.filePath,
        category: r.reportType || "General Report",
        facility: "Diagnostic Center",
        doctor: null,
        notes: r.extractedText ? r.extractedText.slice(0, 150) + "..." : null,
        status: "Analyzed",
        raw: r,
      });
    });

    // Map Prescriptions
    prescriptions.forEach((p) => {
      timelineItems.push({
        id: p._id,
        recordType: "prescription",
        title: `Prescription by ${p.doctorName || "Physician"}`,
        date: p.prescriptionDate || p.createdAt,
        documentUrl: p.prescriptionFile,
        category: "Prescription",
        facility: p.hospitalName || "Clinic / Hospital",
        doctor: p.doctorName,
        notes: p.medicines?.map((m) => m.medicineName).join(", ") || p.prescriptionText,
        status: "Active",
        raw: p,
      });
    });

    // Map AI Analyses (X-Ray & MRI)
    analyses.forEach((a) => {
      timelineItems.push({
        id: a._id,
        recordType: a.analysisType, // "xray" or "mri"
        title: `${a.analysisType?.toUpperCase()} AI Diagnostic Analysis`,
        date: a.createdAt,
        documentUrl: a.medicalReport?.filePath || null,
        category: a.analysisType === "xray" ? "Radiology (X-Ray)" : "Neuro/Musculoskeletal (MRI)",
        facility: "HealthAI Computer Vision Lab",
        doctor: "AI Diagnostic Engine",
        notes: a.prediction
          ? `Prediction: ${a.prediction} (${a.confidence ? Math.round(a.confidence * 100) : 95}%)`
          : a.summary,
        status: a.status || "Completed",
        raw: a,
      });
    });

    // Map Hospital Visits
    visits.forEach((v) => {
      timelineItems.push({
        id: v._id,
        recordType: "visit",
        title: `Clinical Visit - ${v.visitReason || "Consultation"}`,
        date: v.visitDate || v.createdAt,
        documentUrl: v.documents?.[0] || null,
        category: v.department || "Consultation",
        facility: v.hospitalName,
        doctor: v.doctorName,
        notes: v.diagnosis ? `Diagnosis: ${v.diagnosis}. Treatment: ${v.treatment || "N/A"}` : v.notes,
        status: "Recorded",
        raw: v,
      });
    });

    // Map Appointments
    appointments.forEach((apt) => {
      timelineItems.push({
        id: apt._id,
        recordType: "appointment",
        title: `Appointment: ${apt.title}`,
        date: apt.appointmentDate,
        documentUrl: null,
        category: "Scheduled Appointment",
        facility: apt.hospitalName || "Medical Center",
        doctor: apt.doctorName,
        notes: apt.notes,
        status: apt.status || "Upcoming",
        raw: apt,
      });
    });

    // Sort all records chronologically (newest first)
    let filtered = timelineItems.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    // Apply type filter if provided
    if (type && type !== "all") {
      filtered = filtered.filter((item) => item.recordType === type);
    }

    // Apply search filter if provided
    if (search && search.trim()) {
      const q = search.toLowerCase().trim();
      filtered = filtered.filter(
        (item) =>
          item.title?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q) ||
          item.facility?.toLowerCase().includes(q) ||
          item.doctor?.toLowerCase().includes(q) ||
          item.notes?.toLowerCase().includes(q)
      );
    }

    // Apply date range filter
    if (startDate) {
      const start = new Date(startDate).getTime();
      filtered = filtered.filter((item) => new Date(item.date).getTime() >= start);
    }
    if (endDate) {
      const end = new Date(endDate).getTime();
      filtered = filtered.filter((item) => new Date(item.date).getTime() <= end);
    }

    res.status(200).json({
      success: true,
      patient,
      totalCount: filtered.length,
      timeline: filtered,
    });
  } catch (error) {
    next(error);
  }
};

// ========================================================
// GET PATIENT SUMMARY COUNTS & RECENT TIMELINE FOR DASHBOARD
// ========================================================
const getPatientSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { patientId } = req.query;

    let targetPatientId = patientId;
    if (!targetPatientId) {
      const activeMember = await FamilyMember.findOne({
        user: userId,
        isActive: true,
      }).sort({ isSelf: -1 });
      targetPatientId = activeMember ? activeMember._id : null;
    }

    const patient = targetPatientId
      ? await FamilyMember.findById(targetPatientId)
      : null;

    const patientFilter = {
      user: userId,
      ...(targetPatientId
        ? { $or: [{ patientId: targetPatientId }, { patientId: { $exists: false } }] }
        : {}),
    };

    const [reportsCount, rxCount, analysisCount, visitsCount, recentTimeline] =
      await Promise.all([
        MedicalReport.countDocuments(patientFilter),
        Prescription.countDocuments(patientFilter),
        Analysis.countDocuments(patientFilter),
        HospitalVisit.countDocuments({
          user: userId,
          ...(targetPatientId ? { patientId: targetPatientId } : {}),
        }),
        Analysis.find(patientFilter).sort({ createdAt: -1 }).limit(5),
      ]);

    res.status(200).json({
      success: true,
      patient,
      counts: {
        reports: reportsCount,
        prescriptions: rxCount,
        analyses: analysisCount,
        visits: visitsCount,
      },
      timeline: recentTimeline.map((a) => ({
        _id: a._id,
        type: a.analysisType,
        title: `${a.analysisType?.toUpperCase()} AI Diagnostic`,
        summary: a.summary || a.prediction,
        date: a.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPatientTimeline,
  getPatientSummary,
};
