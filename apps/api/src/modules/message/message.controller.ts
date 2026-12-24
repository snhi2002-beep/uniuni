import type { RequestHandler } from "express";
import { sendMessageToUser, getUserMessages } from "./message.service.js";
import {
  validateUserId,
  validateMessageText,
} from "./message.validation.js";

export const sendMessage: RequestHandler = async (req, res, next) => {
  try {
    const receiverId = req.query.to;
    const body =
      typeof req.body === "object" && req.body !== null
        ? (req.body as Record<string, unknown>)
        : {};
    const text = body.text;

    if (!validateUserId(receiverId)) {
      res.status(400).json({
        success: false,
        message: "A valid receiver ID is required.",
      });
      return;
    }

    if (!validateMessageText(text)) {
      res.status(400).json({
        success: false,
        message: "Message text must be between 1 and 5,000 characters.",
      });
      return;
    }

    const profile = req.thunderIDUserInfo as typeof req.thunderIDUserInfo & {
      displayName?: string;
      given_name?: string;
      family_name?: string;
      name?: string;
    };
    const senderName =
      [profile.given_name, profile.family_name]
        .filter((part): part is string => Boolean(part?.trim()))
        .join(" ") ||
      profile.displayName?.trim() ||
      profile.name?.trim() ||
      "UniUni member";

    const message = await sendMessageToUser({
      senderName,
      senderId: req.thunderIDUserInfo.sub,
      receiverId: receiverId.trim(),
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

export const getMyMessages: RequestHandler = async (req, res, next) => {
  try {
    const otherUserId = req.query.with;

    if (otherUserId !== undefined && !validateUserId(otherUserId)) {
      res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
      return;
    }

    const messages = await getUserMessages({
      userId: req.thunderIDUserInfo.sub,
      ...(typeof otherUserId === "string"
        ? { otherUserId: otherUserId.trim() }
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
