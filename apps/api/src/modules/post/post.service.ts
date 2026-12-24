import * as postRepository from "./post.repository.js";
import { HttpError } from "../../errors/http-error.js";
import { validateCreatePostPayload } from "./post.validation.js";

export class PostServiceError extends HttpError {
  constructor(message: string, statusCode: number) {
    super(statusCode, message);
    this.name = "PostServiceError";
  }
}

export const createPost = async (data: unknown, userId: string) => {
  const validation = validateCreatePostPayload(data);

  if (!validation.valid) {
    throw new PostServiceError(validation.message, 400);
  }

  if (typeof userId !== "string" || !userId.trim()) {
    throw new PostServiceError("Authenticated user ID is missing", 401);
  }

  return postRepository.createPost({
    ...validation.data,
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
