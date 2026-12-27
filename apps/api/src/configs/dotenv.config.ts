import { randomBytes } from "crypto";
import dotenv from "dotenv";
dotenv.config();

export const configs = {
    app_port: process.env.APP_PORT || 3000,
    client_id: process.env.CLIENT_ID,
    client_secret: process.env.CLIENT_SECRET,
    redirect_url: process.env.REDIRECT_URL,
    app_env: process.env.APP_ENV || "prod",
    cookie_name: process.env.COOKIE_NAME || "express.sid",
    session_secret: process.env.SESSION_SECRET || randomBytes(32).toString("hex"),
    azure_conn_str: process.env.AZURE_CONNECTION_STRING,
    azure_cont_name: process.env.AZURE_CONTAINER_NAME
}