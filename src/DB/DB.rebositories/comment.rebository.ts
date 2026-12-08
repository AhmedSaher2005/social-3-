import { Model } from "mongoose";
import { DBRebository } from "./db.rebository";
import CommentModel, { IComment } from "../models/comment.model.js";

 class commentRebository extends DBRebository<IComment> {
  constructor(public readonly model: Model<IComment> = CommentModel) {
    super(model);
  }
  
}
export default new commentRebository();