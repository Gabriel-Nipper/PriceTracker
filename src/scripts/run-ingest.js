import { runIngestion } from "../services/runIngestion.js";

runIngestion()
  .then(() => console.log("Ingestion complete."))
  .catch((error) => {
    console.error("Ingestion failed.", error);
    process.exit(1);
  });
