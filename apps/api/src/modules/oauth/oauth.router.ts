import { Router } from "express";
import { googleLoginHandler, googleCallbackHandler } from "./oauth.controller";

const router: Router = Router();

router.get("/google", googleLoginHandler);
router.get("/google/callback", googleCallbackHandler);

export default router;
