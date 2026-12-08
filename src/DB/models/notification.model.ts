import mongoose, { Types } from "mongoose";
import { notificationEnum } from "../../common/Enum/notificationEnum.js";

export interface INotification {
  recipient_id: Types.ObjectId;
  sender_id: Types.ObjectId;
  type: notificationEnum;
  target_id: Types.ObjectId;
  is_read: boolean;
}

const notificationSchema = new mongoose.Schema<INotification>(
  {
    recipient_id: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
    },
    sender_id: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: notificationEnum,
      required: true,
    },
    target_id: {
      type: Types.ObjectId,
      refPath: "onModel",
      
      required: true,
    },
    is_read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: false,
    },
    strictQuery: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

const notificationModel =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", notificationSchema);

export default notificationModel;
