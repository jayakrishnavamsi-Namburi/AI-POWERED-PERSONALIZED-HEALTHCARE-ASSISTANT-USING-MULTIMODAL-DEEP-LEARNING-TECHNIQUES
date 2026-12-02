const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");

const Analysis = require("../models/Analysis");
const geminiService = require("./geminiService");

// ==========================================
// CONFIGURATION
// ==========================================

const PYTHON_PATH = process.env.PYTHON_PATH;

const XRAY_MODEL_PATH =
  process.env.XRAY_MODEL_PATH ||
  "../medicalModel/xray_all_model";

const XRAY_PREDICT_SCRIPT =
  process.env.XRAY_PREDICT_SCRIPT ||
  "../medicalModel/xray_all_model/ml/predict.py";

// ==========================================
// GET ABSOLUTE PATH
// ==========================================

function getAbsolutePath(filePath) {
  if (path.isAbsolute(filePath)) {
    return filePath;
  }

  return path.resolve(__dirname, "..", filePath);
}

// ==========================================
// RUN PYTHON X-RAY MODEL
// ==========================================

function runXrayML(imagePath) {
  return new Promise((resolve, reject) => {
    const pythonExecutable = PYTHON_PATH;

    if (!pythonExecutable) {
      return reject(
        new Error(
          "PYTHON_PATH is not configured in .env"
        )
      );
    }

    const scriptPath = getAbsolutePath(
      XRAY_PREDICT_SCRIPT
    );

    const absoluteImagePath = path.isAbsolute(imagePath)
      ? imagePath
      : getAbsolutePath(imagePath);

    // ------------------------------------------
    // Check Python
    // ------------------------------------------

    if (!fs.existsSync(pythonExecutable)) {
      return reject(
        new Error(
          `Python executable not found: ${pythonExecutable}`
        )
      );
    }

    // ------------------------------------------
    // Check prediction script
    // ------------------------------------------

    if (!fs.existsSync(scriptPath)) {
      return reject(
        new Error(
          `X-Ray prediction script not found: ${scriptPath}`
        )
      );
    }

    // ------------------------------------------
    // Check image
    // ------------------------------------------

    if (!fs.existsSync(absoluteImagePath)) {
      return reject(
        new Error(
          `X-Ray image not found: ${absoluteImagePath}`
        )
      );
    }

    console.log("==========================================");
    console.log("Starting X-Ray ML");
    console.log("Python:", pythonExecutable);
    console.log("Script:", scriptPath);
    console.log("Image:", absoluteImagePath);
    console.log("==========================================");

    const pythonProcess = spawn(
      pythonExecutable,
      [
        scriptPath,
        absoluteImagePath,
      ],
      {
        windowsHide: true,
      }
    );

    let stdout = "";
    let stderr = "";

    // ------------------------------------------
    // STDOUT
    // ------------------------------------------

    pythonProcess.stdout.on(
      "data",
      (data) => {
        stdout += data.toString();
      }
    );

    // ------------------------------------------
    // STDERR
    // ------------------------------------------

    pythonProcess.stderr.on(
      "data",
      (data) => {
        stderr += data.toString();
      }
    );

    // ------------------------------------------
    // PROCESS ERROR
    // ------------------------------------------

    pythonProcess.on(
      "error",
      (error) => {
        reject(
          new Error(
            `Failed to start Python: ${error.message}`
          )
        );
      }
    );

    // ------------------------------------------
    // PROCESS CLOSE
    // ------------------------------------------

    pythonProcess.on(
      "close",
      (code) => {
        console.log(
          "Python process exited with code:",
          code
        );

        if (stderr) {
          console.log(
            "Python stderr:",
            stderr
          );
        }

        if (code !== 0) {
          return reject(
            new Error(
              stderr ||
                `X-Ray ML process failed with code ${code}`
            )
          );
        }

        try {
          const result =
            JSON.parse(stdout.trim());

          resolve(result);
        } catch (error) {
          console.error(
            "Python returned invalid JSON:"
          );

          console.error(stdout);

          reject(
            new Error(
              "Could not parse X-Ray ML response"
            )
          );
        }
      }
    );
  });
}

// ==========================================
// BUILD GEMINI PROMPT
// ==========================================

function buildXrayPrompt(
  mlPrediction,
  user
) {
  const bodyPart =
    mlPrediction?.bodyPart?.label ||
    "Unknown";

  const bodyConfidence =
    mlPrediction?.bodyPart?.confidence || 0;

  const fractureDetected =
    mlPrediction?.fracture?.detected || false;

  const fractureProbability =
    mlPrediction?.fracture?.probability || 0;

  const localization =
    mlPrediction?.localization;

  const regions =
    localization?.regions || [];

  return `
You are a healthcare AI assistant.

Analyze the following X-Ray machine-learning result.

IMPORTANT:
- This is an AI-assisted research/demo system.
- Do NOT provide a definitive medical diagnosis.
- Do NOT claim certainty.
- Clearly explain that a qualified doctor/radiologist must review the original X-Ray.
- Use simple language suitable for a patient.

PATIENT INFORMATION:
Name: ${user?.name || "Patient"}
User ID: ${user?._id || user?.id || "Unknown"}
Email: ${user?.email || "Unknown"}

X-RAY ML RESULT:

Body Part:
${bodyPart}

Body Part Confidence:
${(bodyConfidence * 100).toFixed(2)}%

Fracture Detected:
${fractureDetected ? "Yes" : "No"}

Fracture Probability:
${(fractureProbability * 100).toFixed(2)}%

Fracture Threshold:
${mlPrediction?.fracture?.threshold ?? 0.55}

Localization Detected:
${localization?.detected ? "Yes" : "No"}

Number of Potential Regions:
${localization?.count || 0}

Potential Regions:
${JSON.stringify(regions, null, 2)}

Please provide the response using these sections:

1. X-Ray Summary
2. Detected Body Part
3. Fracture Analysis
4. Localization Analysis
5. Possible Interpretation
6. Important Limitations
7. Recommended Next Step

Remember:
This is not a clinical diagnosis.
Recommend professional medical/radiology review.
`;
}

// ==========================================
// ANALYZE X-RAY WITH GEMINI
// ==========================================

async function generateXrayExplanation(
  mlPrediction,
  user
) {
  const prompt = buildXrayPrompt(
    mlPrediction,
    user
  );

  // Your Gemini API
  const response =
    await geminiService.generateContent(
      prompt
    );

  return response;
}

// ==========================================
// MAIN X-RAY ANALYSIS
// ==========================================

async function analyzeXray({
  imagePath,
  user,
}) {
  let analysisRecord = null;

  try {
    // ----------------------------------------
    // STEP 1: RUN ML
    // ----------------------------------------

    const mlPrediction =
      await runXrayML(imagePath);

    if (
      !mlPrediction ||
      mlPrediction.success !== true
    ) {
      throw new Error(
        "X-Ray ML prediction failed"
      );
    }

    // ----------------------------------------
    // STEP 2: CREATE PROCESSING RECORD
    // ----------------------------------------

    analysisRecord =
      await Analysis.create({
        user: user._id,

        analysisType: "xray",

        prediction:
          mlPrediction?.fracture?.detected
            ? "Fracture detected"
            : "No fracture detected",

        confidence:
          mlPrediction?.fracture
            ?.probability || 0,

        findings: [
          `Body part: ${
            mlPrediction?.bodyPart?.label ||
            "Unknown"
          }`,

          `Body part confidence: ${
            (
              (mlPrediction?.bodyPart
                ?.confidence || 0) * 100
            ).toFixed(2)
          }%`,

          `Fracture probability: ${
            (
              (mlPrediction?.fracture
                ?.probability || 0) * 100
            ).toFixed(2)
          }%`,

          `Potential fracture regions: ${
            mlPrediction?.localization
              ?.count || 0
          }`,
        ],

        aiProvider: "ml_model",

        status: "processing",
      });

    // ----------------------------------------
    // STEP 3: GEMINI EXPLANATION
    // ----------------------------------------

    const aiExplanation =
      await generateXrayExplanation(
        mlPrediction,
        user
      );

    // ----------------------------------------
    // STEP 4: UPDATE DATABASE
    // ----------------------------------------

    analysisRecord.summary =
      mlPrediction?.fracture?.detected
        ? "AI model detected indicators suggestive of fracture."
        : "AI model did not detect indicators above the configured fracture threshold.";

    analysisRecord.explanation =
      aiExplanation;

    analysisRecord.aiProvider =
      "gemini";

    analysisRecord.status =
      "completed";

    await analysisRecord.save();

    // ----------------------------------------
    // STEP 5: RETURN RESULT
    // ----------------------------------------

    return {
      success: true,

      mlPrediction,

      aiExplanation,

      database: {
        saved: true,
        analysisId:
          analysisRecord._id,
      },

      disclaimer:
        "AI-assisted research/demo result. Not a clinical diagnosis.",
    };
  } catch (error) {
    console.error(
      "=========================================="
    );

    console.error(
      "X-RAY SERVICE ERROR"
    );

    console.error(error);

    console.error(
      "=========================================="
    );

    // ----------------------------------------
    // UPDATE FAILED RECORD
    // ----------------------------------------

    if (analysisRecord) {
      analysisRecord.status =
        "failed";

      await analysisRecord.save();
    }

    throw error;
  }
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {
  runXrayML,
  generateXrayExplanation,
  analyzeXray,
};