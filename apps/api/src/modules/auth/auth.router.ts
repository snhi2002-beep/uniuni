import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { getUserById, signOut } from "./auth.controller";

const router: Router = Router();

router.get("/config", requireAuth, getUserById);
router.post("/logout", signOut);

export default router;
