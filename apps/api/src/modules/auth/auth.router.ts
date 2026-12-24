import {
  Router,
  type RequestHandler,
  type Response,
} from "express";
import {
  handleSignIn,
  handleSignOut,
  protect,
} from "@thunderid/express";
import { getSession } from "../../util/sessionHandler.js";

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
  protect((res: Response) =>
    res.status(401).json({
      success: false,
      message: "You are not signed in.",
    }),
  ),
  async (req, res) => {
    const { accessToken, user } = await getSession(req);

    if (!accessToken || !user) {
      res.status(401).json({
        success: false,
        message: "Your session has expired. Please sign in again.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Authenticated successfully",
      data: user,
      auth: { accessToken },
    });
  },
);

export default router;
