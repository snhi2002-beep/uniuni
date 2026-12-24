export type PostType = "FOUND" | "LOST";

export type CreatePostPayload = {
  content: string;
  postType: PostType;
};

export type CreatePostValidation =
  | { valid: true; data: CreatePostPayload }
  | { valid: false; message: string };

export function validateCreatePostPayload(
  value: unknown,
): CreatePostValidation {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {
      valid: false,
      message: "Request body must be a JSON object",
    };
  }

  const input = value as Record<string, unknown>;
  const content =
    typeof input.content === "string" ? input.content.trim() : "";

  if (!content) {
    return { valid: false, message: "Post content is required" };
  }

  if (content.length > 5000) {
    return {
      valid: false,
      message: "Post content must be 5,000 characters or fewer",
    };
  }

  if (input.postType !== "FOUND" && input.postType !== "LOST") {
    return {
      valid: false,
      message: "Post type must be FOUND or LOST",
    };
  }

  return {
    valid: true,
    data: {
      content,
      postType: input.postType,
    },
  };
}
