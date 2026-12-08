import { NextFunction, Request, Response } from "express";
import { AppError } from "../../common/utils/globalErrorHandling";
import { SuccessResponse } from "../../common/utils/success.response.js";
import S3Service from "../../common/service/s3.service";
import userRebository from "../../DB/DB.rebositories/user.rebository.js";
import RedisService from "../../DB/connectionRedis";
import { Types } from "mongoose";
import { randomUUID } from "node:crypto";
import postRebository from "../../DB/DB.rebositories/post.rebository";
import notificationServisce from "../../common/service/notification.servisce";
import { postAvailability } from "../../common/utils/post.availability.js";
import commentRebository from "../../DB/DB.rebositories/comment.rebository.js";

class postService {
  private readonly _userRebo = userRebository;
  private readonly _postRebo = postRebository;
  private readonly _commentRebo = commentRebository;

  constructor() {}
  ////////////////////////////createPost/////////////////////////////////////
  createPost = SuccessResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { content, allowComments, avilability, tags } = req.body;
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
          path: `Users/${req.user._id}/posts/${folderId}`,
        })) as any;
      }
      const post = await this._postRebo.create({
        content,
        allowComments,
        avilability,
        tags: mentions,
        createdBy: req.user._id,
        folderId,
        attachments: keys,
      });
      if (!post) {
        await S3Service.deleteFiles(keys);
        throw new AppError("fail to create post");
      }
      if (fcmTokens?.length) {
        await notificationServisce.sendNotifications({
          tokens: fcmTokens,
          data: {
            title: `${req.user.fName}tag you in post`,
            body: "you have new tag on post",
          },
        });
      }
      return { status: 201, data: post };
    },
  );
  UpdatePost = SuccessResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const {
        content,
        allowComments,
        avilability,
        tags,
        removeTags,
        removeFiles,
      } = req.body;
      const { postId } = req.params;
      const post = await this._postRebo.findOne({
        filter: {
          _id: postId,
          createdBy: req.user._id,
        },
      });
      if (!post) {
        throw new AppError(
          "post not found or you are not authorized to update it",
          400,
        );
      }
      if (removeFiles?.length) {
        const validFiles = removeFiles.filter((files: string) => {
          return !post.attachments.includes(files);
        });
        if (validFiles?.length)
          throw new AppError("these files not found in post ,400");
        await S3Service.deleteFiles(removeFiles);
        post.attachments = post.attachments.filter((file: string) => {
          return !removeFiles.includes(file);
        });
      }
      const updatedTags = new Set<string>(post.tags.map((id: Types.ObjectId) => id.toString()));
      removeTags?.forEach((element: string) => {
        updatedTags.delete(element);
      });

      let fcmTokens = [] as string[];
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
          updatedTags.add(user._id.toString());
        }
      }

      post.tags = [...updatedTags].map((id: string) => new Types.ObjectId(id));

      if (req.files?.length) {
        let urls = (await S3Service.uploadfiles({
          files: req.files as Express.Multer.File[],
          path: `Users/${req.user._id}/posts/${post.folderId}`,
        })) as any;
        post.attachments.push(...urls);
      }
      if (avilability !== undefined) post.avilability = avilability;
      if (allowComments !== undefined) post.allowComments = allowComments;
      if (content !== undefined) post.content = content;
      if (fcmTokens?.length) {
        await notificationServisce.sendNotifications({
          tokens: fcmTokens,
          data: {
            title: `${req.user.fName}tag you in post`,
            body: "you have new tag on post",
          },
        });
      }
      await post.save();
      return { status: 200, data: post };
    },
  );
  getPosts = SuccessResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      let { page = 1, limit = 2 } = req.query as {
        page: string;
        limit: string;
      };
      const { meta, data } = await this._postRebo.paginate({
        page,
        limit,
        search: { $or: [...postAvailability(req)] },
      });

      return {
        meta,
        data,
        status: 200,
      };
    },
  );



  // likePost = SuccessResponse(
  //   async (req: Request, res: Response, next: NextFunction) => {
  //     const { postId } = req.params;
  //     const updateQuery: any = { $addToSet: { likes: req.user._id } };
  //     const post = await this._postRebo.findOneAndUpdate({
  //       filter: {
  //         _id: postId,
  //         $or: [...postAvailability(req)],
  //       },
  //       update: updateQuery,
  //     });
  //     return {
  //       data: post,
  //       status: 200,
  //     };
  //   },
  // );
  disLikePost = SuccessResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { postId } = req.params;
      const checkLikes = await this._postRebo.findById({ id: postId });
      if (!checkLikes?.likes?.includes(req.user._id)) {
        throw new AppError("you do not liked this post", 400);
      }
      const updateQuery: any = { $pull: { likes: req.user._id } };
      const post = await this._postRebo.findOneAndUpdate({
        filter: {
          _id: postId,
        },
        update: updateQuery,
      });
      return {
        data: post,
        status: 200,
      };
    },
  );

likePost = SuccessResponse(
  async (req: Request, res: Response, next: NextFunction) => {
    const { postId } = req.params

    const post = await this._postRebo.findOne({
      filter: {
        _id: postId,
      }
    })

    if (!post) throw new AppError("post not found", 404)

    const isLike = post.likes.some(
      (id: Types.ObjectId) => id.toString() == req.user._id.toString()
    )

    const updateQuery = isLike
      ? { $pull: { likes: req.user._id } }
      : { $addToSet: { likes: req.user._id } }

    const data = await this._postRebo.findOneAndUpdate({
      filter: { _id: postId },
      update: updateQuery
    })

    return {
      message: isLike ? "unlike" : "like",
      data,
      statusCode: 200
    }
  }
)



}

export default new postService();
