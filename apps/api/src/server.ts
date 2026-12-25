import app from "./app.js";
import { configs } from "./configs/dotenv.config.js";
import {
  closeDatabaseConnection,
  initializeUserStorage,
} from "./infrastructure/databaseConnection.js";

let server: ReturnType<typeof app.listen> | null = null;
let shuttingDown = false;

async function startServer(): Promise<void> {
  await initializeUserStorage();

  server = app.listen(configs.app_port, "0.0.0.0", () => {
    console.log(`UniUni API listening on port ${configs.app_port}`);
  });

  server.on("error", (error) => {
    console.error("API server failed to start:", error);
    process.exitCode = 1;
  });
}

void startServer().catch(async (error: unknown) => {
  console.error("API database initialization failed:", error);
  await closeDatabaseConnection().catch((closeError: unknown) => {
    console.error("Could not close the PostgreSQL pool:", closeError);
  });
  process.exitCode = 1;
});

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log(`${signal} received. Closing the API server...`);

  if (!server) {
    await closeDatabaseConnection();
    return;
  }

  server.close((error) => {
    if (error) {
      console.error("Error while closing the API server:", error);
      process.exitCode = 1;
    }

    void closeDatabaseConnection().catch((closeError: unknown) => {
      console.error("Error while closing the PostgreSQL pool:", closeError);
      process.exitCode = 1;
    });
  });

  setTimeout(() => {
    console.error("Forced shutdown after 10 seconds.");
    process.exit(1);
  }, 10_000).unref();
}

process.once("SIGTERM", () => void shutdown("SIGTERM"));
process.once("SIGINT", () => void shutdown("SIGINT"));
