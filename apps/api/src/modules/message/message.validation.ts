export const validateUserId = (userId: unknown): userId is string => {
  return (
    typeof userId === "string" &&
    userId.trim().length > 0 &&
    userId.trim().length <= 256
  );
};

export const validateMessageText = (text: unknown): text is string => {
  return (
    typeof text === "string" &&
    text.trim().length > 0 &&
    text.trim().length <= 5000
  );
};
