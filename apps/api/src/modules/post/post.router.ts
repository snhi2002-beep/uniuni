import { Router } from "express";
import * as postController from "./post.controller.js";
import { requireAuth } from "../auth/auth.middleware.js";
import { syncAuthenticatedUser } from "../user/user.middleware.js";

const postRouter: Router = Router();

postRouter.get("/", postController.getAllPosts);

postRouter.post(
  "/",
  requireAuth,
  syncAuthenticatedUser,
  postController.createPost,
);

postRouter.get("/:id", postController.getPostById);

postRouter.delete(
  "/:id",
  requireAuth,
  syncAuthenticatedUser,
  postController.deletePost,
);

export default postRouter;
