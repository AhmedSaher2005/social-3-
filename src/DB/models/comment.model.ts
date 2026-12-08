import mongoose, { HydratedDocument, Types } from "mongoose";
import { allowEnum, availabilityEnum } from "../../common/Enum/post.enum";
import { onModelEnum } from "../../common/Enum/onMedelEnum.js";

export interface IComment {
  content: string;
  attachments: string[];
  createdBy: Types.ObjectId;
  refId: Types.ObjectId;
  onModel: onModelEnum;
  folderId: string;
  tags: Types.ObjectId[];
  likes: Types.ObjectId[];
}
const CommentSchema = new mongoose.Schema<IComment>(
  {
    content: {
      type: String,
      trim: true,
      required: function (this: IComment) {
        return !this?.attachments?.length;
      },
    },
    attachments: {
      type: [String],
    },
    createdBy: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
    },
    tags: {
      type: [Types.ObjectId],
      ref: "User",
    },
    likes: {
      type: [Types.ObjectId],
      ref: "User",
    },
    refId: {
      type: Types.ObjectId,
      refPath: "onModel",
      required: true,
    },
    onModel: {
      type:String,
      enum:Object.values(onModelEnum),
      required:true
    },
    folderId: {
      type: String,
    },
  },
  {
    timestamps: true,
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);
// CommentSchema.virtual("reply", {
//   ref: "Comment",
//   localField: "_id",
//   foreignField: "commentId",
// });
const CommentModel =
  mongoose.models.Comment || mongoose.model<IComment>("Comment", CommentSchema);
export default CommentModel;
