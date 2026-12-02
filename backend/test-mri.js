require("dotenv").config();

const { runMRIPrediction } = require("./services/mriMLService");

const imagePath =
  "../MRI/archive (3)/Testing/glioma/Te-gl_1.jpg";

runMRIPrediction(imagePath)
  .then((result) => {
    console.log("\n========== MRI RESULT ==========");
    console.log(JSON.stringify(result, null, 2));
  })
  .catch((error) => {
    console.error("\n========== MRI ERROR ==========");
    console.error(error.message);
    process.exit(1);
  });