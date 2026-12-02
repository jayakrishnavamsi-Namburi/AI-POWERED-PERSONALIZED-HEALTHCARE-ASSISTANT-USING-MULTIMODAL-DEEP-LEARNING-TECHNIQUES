const { spawn } = require("child_process");
const path = require("path");

const runXrayPrediction = (imagePath) => {
  return new Promise((resolve, reject) => {
    const pythonPath = process.env.PYTHON_PATH;

    if (!pythonPath) {
      return reject(
        new Error("PYTHON_PATH is not configured in .env")
      );
    }

    // Resolve from the backend folder
    const backendRoot = path.resolve(__dirname, "..");

    const scriptPath = path.resolve(
      backendRoot,
      process.env.XRAY_PREDICT_SCRIPT
    );

    const absoluteImagePath = path.resolve(
      backendRoot,
      imagePath
    );

    console.log("==========================================");
    console.log("Starting X-Ray ML Prediction");
    console.log("==========================================");
    console.log("Python:", pythonPath);
    console.log("Script:", scriptPath);
    console.log("Image:", absoluteImagePath);
    console.log("==========================================");

    const pythonProcess = spawn(
      pythonPath,
      [
        scriptPath,
        absoluteImagePath,
      ],
      {
        cwd: path.dirname(scriptPath),
        windowsHide: true,
      }
    );

    let output = "";
    let errorOutput = "";

    pythonProcess.stdout.on("data", (data) => {
      output += data.toString();
    });

    pythonProcess.stderr.on("data", (data) => {
      errorOutput += data.toString();
    });

    pythonProcess.on("error", (error) => {
      reject(
        new Error(
          `Failed to start Python: ${error.message}`
        )
      );
    });

    pythonProcess.on("close", (code) => {
      console.log(
        "Python process exited with code:",
        code
      );

      if (code !== 0) {
        console.error(
          "Python Error:",
          errorOutput
        );

        return reject(
          new Error(
            errorOutput ||
              `Python process exited with code ${code}`
          )
        );
      }

      try {
        const cleanOutput = output.trim();
        const firstBrace = cleanOutput.indexOf("{");
        const lastBrace = cleanOutput.lastIndexOf("}");

        if (firstBrace === -1 || lastBrace === -1) {
          throw new Error("No JSON object found in Python output");
        }

        const jsonStr = cleanOutput.substring(firstBrace, lastBrace + 1);
        const result = JSON.parse(jsonStr);

        resolve(result);
      } catch (error) {
        console.error(
          "Python returned:",
          output
        );

        reject(
          new Error(
            "Python model returned invalid JSON"
          )
        );
      }
    });
  });
};

module.exports = {
  runXrayPrediction,
};