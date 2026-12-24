import { createMessage, getUserAllMessages } from "./message.repository.js";
import type {
  CreateMessageInput,
  GetUserMessagesInput,
} from "./message.types.js";
import { HttpError } from "../../errors/http-error.js";

export const sendMessageToUser = async (data: CreateMessageInput) => {
  if (data.senderId === data.receiverId) {
    throw new HttpError(400, "You cannot send a message to yourself.");
  }

  return createMessage(data);
};

export const getUserMessages = async (data: GetUserMessagesInput) => {
  return getUserAllMessages(data);
};
