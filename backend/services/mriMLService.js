const { spawn } = require("child_process");
const path = require("path");

const runMRIPrediction = (imagePath) => {
  return new Promise((resolve, reject) => {
    try {
      const backendRoot = path.resolve(__dirname, "..");

      const pythonPath = process.env.MRI_PYTHON_PATH;

      const scriptPath = path.resolve(
        backendRoot,
        process.env.MRI_PREDICT_SCRIPT
      );

      const absoluteImagePath = path.isAbsolute(imagePath)
        ? imagePath
        : path.resolve(backendRoot, imagePath);

      if (!pythonPath) {
        return reject(
          new Error("MRI_PYTHON_PATH is not configured in .env")
        );
      }

      if (!process.env.MRI_PREDICT_SCRIPT) {
        return reject(
          new Error("MRI_PREDICT_SCRIPT is not configured in .env")
        );
      }

      console.log("\n========== MRI ML PREDICTION ==========");
      console.log("Python:", pythonPath);
      console.log("Script:", scriptPath);
      console.log("Image:", absoluteImagePath);

      const pythonProcess = spawn(
        pythonPath,
        [scriptPath, absoluteImagePath],
        {
          cwd: path.dirname(scriptPath),
          windowsHide: true,
        }
      );

      let stdout = "";
      let stderr = "";

      pythonProcess.stdout.on("data", (data) => {
        stdout += data.toString();
      });

      pythonProcess.stderr.on("data", (data) => {
        stderr += data.toString();
      });

      pythonProcess.on("error", (error) => {
        reject(
          new Error(
            `Failed to start MRI Python process: ${error.message}`
          )
        );
      });

      pythonProcess.on("close", (code) => {
        console.log("MRI Python exit code:", code);

        if (stderr.trim()) {
          console.log("MRI Python logs:", stderr.trim());
        }

        if (code !== 0) {
          return reject(
            new Error(
              `MRI prediction failed with exit code ${code}. ${stderr}`
            )
          );
        }

        if (!stdout.trim()) {
          return reject(
            new Error("MRI Python returned empty output.")
          );
        }

        try {
          const result = JSON.parse(stdout.trim());

          if (!result.success) {
            return reject(
              new Error(result.error || "MRI prediction failed.")
            );
          }

          console.log(
            "MRI prediction:",
            result.prediction
          );

          resolve(result);
        } catch (error) {
          console.error(
            "Invalid MRI JSON output:",
            stdout
          );

          reject(
            new Error(
              `Could not parse MRI prediction JSON: ${error.message}`
            )
          );
        }
      });
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = {
  runMRIPrediction,
};