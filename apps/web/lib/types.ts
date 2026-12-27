export type PostType = "FOUND" | "LOST";

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface PostAuthor {
  id: string;
  name: string;
  picture: string | null;
}

export interface AuthUser extends PostAuthor {
  email: string | null;
}

export interface Post {
  id: number;
  userId: string;
  content: string;
  postType: PostType;
  imageUrl: string | null;
  createdAt: string;
  updatedAt?: string;
  // The collection endpoint includes the author relation. The single-post
  // endpoint currently returns the post row without that relation.
  user?: PostAuthor | null;
}
