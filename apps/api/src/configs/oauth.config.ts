import { OAuth2Client } from "google-auth-library";
import { configs } from "./dotenv.config";

export const googleClient = new OAuth2Client({
  clientId: configs.client_id,
  clientSecret: configs.client_secret,
  redirectUri: configs.redirect_url,
});