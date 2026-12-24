import app from "./app.js";
import { configs } from "./configs/dotenv.config.js";


const PORT = configs.app_port;

const server = app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});


process.on("SIGTERM", () => {
  console.log("SIGTERM received. Closing server...");

  server.close(() => {
    console.log("Server closed.");
    process.exit(0);
  });
});
