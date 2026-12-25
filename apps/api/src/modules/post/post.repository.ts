import { db } from "../../prisma/db.js";
import { findUsersByIds } from "../user/user.repository.js";

type CreatePostInput = {
  content: string;
  postType: "FOUND" | "LOST";
  userId: string;
};

type UpdatePostInput = {
  content?: string;
  postType?: "FOUND" | "LOST";
};

type PostWithUserId = {
  userId: string;
};

async function attachAuthors<T extends PostWithUserId>(
  posts: T[],
): Promise<Array<T & { author: { id: string; name: string; picture: string | null } | null }>> {
  const users = await findUsersByIds(posts.map((post) => post.userId));
  const usersById = new Map<
    string,
    { id: string; name: string; picture: string | null }
  >();

  for (const user of users) {
    usersById.set(user.id, user);
  }

  return posts.map((post) => ({
    ...post,
    author: usersById.get(post.userId) ?? null,
  }));
}

export const createPost = async (data: CreatePostInput) => {
  const post = await db.orm.public.Post.create({
    content: data.content,
    postType: data.postType,
    userId: data.userId,
  });

  return (await attachAuthors([post]))[0] ?? post;
};

export const findAllPosts = async () => {
  const posts = await db.orm.public.Post
    .orderBy((post) => post.createdAt.desc())
    .all();

  return attachAuthors(posts);
};

export const findPostById = async (id: number) => {
  const post = await db.orm.public.Post
    .whereUnique({ id })
    .first();

  if (!post) return null;
  return (await attachAuthors([post]))[0] ?? post;
};

export const findPostsByType = async (
  postType: "FOUND" | "LOST",
) => {
  const posts = await db.orm.public.Post
    .where({ postType })
    .orderBy((post) => post.createdAt.desc())
    .all();

  return attachAuthors(posts);
};

export const updatePost = async (
  id: number,
  data: UpdatePostInput,
) => {
  const post = await db.orm.public.Post
    .where({ id })
    .updateFirst(data);

  if (!post) return null;
  return (await attachAuthors([post]))[0] ?? post;
};

export const deletePost = async (id: number) => {
  return db.orm.public.Post
    .where({ id })
    .deleteFirst();
};

export const searchPosts = async (keyword: string) => {
  const posts = await db.orm.public.Post
    .where((post) => post.content.ilike(`%${keyword}%`))
    .orderBy((post) => post.createdAt.desc())
    .all();

  return attachAuthors(posts);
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

  return attachAuthors(posts);
};

export const postExists = async (id: number) => {
  const post = await db.orm.public.Post
    .whereUnique({ id })
    .first();

  return post !== null;
};
