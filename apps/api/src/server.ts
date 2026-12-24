import app from "./app.js";
import { configs } from "./configs/dotenv.config.js";

const server = app.listen(configs.app_port, "0.0.0.0", () => {
  console.log(`UniUni API listening on port ${configs.app_port}`);
});

server.on("error", (error) => {
  console.error("API server failed to start:", error);
  process.exitCode = 1;
});

let shuttingDown = false;

function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log(`${signal} received. Closing the API server...`);

  server.close((error) => {
    if (error) {
      console.error("Error while closing the API server:", error);
      process.exitCode = 1;
      return;
    }
    console.log("API server closed.");
  });

  setTimeout(() => {
    console.error("Forced shutdown after 10 seconds.");
    process.exit(1);
  }, 10_000).unref();
}

process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));
