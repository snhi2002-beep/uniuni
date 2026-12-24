import dotenv from "dotenv";

dotenv.config();

const rawPort = process.env.APP_PORT ?? "3000";
const appPort = Number(rawPort);

if (!Number.isInteger(appPort) || appPort < 1 || appPort > 65535) {
  throw new Error("APP_PORT must be a valid TCP port between 1 and 65535.");
}

const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:5000";
let frontendOrigin: string;

try {
  frontendOrigin = new URL(frontendUrl).origin;
} catch {
  throw new Error("FRONTEND_URL must be a valid absolute URL.");
}

export const configs = {
  app_port: appPort,
  base_url: (process.env.THUNDERID_BASE_URL ?? "https://localhost:8090").replace(/\\/$/, ""),
  frontend_url: frontendOrigin,
  cors_origins: (process.env.CORS_ORIGINS ?? frontendOrigin)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  node_env: process.env.NODE_ENV ?? "development",
  client_id: process.env.THUNDERID_CLIENT_ID,
  client_secret: process.env.THUNDERID_CLIENT_SECRET,
};
