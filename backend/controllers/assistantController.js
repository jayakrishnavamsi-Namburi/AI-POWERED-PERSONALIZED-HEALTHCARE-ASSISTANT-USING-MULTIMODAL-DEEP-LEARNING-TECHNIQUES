const {
  processPatientMessage,
} = require("../services/assistantService");

// ==========================================
// PATIENT ASSISTANT CHAT
// ==========================================

const chatWithAssistant = async (
  req,
  res,
  next
) => {
  try {
    const userId = req.user.id;
    const {
      message,
      conversationHistory,
      patientId,
    } = req.body;

    if (
      !message ||
      typeof message !== "string" ||
      message.trim().length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    const result = await processPatientMessage(
      userId,
      message,
      conversationHistory || [],
      patientId || req.query.patientId || null
    );

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  chatWithAssistant,
};
