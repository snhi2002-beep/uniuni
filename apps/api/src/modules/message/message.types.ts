export interface CreateMessageInput {
  senderName: string;
  senderId: string;
  receiverId: string;
  text: string;
}

export interface GetUserMessagesInput {
  userId: string;
  otherUserId?: string;
}
