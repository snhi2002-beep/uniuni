import dotenv from "dotenv";

dotenv.config();

const rawPort = process.env.APP_PORT ?? "3000";
const appPort = Number(rawPort);

if (!Number.isInteger(appPort) || appPort < 1 || appPort > 65535) {
  throw new Error("APP_PORT must be a valid TCP port between 1 and 65535.");
}

function parseHttpUrl(value: string, settingName: string): URL {
  let parsed: URL;

  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${settingName} must be a valid absolute HTTP or HTTPS URL.`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`${settingName} must use HTTP or HTTPS.`);
  }

  return parsed;
}

const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:5000";
const frontendOrigin = parseHttpUrl(frontendUrl, "FRONTEND_URL").origin;
const thunderIdBaseUrl = (
  process.env.THUNDERID_BASE_URL ?? "https://localhost:8090"
).replace(/\/$/, "");
parseHttpUrl(thunderIdBaseUrl, "THUNDERID_BASE_URL");

const corsOrigins = (process.env.CORS_ORIGINS ?? frontendOrigin)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)
  .map((origin) => parseHttpUrl(origin, "CORS_ORIGINS").origin);

export const configs = {
  app_port: appPort,
  base_url: thunderIdBaseUrl,
  frontend_url: frontendOrigin,
  cors_origins: Array.from(new Set(corsOrigins)),
  node_env: process.env.NODE_ENV ?? "development",
  client_id: process.env.THUNDERID_CLIENT_ID,
  client_secret: process.env.THUNDERID_CLIENT_SECRET,
};
