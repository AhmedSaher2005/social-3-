import { Router } from "express";
import PS from "./comment.service";
import { Validation } from "../../common/middleWare/validation";
import multerCloud from "../../common/middleWare/multer.cloud";
import { authentication } from "../../common/middleWare/authentication";
import * as CV from "./comment.validation";

const commentRouter = Router({mergeParams:true});
commentRouter.post(
  "/",
  authentication,
  multerCloud({}).array("attachment", 5),
  Validation(CV.createCommentSchema),
  PS.createComment,
);
commentRouter.post(
  "/:commentId/reply",
  authentication,
  multerCloud({}).array("attachment", 5),
  Validation(CV.createCommentSchema),
  PS.createComment,
);


export default commentRouter;
