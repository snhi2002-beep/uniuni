import { RequestHandler } from "express";
import { configs } from "../../configs/dotenv.config";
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

export const signOut: RequestHandler = (req, res, next) => {
  req.session.destroy((error) => {
    if (error) {
      next(error);
      return;
    }

    res.clearCookie(configs.cookie_name, {
      httpOnly: true,
      secure: configs.app_env === "prod",
      sameSite: "lax",
      path: "/",
    });

    res.status(200).json({
      success: true,
      message: "Signed out successfully",
      data: null,
    });
  });
};
