import { db } from "../../prisma/db.js";
import { and, or } from "@prisma/orm-postgres/orm-client";

import type {
  CreateMessageInput,
  GetUserMessagesInput,
} from "./message.types.js";

export const createMessage = async (
  data: CreateMessageInput
) => {
  return db.orm.public.Message.create({
    senderName: data.senderName,
    senderId: data.senderId,
    receiverId: data.receiverId,
    text: data.text,
  });
};

export const getUserAllMessages = async ({
  userId,
  otherUserId,
}: GetUserMessagesInput) => {
  const query = db.orm.public.Message.where((message) =>
    otherUserId
      ? or(
          and(
            message.senderId.eq(userId),
            message.receiverId.eq(otherUserId)
          ),
          and(
            message.senderId.eq(otherUserId),
            message.receiverId.eq(userId)
          )
        )
      : or(
          message.senderId.eq(userId),
          message.receiverId.eq(userId)
        )
  );

  return query
    .orderBy((message) => message.createdAt.asc())
    .all();
};
