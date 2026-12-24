export const validateUserId = (
  userId: unknown
): userId is string => {
  return (
    typeof userId === "string" &&
    userId.trim().length > 0
  );
};

export const validateSenderName = (
  senderName: unknown
): senderName is string => {
  return (
    typeof senderName === "string" &&
    senderName.trim().length > 0 &&
    senderName.trim().length <= 100
  );
};

export const validateMessageText = (
  text: unknown
): text is string => {
  return (
    typeof text === "string" &&
    text.trim().length > 0 &&
    text.trim().length <= 5000
  );
};
