
import { db } from "../../prisma/db.js";

type CreatePostInput = {
  content: string;
  postType: "FOUND" | "LOST";
  userId: string
};

type UpdatePostInput = {
  content?: string;
  postType?: "FOUND" | "LOST";
};


export const createPost = async (data: CreatePostInput) => {
  return db.orm.public.Post.create({
    content: data.content,
    postType: data.postType,
    userId: data.userId
  });
};


export const findAllPosts = async () => {
  return db.orm.public.Post
    .orderBy((post) => post.createdAt.desc())
    .all();
};


export const findPostById = async (id: number) => {
  return db.orm.public.Post
    .whereUnique({ id })
    .first();
};


export const findPostsByType = async (
  postType: "FOUND" | "LOST",
) => {
  return db.orm.public.Post
    .where({ postType })
    .orderBy((post) => post.createdAt.desc())
    .all();
};


export const updatePost = async (
  id: number,
  data: UpdatePostInput,
) => {
  return db.orm.public.Post
    .where({ id })
    .updateFirst(data);
};


export const deletePost = async (id: number) => {
  return db.orm.public.Post
    .where({ id })
    .deleteFirst();
};


export const searchPosts = async (keyword: string) => {
  return db.orm.public.Post
    .where((post) => post.content.ilike(`%${keyword}%`))
    .orderBy((post) => post.createdAt.desc())
    .all();
};


export const findPostsPaginated = async (
  page: number,
  limit: number,
) => {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));

  const offset = (safePage - 1) * safeLimit;

  const posts = await db.orm.public.Post
    .orderBy((post) => post.createdAt.desc())
    .limit(safeLimit)
    .offset(offset)
    .all();

  return posts;
};


export const postExists = async (id: number) => {
  const post = await db.orm.public.Post
    .whereUnique({ id })
    .first();

  return post !== null;
};
