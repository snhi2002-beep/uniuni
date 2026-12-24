import {
  createMessage,
  getUserAllMessages,
} from "./message.repository";

import {
  CreateMessageInput,
  GetUserMessagesInput,
} from "./message.types";

export const sendMessageToUser = async (
  data: CreateMessageInput
) => {
  if (data.senderId === data.receiverId) {
    throw new Error("You cannot send a message to yourself");
  }

  return createMessage(data);
};

export const getUserMessages = async (
  data: GetUserMessagesInput
) => {
  return getUserAllMessages(data);
};
