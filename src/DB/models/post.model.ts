import mongoose, { Types } from "mongoose";
import { allowEnum, availabilityEnum } from "../../common/Enum/post.enum";

export interface IPost {
  content: string;
  attachments: string[];
  createdBy: Types.ObjectId;
  folderId: string;
  tags: Types.ObjectId[];
  likes: Types.ObjectId[];
  allowComments: allowEnum;
  avilability: availabilityEnum;
}
const postSchema = new mongoose.Schema<IPost>(
  {
    content: {
      type: String,
      trim: true,
      required: function (this: IPost) {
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

    allowComments: {
      type: String,
      enum: allowEnum,
      default: allowEnum.allow,
    },
    avilability: {
      type: String,
      enum: availabilityEnum,
      default: availabilityEnum.puplic,
      required: true,
    },
    folderId: {
      type: String,

    },
  },
  {
    timestamps: true,
    strictQuery: true,
    toJSON:{virtuals:true},
    toObject:{virtuals:true}
  },
);
postSchema.virtual("comments",{
  ref:"Comment",
  localField:"_id",
  foreignField:"postId"
})
const postModel =
  mongoose.models.Post || mongoose.model<IPost>("Post", postSchema);
export default postModel;
