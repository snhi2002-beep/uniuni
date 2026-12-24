import type { RequestHandler } from "express";
import { configs } from "../../configs/dotenv.config.js";

export const requireAuth: RequestHandler = async (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  res.vary("Authorization");

  const authorization = req.headers.authorization ?? "";
  const match = authorization.match(/^Bearer\s+(\S+)$/i);
  const token = match?.[1];

  if (!token) {
    res.set("WWW-Authenticate", 'Bearer realm="uniuni-api"');
    res.status(401).json({
      success: false,
      error: "unauthorized",
      message: "A valid Authorization: Bearer <access_token> header is required.",
    });
    return;
  }

  let response: Response;

  try {
    response = await fetch(`${configs.base_url}/oauth2/userinfo`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    res.status(502).json({
      success: false,
      error: "identity_provider_unavailable",
      message: "Could not reach ThunderID to validate the access token.",
    });
    return;
  }

  if (response.status === 401 || response.status === 403) {
    res.set("WWW-Authenticate", 'Bearer error="invalid_token"');
    res.status(401).json({
      success: false,
      error: "invalid_token",
      message: "The access token is invalid or expired. Please sign in again.",
    });
    return;
  }

  if (!response.ok) {
    res.status(502).json({
      success: false,
      error: "identity_provider_error",
      message: "ThunderID could not validate the access token right now.",
    });
    return;
  }

  let userInfo: unknown;

  try {
    userInfo = await response.json();
  } catch {
    res.status(502).json({
      success: false,
      error: "invalid_identity_response",
      message: "ThunderID returned an unreadable user identity.",
    });
    return;
  }

  if (
    typeof userInfo !== "object" ||
    userInfo === null ||
    !("sub" in userInfo) ||
    typeof userInfo.sub !== "string" ||
    !userInfo.sub.trim()
  ) {
    res.status(502).json({
      success: false,
      error: "invalid_identity_response",
      message: "ThunderID returned an invalid user identity.",
    });
    return;
  }

  req.thunderIDUserInfo = userInfo as Express.Request["thunderIDUserInfo"];
  next();
};
