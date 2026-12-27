import { randomBytes } from "crypto";
import { RequestHandler } from "express";
import { googleClient } from "../../configs/oauth.config";
import { regenerateSession, saveSession } from "../../util/sessionHandler";
import { configs } from "../../configs/dotenv.config";
import { CodeChallengeMethod } from "google-auth-library";
import { addUser, GoogleProfile } from "./oauth.repository";

export const googleLoginHandler: RequestHandler = async (req, res) => {
  try {
    const state = randomBytes(32).toString("hex");
    const { codeVerifier, codeChallenge } = await googleClient.generateCodeVerifierAsync();
    req.session.oauthState = state;
    req.session.codeVerifier = codeVerifier;
    await saveSession(req);

    const authorizationUrl = googleClient.generateAuthUrl({
      access_type: "online",
      scope: ["openid", "email", "profile"],
      state,
      code_challenge: codeChallenge,
      code_challenge_method: CodeChallengeMethod.S256,
      include_granted_scopes: true,
    });

    res.redirect(authorizationUrl);

  } catch (error) {
    console.error("Google login error:", error);
    res.status(500).json({
      message: "Unable to start Google authentication",
    });
  }
};


export const googleCallbackHandler: RequestHandler = async (req, res) => {
  try {
    const { code, state, error } = req.query;
    if (error) {
      return res.status(400).json({
        message: "Google authentication was cancelled or denied",
      });
    }
    if (
      typeof code !== "string" ||
      typeof state !== "string" ||
      !req.session.oauthState ||
      state !== req.session.oauthState ||
      !req.session.codeVerifier
    ) {
      return res.status(400).json({
        message: "Invalid OAuth state or authorization code",
      });
    }
    const codeVerifier = req.session.codeVerifier;
    const { tokens } = await googleClient.getToken({
      code,
      codeVerifier,
    });

    if (!tokens.id_token) {
      return res.status(401).json({
        message: "Google did not provide an ID token",
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: configs.client_id, 
    });

    const payload = ticket.getPayload();

    if (!payload?.sub || !payload.email || !payload.email_verified) {
      return res.status(401).json({
        message: "Google account identity could not be verified",
      });
    }

   
    const user = await addUser(payload as GoogleProfile);
    await regenerateSession(req);
    req.session.user = user
    await saveSession(req);
    res.redirect("/");
    
  } catch (error) {
    console.error("Google callback error:", error);
    res.status(500).json({
      message: "Google authentication failed",
    });
  }
};
