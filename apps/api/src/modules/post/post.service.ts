
import { UploadFile } from "../../types/upload";
import { uploadFileToAzure } from "../../util/upload.handler";
import * as postRepository from "./post.repository";


type PostType = "FOUND" | "LOST";

type CreatePostInput = {
  content: string;
  postType: PostType;
  userId: string
};


export class PostServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "PostServiceError";
  }
}


export const createPost = async (data: CreatePostInput, userId: string, file: UploadFile) => {
  const content = data.content?.trim();

  if (!content) {
    throw new PostServiceError(
      "Post content is required",
      400,
    );
  }

  if (!["FOUND", "LOST"].includes(data.postType)) {
    throw new PostServiceError(
      "Invalid post type",
      400,
    );
  }

  const image = await uploadFileToAzure(file);

  return postRepository.createPost({
    content,
    postType: data.postType,
    userId,
    imageUrl: image.url
  });
};


export const getAllPosts = async () => {
  return postRepository.findAllPosts();
};

export const getPaginatedPosts = async (page: number, limit: number) => {
  const safePage = Math.max(1, Math.floor(page));
  const safeLimit = Math.min(50, Math.max(1, Math.floor(limit)));

  // Fetch one extra row so the client can tell whether another page exists.
  const rows = await postRepository.findPostsPaginated(
    safePage,
    safeLimit + 1,
  );

  return {
    posts: rows.slice(0, safeLimit),
    pagination: {
      page: safePage,
      limit: safeLimit,
      hasMore: rows.length > safeLimit,
    },
  };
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

  if(post?.userId !== userId){
    throw new PostServiceError("Unauthorized", 401);
  }

  const deletedPost = await postRepository.deletePost(postId);

  if (!deletedPost) {
    throw new PostServiceError("Post not found", 404);
  }

  return deletedPost;
};

