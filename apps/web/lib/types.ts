export type PostType = "FOUND" | "LOST";

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  auth?: {
    accessToken?: string | null;
  };
}

export interface ThunderIdUser {
  sub: string;
  displayName?: string | null;
  name?: string | null;
  given_name?: string | null;
  family_name?: string | null;
  preferred_username?: string | null;
  email?: string | null;
  picture?: string | null;
}

export interface PostAuthor {
  id: string;
  name: string;
  picture: string | null;
}

export interface Post {
  id: number;
  userId: string;
  content: string;
  postType: PostType;
  createdAt: string;
  updatedAt: string;
  author?: PostAuthor | null;
}

export interface Message {
  id: number;
  senderName: string;
  senderId: string;
  receiverId: string;
  text: string;
  createdAt: string;
}

export interface LocalComment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
  likes: number;
  liked: boolean;
  replies: LocalComment[];
}

export interface PostInteraction {
  liked: boolean;
  likeCount: number;
  comments: LocalComment[];
  reshared: boolean;
  shareCount: number;
}

export interface LocalReshare {
  id: string;
  postId: number;
  createdAt: string;
}

export interface LocalFeedState {
  interactions: Record<string, PostInteraction>;
  follows: string[];
  reshares: LocalReshare[];
}
