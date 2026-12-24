"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  apiRequest,
  displayName,
  formatRelativeTime,
  getAllMessages,
  getPosts,
  shortId,
} from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { ProfileMenu } from "@/components/profile-menu";
import { Avatar, Icon, Toast } from "@/components/ui";
import type {
  ApiEnvelope,
  LocalFeedState,
  Message,
  Post,
  PostType,
} from "@/lib/types";

const STORAGE_KEY = "uniuni.workbench.feed.v1";

const EMPTY_FEED_STATE: LocalFeedState = {
  interactions: {},
  follows: [],
  reshares: [],
};

const emptyInteraction = (): PostInteraction => ({
  liked: false,
  likeCount: 0,
  comments: [],
  reshared: false,
  shareCount: 0,
});

type FeedItem = {
  key: string;
  post: Post;
  createdAt: string;
};

const trendingTopics = [
  { title: "Four-day week trials", subtitle: "Work and wellbeing" },
  { title: "Hiring juniors in 2027", subtitle: "Careers and growth" },
  { title: "Design systems that last", subtitle: "Product and design" },
];

function newId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

function safeReadFeedState(): LocalFeedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_FEED_STATE;

    const parsed = JSON.parse(raw) as Partial<LocalFeedState>;
    return {
      interactions: {},
      follows: Array.isArray(parsed.follows) ? parsed.follows : [],
      reshares: [],
    };
  } catch {
    return EMPTY_FEED_STATE;
  }
}

function PostTypeBadge({ type }: { type: PostType }) {
  return (
    <span className={`post-type post-type-${type.toLowerCase()}`}>
      {type}
    </span>
  );
}

function PostCard({
  item,
  viewerId,
  viewerName,
  onDeletePost,
}: {
  item: FeedItem;
  viewerId: string | null;
  viewerName: string;
  onDeletePost: (post: Post) => void;
}) {
  const ownsPost = Boolean(viewerId && item.post.userId === viewerId);
  const authorName = ownsPost ? "You" : `Member ${shortId(item.post.userId)}`;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <article className="box post">
      <header>
        <Avatar value={authorName} />
        <div className="post-heading">
          <h3>{authorName}</h3>
          <div className="post-meta-row">
            <p className="soft">{formatRelativeTime(item.createdAt)}</p>
            <PostTypeBadge type={item.post.postType} />
          </div>
        </div>
        <div className="post-header-actions">
          {item.post.userId !== viewerId ? (
            <Link
              className="post-message-link"
              href={`/messages?with=${encodeURIComponent(item.post.userId)}`}
              title="Message this member"
            >
              <Icon name="message" size={17} />
              <span>Message</span>
            </Link>
          ) : null}
          {ownsPost ? (
            <div className="post-menu-wrap" ref={menuRef}>
              <button
                className="icon-btn"
                type="button"
                aria-label="Post options"
                title="Post options"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
              >
                <Icon name="more" size={18} />
              </button>
              {menuOpen ? (
                <div className="menu post-action-menu" role="menu">
                  <button
                    className="menu-item danger"
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onDeletePost(item.post);
                    }}
                  >
                    Delete post
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      <p className="text">{item.post.content}</p>
    </article>
  );
}

function PeopleToFollow({
  userIds,
  follows,
  onToggle,
}: {
  userIds: string[];
  follows: string[];
  onToggle: (userId: string) => void;
}) {
  if (userIds.length === 0) {
    return (
      <p className="soft side-empty">
        People who post in the community will appear here.
      </p>
    );
  }

  return (
    <div>
      {userIds.map((userId) => {
        const following = follows.includes(userId);
        const label = `Member ${shortId(userId)}`;

        return (
          <div className="person" key={userId}>
            <Avatar value={userId} />
            <div className="person-copy">
              <b>{label}</b>
              <span className="soft">UniUni member</span>
            </div>
            <div className="person-actions">
              <button
                className="follow"
                type="button"
                aria-pressed={following}
                onClick={() => onToggle(userId)}
              >
                {following ? "Following" : "Follow"}
              </button>
              <Link
                className="person-message"
                href={`/messages?with=${encodeURIComponent(userId)}`}
                aria-label={`Message ${label}`}
                title="Message this member"
              >
                <Icon name="message" size={17} />
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function WorkbenchFeed() {
  const { status, user, accessToken, refreshSession } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [messageCount, setMessageCount] = useState(0);
  const [localState, setLocalState] = useState<LocalFeedState>(EMPTY_FEED_STATE);
  const [localStateReady, setLocalStateReady] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const authenticated = status === "authenticated";
  const viewerId = user?.sub ?? null;
  const viewerName = displayName(user);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMessage(null), 2200);
  }, []);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setFeedError(null);
    try {
      setPosts(await getPosts());
    } catch (error) {
      setFeedError(error instanceof Error ? error.message : "Could not load posts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLocalState(safeReadFeedState());
    setLocalStateReady(true);
  }, []);

  useEffect(() => {
    if (status === "loading") return;
    void loadPosts();
  }, [loadPosts, status]);

  useEffect(() => {
    if (!localStateReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(localState));
    } catch {
      notify("Your browser could not save local feed interactions.");
    }
  }, [localState, localStateReady, notify]);

  useEffect(() => {
    if (!accessToken || !viewerId) {
      setMessageCount(0);
      return;
    }

    let cancelled = false;

    const refreshMessageCount = async () => {
      try {
        const messages: Message[] = await getAllMessages(accessToken);
        if (cancelled) return;

        const conversations = new Set<string>();
        for (const message of messages) {
          const otherId =
            message.senderId === viewerId ? message.receiverId : message.senderId;
          if (otherId) conversations.add(otherId);
        }
        setMessageCount(conversations.size);
      } catch {
        if (!cancelled) setMessageCount(0);
      }
    };

    void refreshMessageCount();
    const interval = window.setInterval(() => void refreshMessageCount(), 15000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [accessToken, viewerId]);

  const feedItems = useMemo<FeedItem[]>(
    () =>
      posts
        .map((post) => ({
          key: `post-${post.id}`,
          post,
          createdAt: post.createdAt,
        }))
        .sort(
          (left, right) =>
            new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
        ),
    [posts],
  );

  const peopleToFollow = useMemo(
    () =>
      Array.from(new Set(posts.map((post) => post.userId)))
        .filter((id) => id !== viewerId)
        .slice(0, 4),
    [posts, viewerId],
  );

  const ownPosts = posts.filter((post) => post.userId === viewerId);
  const foundPosts = posts.filter((post) => post.postType === "FOUND").length;
  const lostPosts = posts.filter((post) => post.postType === "LOST").length;

  function toggleFollow(userId: string) {
    setLocalState((current) => ({
      ...current,
      follows: current.follows.includes(userId)
        ? current.follows.filter((id) => id !== userId)
        : [...current.follows, userId],
    }));
  }

  async function deletePost(post: Post) {
    if (!accessToken) {
      notify("Sign in to delete a post");
      return;
    }
    if (!window.confirm("Are you sure you want to delete this post? This action cannot be undone.")) return;

    try {
      await apiRequest<ApiEnvelope<Post>>(`/post/${post.id}`, {
        method: "DELETE",
        token: accessToken,
      });
      setPosts((current) => current.filter((item) => item.id !== post.id));
      notify("Post deleted");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not delete this post.");
    }
  }

  return (
    <>
      <header className="top">
        <div className="bar">
          <Link className="logo serif" href="/" aria-label="Workbench home">
            <b>W</b>
            <span>Workbench</span>
          </Link>

          <nav className="header-actions" aria-label="Main navigation">
            {authenticated ? (
              <Link className="inbox-link" href="/messages">
                <Icon name="message" size={18} />
                <span>Messages</span>
                {messageCount > 0 ? (
                  <b className="inbox-count">{messageCount}</b>
                ) : null}
              </Link>
            ) : null}
            <ProfileMenu user={authenticated ? user : null} />
          </nav>
        </div>
      </header>

      <div className="layout">
        <aside className="left">
          <section className="box profile-box">
            <div className="cover" />
            <div className="me">
              <Avatar value={viewerName} size="large" />
              <h2>{viewerName}</h2>
              <p className="soft">
                {user?.email ?? (authenticated ? "UniUni member" : "Sign in to join the community")}
              </p>
            </div>
            <div className="stats">
              <div><span>Your posts</span><b>{ownPosts.length}</b></div>
              <div><span>Found listings</span><b>{foundPosts}</b></div>
              <div><span>Lost listings</span><b>{lostPosts}</b></div>
            </div>
          </section>

          {!authenticated ? (
            <section className="box sign-in-card">
              <b>Join the conversation</b>
              <p className="soft">
                Sign in to share an update and connect with other members.
              </p>
              <a className="primary sign-in-button" href="/api/login">Sign in</a>
            </section>
          ) : null}
        </aside>

        <main className="feed-column">
          {status === "unavailable" ? (
            <div className="box feed-error" role="alert">
              <p>Cannot reach the API. Check that the backend is running and API_INTERNAL_URL is correct.</p>
              <button className="text-button" type="button" onClick={() => void refreshSession()}>
                <Icon name="refresh" size={16} /> Check connection
              </button>
            </div>
          ) : null}

          {feedError ? (
            <div className="box feed-error" role="alert">
              <p>{feedError}</p>
              <button className="text-button" type="button" onClick={() => void loadPosts()}>
                <Icon name="refresh" size={16} /> Try again
              </button>
            </div>
          ) : null}

          <div className="feed-list">
            {loading ? (
              <div className="box feed-state">Loading the latest posts…</div>
            ) : feedItems.length > 0 ? (
              feedItems.map((item) => (
                <PostCard
                  key={item.key}
                  item={item}
                  viewerId={viewerId}
                  viewerName={viewerName}
                  onDeletePost={(post) => void deletePost(post)}
                />
              ))
            ) : (
              <p className="box soft empty-state" id="empty">
                No posts have been published yet.
              </p>
            )}
          </div>

        </main>

        <aside className="right">
          <section className="box side">
            <h2>People to follow</h2>
            <PeopleToFollow
              userIds={peopleToFollow}
              follows={localState.follows}
              onToggle={toggleFollow}
            />
          </section>

          <section className="box side news">
            <h2>Trending at work</h2>
            <ol>
              {trendingTopics.map((topic) => (
                <li key={topic.title}>
                  <div>
                    {topic.title}
                    <span className="soft">{topic.subtitle}</span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <p className="soft note">Workbench · UniUni community</p>
        </aside>
      </div>

      <Link className="create-post-fab" href="/create-post" aria-label="Add post">
        <Icon name="plus" size={23} />
        <span>Add Post</span>
      </Link>

      {toastMessage ? <Toast>{toastMessage}</Toast> : null}
    </>
  );
}
