const {
  generateRecommendations,
  generateDietRecommendations,
} = require("./geminiFriendService");

// ==========================================
// GENERAL HEALTH RECOMMENDATIONS
// ==========================================

const processRecommendations = async (
  patientInfo = {},
  symptoms = "",
  previousAnalysis = ""
) => {
  try {
    console.log(
      "=========================================="
    );

    console.log(
      "STARTING PERSONALIZED HEALTH RECOMMENDATION"
    );

    console.log(
      "=========================================="
    );

    const result =
      await generateRecommendations(
        patientInfo,
        symptoms,
        previousAnalysis
      );

    console.log(
      "Health recommendations completed."
    );

    return {
      success: true,

      recommendations:
        result,

      aiProvider:
        "friend_gemini",

      disclaimer:
        "AI-assisted general health information only. Not a clinical diagnosis or prescription.",
    };
  } catch (error) {
    console.error(
      "Recommendation Service Error:",
      error.message
    );

    throw error;
  }
};

// ==========================================
// DIET RECOMMENDATIONS
// ==========================================

const processDietRecommendations =
  async (
    patientInfo = {},
    healthCondition = "",
    symptoms = ""
  ) => {
    try {
      console.log(
        "=========================================="
      );

      console.log(
        "STARTING DIET RECOMMENDATION ANALYSIS"
      );

      console.log(
        "=========================================="
      );

      const result =
        await generateDietRecommendations(
          patientInfo,
          healthCondition,
          symptoms
        );

      console.log(
        "Diet recommendations completed."
      );

      return {
        success: true,

        recommendations:
          result,

        aiProvider:
          "friend_gemini",

        disclaimer:
          "AI-assisted general nutritional information only. Consult a qualified doctor or registered dietitian for personalized medical nutrition advice.",
      };
    } catch (error) {
      console.error(
        "Diet Recommendation Service Error:",
        error.message
      );

      throw error;
    }
  };

module.exports = {
  processRecommendations,
  processDietRecommendations,
};