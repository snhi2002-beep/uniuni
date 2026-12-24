
import { Router, type Response} from "express";
import {
  handleSignIn,
  handleSignOut,
  protect
} from "@thunderid/express";
import { getSession } from "../../util/sessionHandler.js";

const router: Router = Router();

router.get("/login", handleSignIn());

router.get("/logout", handleSignOut());


router.get('/config', protect((res: Response) => res.status(401).send()), async (req, res) => {
  const { accessToken, user } = await getSession(req);
  res.status(200).json({
    success: true,
    message: "Authenticated successfully",
    data: user,
    auth:{
        accessToken
    }
  });
})

export default router;
