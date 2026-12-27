import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { getUserById } from "./auth.controller";

const router: Router = Router();

router.get("/config", requireAuth, getUserById)

export default router;
