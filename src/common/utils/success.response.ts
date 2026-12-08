// import { Response } from "express";

import { NextFunction, Request, Response } from "express"

// interface ISuccessResponse {
//   res: Response;
//   statusCode?: number;
//   message?: string;
//   data?: any;
// }

// export const SuccessResponse = ({
//   res,
//   statusCode = 200,
//   message = "Done",
//   data = undefined,
// }: ISuccessResponse) => {
//   res.status(statusCode).json({ message, data });
// };
export const SuccessResponse = (fn: Function) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const{ status = 200, message = "Done", data = undefined ,meta=undefined} =await fn(req, res, next);
    if(!res.headersSent){
       return res.status(status).json({ message, meta,data });
    }
  }
}