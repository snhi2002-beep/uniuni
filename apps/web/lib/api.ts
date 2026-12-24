import type { ApiEnvelope, Message, Post, ThunderIdUser } from "@/lib/types";

let currentAccessToken: string | null = null;

export function setApiAccessToken(token: string | null): void {
  currentAccessToken = token;
}

type ApiTokenRefreshHandler = () => Promise<string | null>;

let apiTokenRefreshHandler: ApiTokenRefreshHandler | null = null;
let tokenRefreshInFlight: Promise<string | null> | null = null;

export function setApiTokenRefreshHandler(
  handler: ApiTokenRefreshHandler | null,
): void {
  apiTokenRefreshHandler = handler;
}

async function refreshApiToken(): Promise<string | null> {
  if (!apiTokenRefreshHandler) return null;

  if (!tokenRefreshInFlight) {
    tokenRefreshInFlight = apiTokenRefreshHandler().finally(() => {
      tokenRefreshInFlight = null;
    });
  }

  return tokenRefreshInFlight;
}

function readJwtSubject(token: string): string | null {
  const encodedPayload = token.split(".")[1];
  if (!encodedPayload) return null;

  try {
    const base64 = encodedPayload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as {
      sub?: unknown;
    };

    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "DELETE";
  token?: string | null;
  body?: unknown;
  signal?: AbortSignal;
};

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers = new Headers();

  const token = options.token === undefined ? currentAccessToken : options.token;
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const requestUrl = `/api${path}`;
  const requestInit: RequestInit = {
    method: options.method ?? "GET",
    headers,
    body:
      options.body === undefined ? undefined : JSON.stringify(options.body),
    credentials: "same-origin",
    cache: "no-store",
    signal: options.signal,
  };

  let response = await fetch(requestUrl, requestInit);

  if (
    response.status === 401 &&
    path !== "/config" &&
    token &&
    !options.signal?.aborted
  ) {
    const refreshedToken = await refreshApiToken();

    if (refreshedToken && !options.signal?.aborted) {
      headers.set("Authorization", `Bearer ${refreshedToken}`);
      response = await fetch(requestUrl, requestInit);
    }
  }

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
      message = "Your session has expired. Please sign in again.";
    }

    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export async function getCurrentSession(): Promise<{
  user: ThunderIdUser;
  accessToken: string;
}> {
  const response = await apiRequest<
    ApiEnvelope<Omit<ThunderIdUser, "sub"> & { sub?: string }> & {
      auth?: { accessToken?: string | null };
    }
  >("/config", { token: null });

  const accessToken = response.auth?.accessToken;
  const subject = response.data?.sub || (accessToken ? readJwtSubject(accessToken) : null);

  if (!response.data || !subject || !accessToken) {
    throw new ApiError("Your session is not active. Please sign in.", 401);
  }

  return {
    user: { ...response.data, sub: subject },
    accessToken,
  };
}

export async function getPosts(signal?: AbortSignal): Promise<Post[]> {
  const response = await apiRequest<ApiEnvelope<Post[]>>("/post/", { signal });
  return Array.isArray(response.data) ? response.data : [];
}

export async function getAllMessages(
  token: string,
  signal?: AbortSignal,
): Promise<Message[]> {
  const response = await apiRequest<ApiEnvelope<Message[]>>("/message/", {
    token,
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

export function displayName(user: ThunderIdUser | null): string {
  if (!user) return "Guest";

  const fullName = [user.given_name, user.family_name]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(" ")
    .trim();

  return (
    user.displayName?.trim() ||
    user.name?.trim() ||
    fullName ||
    user.preferred_username?.trim() ||
    user.email?.trim() ||
    "UniUni member"
  );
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
  if (Number.isNaN(date.getTime())) return "Just now";

  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
}
