import { Router } from "express";
import PS from "./post.service.js";
import { Validation } from "../../common/middleWare/validation.js";
import multerCloud from "../../common/middleWare/multer.cloud.js";
import { authentication } from "../../common/middleWare/authentication.js";
import * as PV from "./post.validation.js";
import commentRouter from "../comments/comment.controller.js";

const postRouter = Router();

postRouter.use("/:postId/comment",commentRouter)
postRouter.post(
  "/",
  authentication,
  multerCloud({}).array("attachment", 5),
  Validation(PV.createPostSchema),
  PS.createPost,
);
postRouter.patch(
  "/update/:postId",
  authentication,
  multerCloud({}).array("attachment", 5),
  Validation(PV.updatePostSchema),
  PS.UpdatePost,
);
postRouter.patch("/like/:postId", authentication, PS.likePost);
postRouter.patch("/disLike/:postId", authentication, PS.disLikePost);

postRouter.get("/getPosts", authentication, PS.getPosts);

export default postRouter;
