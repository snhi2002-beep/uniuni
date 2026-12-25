import type { RequestHandler } from "express";
import { upsertUser } from "./user.repository.js";

export const syncAuthenticatedUser: RequestHandler = async (
  req,
  _res,
  next,
) => {
  try {
    await upsertUser(req.thunderIDUserInfo);
    next();
  } catch (error) {
    next(error);
  }
};
