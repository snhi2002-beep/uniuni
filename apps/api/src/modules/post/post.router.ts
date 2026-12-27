
import { Router } from "express";
import * as postController from "./post.controller";
import { requireAuth } from "../../middlewares/auth.middleware";
import { upload } from "../../middlewares/upload.middleware";


const router: Router = Router();


router.get("/", postController.getAllPosts);
router.get("/:id", postController.getPostById);

router.use(requireAuth);

router.post("/", upload.single("image"), postController.createPost);
router.delete("/:id", postController.deletePost);


export default router;
