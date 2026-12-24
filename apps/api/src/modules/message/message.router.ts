import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware.js";
import {
  sendMessage,
  getMyMessages,
} from "./message.controller.js";

const messageRouter: Router = Router();

messageRouter.use(requireAuth);

messageRouter.post("/send", sendMessage);
messageRouter.get("/", getMyMessages);

export default messageRouter;
