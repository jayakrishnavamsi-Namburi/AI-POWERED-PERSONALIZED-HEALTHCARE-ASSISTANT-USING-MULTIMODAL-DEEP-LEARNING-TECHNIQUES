require("dotenv").config();

const {
  runXrayPrediction,
} = require("./services/mlService");

const imagePath =
  "../medicalModel/xray_all_model/test_images/hand.jpg";

runXrayPrediction(imagePath)
  .then((result) => {
    console.log("\n==========================================");
    console.log("X-RAY PREDICTION RESULT");
    console.log("==========================================");

    console.log(
      JSON.stringify(result, null, 2)
    );
  })
  .catch((error) => {
    console.error("\n==========================================");
    console.error("X-RAY ML ERROR");
    console.error("==========================================");

    console.error(error.message);
  });