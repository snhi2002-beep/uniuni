import { RequestHandler } from "express";
import { findUserById } from "./auth.repository";

export const getUserById: RequestHandler = async (req, res, next) => {
  try {
    const user = await findUserById(req.session.user.id);

    res.status(200).json({
      success: true,
      message: "User retrieved successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};