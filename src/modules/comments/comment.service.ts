import { NextFunction, Request, Response } from "express";
import { AppError } from "../../common/utils/globalErrorHandling";
import { SuccessResponse } from "../../common/utils/success.response.js";
import S3Service from "../../common/service/s3.service";
import userRebository from "../../DB/DB.rebositories/user.rebository.js";
import RedisService from "../../DB/connectionRedis";
import { HydratedDocument, Types } from "mongoose";
import { randomUUID } from "node:crypto";
import notificationServisce from "../../common/service/notification.servisce";
import commentRebository from "../../DB/DB.rebositories/comment.rebository";
import postRebository from "../../DB/DB.rebositories/post.rebository";
import { postAvailability } from "../../common/utils/post.availability";
import { allowEnum } from "../../common/Enum/post.enum";
import { onModelEnum } from "../../common/Enum/onMedelEnum.js";
import { IComment } from "../../DB/models/comment.model.js";
import { IPost } from "../../DB/models/post.model.js";

class commentService {
  private readonly _userRebo = userRebository;
  private readonly _commentRebo = commentRebository;
  private readonly _postRebo = postRebository;

  constructor() {}
  ////////////////////////////createComment/////////////////////////////////////
  createComment = SuccessResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { content, tags, onModel } = req.body;
      const { postId, commentId } = req.params as {
        postId: string;
        commentId?: string;
      };
      let doc:HydratedDocument<IComment|IPost>|null=null
      if (onModel === onModelEnum.Comment && commentId) {
        const Comment = await this._commentRebo.findOne({
          filter: {
            _id: new Types.ObjectId(commentId),
            refId:new Types.ObjectId(postId)
          },
          options: {
            populate: [
              {
                path: "refId",
                match: {
                  _id: new Types.ObjectId(postId),
                  $or: [...postAvailability(req)],
                  allowComments: allowEnum.allow,
                },
              },
            ],
          },
        });
        if (!Comment?.refId)
          throw new AppError("comment not found or invalid post", 404);
        doc= Comment
      } else if (onModel === onModelEnum.Post && !commentId) {
        const post = await this._postRebo.findOne({
          filter: {
            _id: new Types.ObjectId(postId),
            $or: [...postAvailability(req)],
            allowComments: allowEnum.allow,
          },
        });
        if (!post) throw new AppError("post not found", 404);
        doc=post
      }

      const post = await this._postRebo.findOne({
        filter: {
          _id: new Types.ObjectId(postId),
          $or: [...postAvailability(req)],
          allowComments: allowEnum.allow,
        },
      });
      if (!post) throw new AppError("post not found", 404);

          let fcmTokens: string[] = [];
          let mentions: Types.ObjectId[] = [];
          if (tags?.length) {
            const users = await this._userRebo.find({
              filter: {
                _id: { $in: tags },
              },
            });
            if (users.length != tags.length)
              throw new AppError("user of ID tags not exists");
            for (const user of users) {
              if (user._id.toString() === req.user._id.toString()) {
                throw new AppError("you can not tag your self");
              }
              const tokens = await RedisService.getFCMs(user._id);
              fcmTokens.push(...tokens);
              mentions.push(user._id);
            }
          }
          const folderId = randomUUID();
          let keys: string[] = [];
          if (req.files?.length) {
            keys = (await S3Service.uploadfiles({
              files: req.files as Express.Multer.File[],
              path: `Users/${req.user._id}/posts/${doc?.folderId}/comments/${folderId}`,
            })) as any;
          }
          const comment = await this._commentRebo.create({
            content,
            tags: mentions,
            createdBy: req.user._id,
            folderId,
            attachments: keys,
            refId:doc?._id!,
            onModel
          });
          if (!comment) {
            await S3Service.deleteFiles(keys);
            throw new AppError("fail to create comment");
          }
          if (fcmTokens?.length) {
            await notificationServisce.sendNotifications({
              tokens: fcmTokens,
              data: {
                title: `${req.user.fName}tag you in comment`,
                body: "you have new tag on comment",
              },
            });
          }
          return { status: 201, data: comment };
    },
  );

}

export default new commentService();
