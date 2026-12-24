import { RequestHandler } from "express";

import {
  sendMessageToUser,
  getUserMessages,
} from "./message.service";

import {
  validateUserId,
  validateMessageText,
} from "./message.validation";

export const sendMessage: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const receiverId = req.query.to;

    const { text } = req.body ?? {};

    if (!validateUserId(receiverId)) {
      res.status(400).json({
        success: false,
        message: "Valid receiver ID is required",
      });
      return;
    }

    if (!validateMessageText(text)) {
      res.status(400).json({
        success: false,
        message: "Message text must be between 1 and 5000 characters",
      });
      return;
    }
    
    const message = await sendMessageToUser({
      senderName: req.thunderIDUserInfo.family_name,
      senderId: req.thunderIDUserInfo.sub,
      receiverId,
      text: text.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: message,
    });

  } catch (error) {
    next(error);
  }
};

export const getMyMessages: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const otherUserId = req.query.with;

    if (
      otherUserId !== undefined &&
      !validateUserId(otherUserId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
      return;
    }

    const messages = await getUserMessages({
      userId: req.thunderIDUserInfo.sub,
      ...(typeof otherUserId === "string"
        ? { otherUserId }
        : {}),
    });

    res.status(200).json({
      success: true,
      message: "Messages retrieved successfully",
      data: messages,
    });

  } catch (error) {
    next(error);
  }
};
