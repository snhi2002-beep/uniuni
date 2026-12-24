
import { Router } from "express";
import * as postController from "./post.controller";
import { requireAuth } from "../auth/auth.middleware";

const postRouter: Router = Router();


postRouter.get("/", postController.getAllPosts);


postRouter.post("/", requireAuth, postController.createPost);


postRouter.get("/:id", postController.getPostById);


postRouter.delete("/:id", requireAuth, postController.deletePost);


export default postRouter;
