import dotenv from "dotenv";
dotenv.config();

export const configs = {
    app_port : process.env.APP_PORT || 3000,
    base_url: process.env.THUNDERID_BASE_URL || "https://localhost:8090",
    client_id: process.env.THUNDERID_CLIENT_ID,
    client_secret: process.env.THUNDERID_CLIENT_SECRET
}