import type { ApiEnvelope, Post } from "@/lib/types";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
};

/**
 * All requests go through Next's same-origin /api rewrite. This is important:
 * the Express API authenticates writes with its HttpOnly express-session cookie,
 * not a Bearer token supplied by the frontend.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers = new Headers({
    Accept: "application/json",
  });

  const isFormData =
    options.body !== undefined &&
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  let body: BodyInit | undefined;

  if (options.body !== undefined) {
    if (isFormData) {
      // Let the browser add the multipart boundary. Setting Content-Type here
      // manually would make Multer unable to parse the uploaded file.
      body = options.body;
    } else {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(options.body) ?? "null";
    }
  }

  const response = await fetch(`/api${path}`, {
    method: options.method ?? "GET",
    headers,
    body,
    credentials: "same-origin",
    cache: "no-store",
    signal: options.signal,
  });

  const raw = await response.text();
  let payload: unknown = null;

  if (raw) {
    try {
      payload = JSON.parse(raw) as unknown;
    } catch {
      payload = { message: raw };
    }
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}.`;

    if (
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
    ) {
      message = payload.message;
    } else if (response.status === 401) {
      message = "Your Google sign-in session is missing or expired.";
    }

    throw new ApiError(message, response.status);
  }

  return payload as T;
}

type PaginatedPostsEnvelope = ApiEnvelope<Post[]> & {
  pagination?: {
    page: number;
    limit: number;
    hasMore: boolean;
  };
};

export interface FeedPostsPage {
  posts: Post[];
  hasMore: boolean;
}

export async function getPosts(
  page = 1,
  limit = 10,
  signal?: AbortSignal,
): Promise<FeedPostsPage> {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  const response = await apiRequest<PaginatedPostsEnvelope>(
    `/post/?${query.toString()}`,
    { signal },
  );

  return {
    posts: Array.isArray(response.data) ? response.data : [],
    hasMore: response.pagination?.hasMore ?? false,
  };
}

export async function getPostById(
  id: number | string,
  signal?: AbortSignal,
): Promise<Post> {
  const response = await apiRequest<ApiEnvelope<Post>>(
    `/post/${encodeURIComponent(String(id))}`,
    { signal },
  );
  return response.data;
}

export function displayName(user: { name?: string | null } | null): string {
  return user?.name?.trim() || "UniUni member";
}

export function initials(value: string): string {
  const words = value.trim().split(/[\s@._-]+/).filter(Boolean);

  if (words.length > 1) {
    return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
  }

  return (words[0] ?? "U").slice(0, 2).toUpperCase();
}

export function shortId(value: string): string {
  return value.length > 18
    ? `${value.slice(0, 8)}…${value.slice(-6)}`
    : value;
}

export function formatRelativeTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";

  const seconds = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 1000),
  );

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() !== new Date().getFullYear()
        ? "numeric"
        : undefined,
  });
}
