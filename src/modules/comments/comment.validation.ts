import * as z from "zod";
import { generalRoles } from "../../common/utils/genaralRules.js";
import { allowEnum, availabilityEnum } from "../../common/Enum/post.enum.js";
import { onModelEnum } from "../../common/Enum/onMedelEnum.js";

export const createCommentSchema = {
  body: z.strictObject({
      content: z.string().trim().optional(),
      attachments: z.array(generalRoles.file).optional(),
      refId: generalRoles.id,
      onModel:z.enum(Object.values(onModelEnum)),
      tags: z.array(generalRoles.id).optional(),
    })
    .superRefine((args, ctx) => {
      if (!args.content && !args.attachments?.length) {
        ctx.addIssue({
          code: "custom",
          message: "content is requierd",
          origin: ["content"],
        });
      }
          if (args?.tags?.length) {
    const uniqueTags = new Set(args.tags);
    if (args.tags.length !== uniqueTags.size) {
        ctx.addIssue({
            code: "custom",
            message: "Duplicate on tags id",
            origin: ["tags"]
        });
    }
}
    }),
    params:z.strictObject({
      postId:generalRoles.id,
      commentId:generalRoles.id.optional()
    })
};

export const updateCommentSchema = {
  body: z
    .strictObject({
      content: z.string().trim().optional(),
      attachments: z.array(generalRoles.file).optional(),
      allowComments: z.enum(allowEnum).default(allowEnum.allow),
      avilability: z.enum(availabilityEnum).default(availabilityEnum.puplic),
      tags: z.array(generalRoles.id).optional(),
      removeTags: z.array(generalRoles.id).optional(),
      removeFiles: z.array(z.string()).optional(),
    })
    .superRefine((args, ctx) => {
      if (!args.content && !args.attachments?.length) {
        ctx.addIssue({
          code: "custom",
          message: "content is requierd",
          origin: ["content"],
        });
      }
          if (args?.tags?.length) {
    const uniqueTags = new Set(args.tags);

    if (args.tags.length !== uniqueTags.size) {
        ctx.addIssue({
            code: "custom",
            message: "Duplicate on tags id",
            origin: ["tags"]
        });
    }
}

    }),

};
