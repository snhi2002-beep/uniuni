import * as postRepository from "./post.repository.js";
import { HttpError } from "../../errors/http-error.js";

type PostType = "FOUND" | "LOST";

export class PostServiceError extends HttpError {
  constructor(message: string, statusCode: number) {
    super(statusCode, message);
    this.name = "PostServiceError";
  }
}

export const createPost = async (data: unknown, userId: string) => {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new PostServiceError("Request body must be a JSON object", 400);
  }

  const input = data as Record<string, unknown>;
  const content =
    typeof input.content === "string" ? input.content.trim() : "";

  if (!content) {
    throw new PostServiceError("Post content is required", 400);
  }

  if (content.length > 5000) {
    throw new PostServiceError(
      "Post content must be 5,000 characters or fewer",
      400,
    );
  }

  if (input.postType !== "FOUND" && input.postType !== "LOST") {
    throw new PostServiceError("Post type must be FOUND or LOST", 400);
  }

  if (typeof userId !== "string" || !userId.trim()) {
    throw new PostServiceError("Authenticated user ID is missing", 401);
  }

  return postRepository.createPost({
    content,
    postType: input.postType,
    userId,
  });
};

export const getAllPosts = async () => {
  return postRepository.findAllPosts();
};

export const getPostById = async (id: number) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new PostServiceError("Invalid post ID", 400);
  }

  const post = await postRepository.findPostById(id);

  if (!post) {
    throw new PostServiceError("Post not found", 404);
  }

  return post;
};

export const removePost = async (postId: number, userId: string) => {
  if (!Number.isInteger(postId) || postId <= 0) {
    throw new PostServiceError("Invalid post ID", 400);
  }

  const post = await postRepository.findPostById(postId);

  if (!post) {
    throw new PostServiceError("Post not found", 404);
  }

  if (post.userId !== userId) {
    throw new PostServiceError("You can only delete your own posts", 403);
  }

  const deletedPost = await postRepository.deletePost(postId);

  if (!deletedPost) {
    throw new PostServiceError("Post not found", 404);
  }

  return deletedPost;
};
