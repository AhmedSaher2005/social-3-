import { PORT } from "./config/config.service";
import express, { Errback, NextFunction, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import cors from "cors";
import {
  AppError,
  GlobalErrorHandling,
} from "./common/utils/globalErrorHandling";
import authRouter from "./modules/auth/auth.controller";
import ConnectionDB from "./DB/connectionDB";
import RedisService from "./DB/connectionRedis";
import S3Service from "./common/service/s3.service";
import { pipeline } from "stream/promises";
import { SuccessResponse } from "./common/utils/success.response";
import notificationServisce from "./common/service/notification.servisce";
import postRouter from "./modules/post/post.controller";
import commentRouter from "./modules/comments/comment.controller";
import {
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLSchema,
  GraphQLString,
} from "graphql";
import { createHandler } from "graphql-http/lib/use/http";

const app = express();
const port = PORT;
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 35,
  message: {
    sucssess: false,
    message: "Too Many Requests",
  },
});
const bootstrap = async () => {
  app.use(cors({}));
  app.use(limiter);
  app.use(helmet());
  app.use(express.json());
  await ConnectionDB();
  await RedisService.Connect();

  app.get("/", (req: Request, res: Response, next: NextFunction) => {
    res.status(200).json({ message: "welcome on my app...😘" });
  });
  app.post(
    "/send-notification",
    async (req: Request, res: Response, next: NextFunction) => {
      await notificationServisce.sendNotification({
        token: req.body.token,
        data: { title: "Hello", body: "Hiiii" },
      });
    },
  );

  // const schema = new GraphQLSchema({
  //   query: new GraphQLObjectType({
  //     name: "Query",
  //     fields: {
  //       Hello: {
  //         type: GraphQLString,
  //         resolve: () => {
  //           return "Hello....";
  //         }
  //       }
  //     }
  //   })
  // });
  // const users = [
  //   { id: 1, name: "ahmed", age: 20, gender: "male" },
  //   { id: 2, name: "mohamed", age: 30, gender: "male" },
  //   { id: 3, name: "salma", age: 28, gender: "female" },
  // ];

  // const schema = new GraphQLSchema({
  //   query: new GraphQLObjectType({
  //     name: "query",
  //     fields: {
  //       getUser: {
  //         type: new GraphQLObjectType({
  //           name: "getUser",
  //           fields: {
  //             id: { type: GraphQLInt },
  //             name: { type: GraphQLString },
  //             age: { type: GraphQLInt },
  //             gender: { type: GraphQLString },
  //           },
  //         }),
  //         resolve: () => {
  //           return users[2];
  //         },
  //       },
  //     },
  //   }),
  // });

  // app.use("/graphql", createHandler({ schema }));

  const users = [
    { id: 1, name: "ahmed", age: 20, gender: "male" },
    { id: 2, name: "mohamed", age: 30, gender: "male" },
    { id: 3, name: "salma", age: 28, gender: "female" },
  ];

  const UserType = new GraphQLObjectType({
    name: "getUsers",
    fields: {
      id: { type: GraphQLInt },
      name: { type: GraphQLString },
      age: { type: GraphQLInt },
      gender: { type: GraphQLString },
    },
  });
  const schema = new GraphQLSchema({
    query: new GraphQLObjectType({
      name: "query",
      fields: {
        getUser: {
          type: UserType,
          description: "this is api to get one user",
          args: {
            id: { type: new GraphQLNonNull(GraphQLInt) },
          },
          resolve: (parent, args) => {
            const { id } = args;
            return users.find((user) => user.id == id);
          },
        },

        getUsers: {
          type: new GraphQLList(UserType),
          description: "this is api to get all users",

          resolve: (parent, args) => {
            return users;
          },
        },
      },
    }),
  });
  app.use("/graphql", createHandler({ schema }));

  app.use("/auth", authRouter);
  app.use("/posts", postRouter);
  app.use("/comments", commentRouter);

  app.get(
    "/upload/pre-signed/*path",
    SuccessResponse(async (req: Request, res: Response, next: NextFunction) => {
      const { path } = req.params as { path: string[] };
      const Key = path.join("/");
      const { download } = req.query as { download: string };
      const url = await S3Service.getpresignedUrl({
        Key,
        download: download ?? undefined,
      });
      return { data: url };
    }),
  );
  app.get(
    "/upload",
    SuccessResponse(async (req: Request, res: Response, next: NextFunction) => {
      const { folderName } = req.query as { folderName: string };
      const { Contents } = await S3Service.getFiles(folderName);
      const data = Contents?.map((file) => {
        return { key: file.Key };
      });
      return { data: data };
    }),
  );

  app.get(
    "/upload/*path",
    async (req: Request, res: Response, next: NextFunction) => {
      const { path } = req.params as { path: string[] };
      const Key = path.join("/");
      const { download } = req.query;
      const result = await S3Service.getFile(Key);
      const stream = result.Body as NodeJS.ReadableStream;
      res.setHeader("Content-Type", result.ContentType!);
      res.setHeader("cross-origin-resource-policy", "cross-origin");
      if (download && download === "true") {
        res.setHeader(
          "Content-disposition",
          `attachment; filename="${path.pop()}"`,
        );
      }

      pipeline(stream, res);
    },
  );

  app.use("{/*demo}", (req, res, next) => {
    throw new AppError(
      `url:${req.originalUrl} with method:${req.method} not found`,
      404,
    );
  });
  app.use(GlobalErrorHandling);
  app.listen(port, () => console.log(`Example app listening on port ${port}!`));
};

export default bootstrap;
