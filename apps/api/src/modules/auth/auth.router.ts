import {
  Router,
  type RequestHandler,
  type Response as ExpressResponse,
} from "express";
import {
  handleSignIn,
  handleSignOut,
  protect,
} from "@thunderid/express";
import { getSession } from "../../util/sessionHandler.js";
import { HttpError } from "../../errors/http-error.js";
import {
  type ThunderIdProfile,
  upsertUser,
} from "../user/user.repository.js";
import { configs } from "../../configs/dotenv.config.js";

const router: Router = Router();

const preventSessionCaching: RequestHandler = (_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  res.set("Pragma", "no-cache");
  next();
};

router.get("/login", handleSignIn());
router.get("/logout", handleSignOut());

router.get(
  "/config",
  preventSessionCaching,
  protect((res: ExpressResponse) =>
    res.status(401).json({
      success: false,
      message: "You are not signed in.",
    }),
  ),
  async (req, res, next) => {
    try {
      const { accessToken, user } = await getSession(req);

      if (!accessToken || !user) {
        res.status(401).json({
          success: false,
          message: "Your session has expired. Please sign in again.",
        });
        return;
      }

      // Resolve the verified subject and profile from ThunderID rather than
      // trusting client-supplied identity details.
      let identityResponse: Response;
      try {
        identityResponse = await fetch(
          `${configs.base_url}/oauth2/userinfo`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            signal: AbortSignal.timeout(8000),
          },
        );
      } catch {
        throw new HttpError(
          502,
          "ThunderID could not retrieve your profile. Please try again.",
        );
      }

      if (!identityResponse.ok) {
        throw new HttpError(
          502,
          "ThunderID could not retrieve your profile. Please try again.",
        );
      }

      let identity: ThunderIdProfile;
      try {
        identity = (await identityResponse.json()) as ThunderIdProfile;
      } catch {
        throw new HttpError(
          502,
          "ThunderID returned an unreadable user identity.",
        );
      }

      if (typeof identity.sub !== "string" || !identity.sub.trim()) {
        throw new HttpError(
          502,
          "ThunderID returned an invalid user identity.",
        );
      }

      await upsertUser(identity);

      res.status(200).json({
        success: true,
        message: "Authenticated successfully",
        data: user,
        auth: { accessToken },
      });
    } catch (error) {
      console.error("ThunderID session lookup or user sync failed:", error);
      next(error);
    }
  },
);

export default router;
