import { Model } from "mongoose";
import postModel, { IPost } from "../models/post.model";
import { DBRebository } from "./db.rebository";

 class postRebository extends DBRebository<IPost> {
  constructor(public readonly model: Model<IPost> = postModel) {
    super(model);
  }
  createUser = async (data: Partial<IPost>) => {
    return await this.model.create([data]);
  };
}
export default new postRebository();