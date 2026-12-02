const fs = require("fs");
const path = require("path");

const { geminiModel } = require("../config/gemini");

// =====================================================
// MRI GEMINI ANALYSIS
// =====================================================

const analyzeMRIWithGemini = async ({
  imagePath,
  mlResult,
}) => {
  if (!imagePath) {
    throw new Error(
      "MRI image path is required."
    );
  }

  if (!mlResult?.prediction) {
    throw new Error(
      "MRI ML prediction is required."
    );
  }

  if (!fs.existsSync(imagePath)) {
    throw new Error(
      `MRI image not found: ${imagePath}`
    );
  }

  // ===================================================
  // READ MRI IMAGE
  // ===================================================

  const imageBuffer =
    fs.readFileSync(imagePath);

  const mimeType = getMimeType(
    path.extname(imagePath)
  );

  // ===================================================
  // ML RESULT
  // ===================================================

  const prediction =
    mlResult.prediction;

  const probabilities =
    mlResult.probabilities || {};

  const topPredictions =
    mlResult.topPredictions || [];

  // ===================================================
  // GEMINI PROMPT
  // ===================================================

  const prompt = `
You are an AI-assisted medical imaging explanation
assistant used for a healthcare research and
demonstration project.

Analyze the provided brain MRI image together with
the output from a trained MRI classification model.

IMPORTANT RULES:

1. This is a research/demo system.
2. Do NOT provide a clinical diagnosis.
3. Do NOT prescribe medicines.
4. Do NOT claim certainty.
5. Do NOT replace or override the ML model prediction.
6. Treat the ML prediction as an AI model result.
7. Explain the result in educational language.
8. If the MRI image appears inconsistent with the
   model prediction, mention that the result should
   be reviewed by a qualified medical professional.
9. Discuss uncertainty when confidence is moderate
   or low.
10. Do not invent patient history, symptoms, age,
    medical history, or other information.
11. Do not claim that the patient definitely has or
    does not have a tumor.

----------------------------------------
TRAINED MODEL INFORMATION
----------------------------------------

Predicted class:
${prediction.class}

Prediction confidence:
${prediction.confidencePercent}%

Result type:
${prediction.resultType || "Unknown"}

Class probabilities:
${JSON.stringify(probabilities, null, 2)}

Top predictions:
${JSON.stringify(topPredictions, null, 2)}

----------------------------------------
TASK
----------------------------------------

Review the MRI image and the model output.

Provide a structured educational explanation.

Return ONLY valid JSON.

Use exactly this structure:

{
  "assessment": "Brief educational assessment of the AI model result.",
  "imageObservations": [
    "Observation 1",
    "Observation 2"
  ],
  "modelInterpretation": "Explain what the trained model prediction means.",
  "confidenceInterpretation": "Explain the meaning and limitations of the confidence score.",
  "possibleConsiderations": [
    "Educational consideration 1",
    "Educational consideration 2"
  ],
  "recommendedNextSteps": [
    "Educational next step 1",
    "Educational next step 2"
  ],
  "limitations": [
    "Limitation 1",
    "Limitation 2"
  ],
  "safetyNote": "AI-assisted research/demo output only. Not a clinical diagnosis."
}

Keep the explanation clear and suitable for a
healthcare research project.
`;

  // ===================================================
  // CALL GEMINI
  // ===================================================

  try {
    console.log(
      "\nSending MRI image to Gemini..."
    );

    const result =
      await geminiModel.generateContent([
        {
          text: prompt,
        },

        {
          inlineData: {
            mimeType,
            data:
              imageBuffer.toString(
                "base64"
              ),
          },
        },
      ]);

    const response =
      await result.response;

    const text =
      response.text();

    console.log(
      "\n========== GEMINI MRI RESPONSE =========="
    );

    console.log(text);

    // =================================================
    // PARSE JSON
    // =================================================

    const parsed =
      parseGeminiJSON(text);

    return {
      success: true,
      available: true,
      ...parsed,
    };
  } catch (error) {
    console.error(
      "MRI Gemini analysis error:",
      error
    );

    throw new Error(
      `Gemini MRI analysis failed: ${error.message}`
    );
  }
};


// =====================================================
// MIME TYPE
// =====================================================

const getMimeType = (
  extension
) => {
  const ext =
    extension.toLowerCase();

  const mimeTypes = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
  };

  return (
    mimeTypes[ext] ||
    "image/jpeg"
  );
};


// =====================================================
// PARSE GEMINI JSON
// =====================================================

const parseGeminiJSON = (
  text
) => {
  // -----------------------------------------------
  // Direct JSON
  // -----------------------------------------------

  try {
    return JSON.parse(text);
  } catch (error) {
    // Continue
  }

  // -----------------------------------------------
  // Remove markdown code fences
  // -----------------------------------------------

  const cleaned =
    text
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

  try {
    return JSON.parse(cleaned);
  } catch (error) {
    // Continue
  }

  // -----------------------------------------------
  // Try extracting JSON object
  // -----------------------------------------------

  const start =
    cleaned.indexOf("{");

  const end =
    cleaned.lastIndexOf("}");

  if (
    start !== -1 &&
    end !== -1 &&
    end > start
  ) {
    const jsonText =
      cleaned.substring(
        start,
        end + 1
      );

    try {
      return JSON.parse(
        jsonText
      );
    } catch (error) {
      // Continue
    }
  }

  // -----------------------------------------------
  // Fallback
  // -----------------------------------------------

  return {
    assessment: text,

    imageObservations: [],

    modelInterpretation: "",

    confidenceInterpretation: "",

    possibleConsiderations: [],

    recommendedNextSteps: [],

    limitations: [
      "Gemini response could not be parsed into structured JSON.",
    ],

    safetyNote:
      "AI-assisted research/demo output only. Not a clinical diagnosis.",
  };
};


module.exports = {
  analyzeMRIWithGemini,
};