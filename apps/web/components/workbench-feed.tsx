"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import {
  ApiError,
  apiRequest,
  formatRelativeTime,
  getPosts,
  shortId,
} from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { ProfileMenu } from "@/components/profile-menu";
import { Avatar, Icon, PostImage, Toast } from "@/components/ui";
import type { ApiEnvelope, Post, PostType } from "@/lib/types";

type FeedItem = {
  key: string;
  post: Post;
  createdAt: string;
};

const FEED_PAGE_SIZE = 10;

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
  onDeletePost,
}: {
  item: FeedItem;
  viewerId: string | null;
  onDeletePost: (post: Post) => void;
}) {
  const ownsPost = Boolean(viewerId && item.post.userId === viewerId);
  const authorName = ownsPost
    ? "You"
    : item.post.user?.name || `Member ${shortId(item.post.userId)}`;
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
        <Avatar value={authorName} imageUrl={item.post.user?.picture} />
        <div className="post-heading">
          <h3>{authorName}</h3>
          <div className="post-meta-row">
            <p className="soft">{formatRelativeTime(item.createdAt)}</p>
            <PostTypeBadge type={item.post.postType} />
          </div>
        </div>

        <div className="post-header-actions">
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
                  disabled={!ownsPost}
                  title={
                    ownsPost
                      ? "Delete this post"
                      : "You can only delete your own posts"
                  }
                  onClick={() => {
                    if (!ownsPost) return;
                    setMenuOpen(false);
                    onDeletePost(item.post);
                  }}
                >
                  Delete post
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <p className="text">{item.post.content}</p>

      {item.post.imageUrl ? (
        <PostImage
          src={item.post.imageUrl}
          alt={`${item.post.postType.toLowerCase()} item posted by ${authorName}`}
        />
      ) : null}

      <div className="post-card-footer">
        <Link className="post-detail-link" href={`/posts/${item.post.id}`}>
          View details
          <Icon name="external" size={14} />
        </Link>
      </div>
    </article>
  );
}

function FeedSkeletonCard() {
  return (
    <article className="box feed-skeleton" aria-hidden="true">
      <div className="feed-skeleton-header">
        <span className="feed-skeleton-shimmer feed-skeleton-avatar" />
        <div className="feed-skeleton-heading">
          <span className="feed-skeleton-shimmer feed-skeleton-title" />
          <span className="feed-skeleton-shimmer feed-skeleton-meta" />
        </div>
      </div>
      <div className="feed-skeleton-content">
        <span className="feed-skeleton-shimmer feed-skeleton-text" />
        <span className="feed-skeleton-shimmer feed-skeleton-text" />
        <span className="feed-skeleton-shimmer feed-skeleton-text feed-skeleton-text-short" />
      </div>
      <span className="feed-skeleton-shimmer feed-skeleton-image" />
      <div className="feed-skeleton-footer">
        <span className="feed-skeleton-shimmer feed-skeleton-detail" />
      </div>
    </article>
  );
}

export function WorkbenchFeed() {
  const { user, viewerId, status } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const toastTimer = useRef<number | null>(null);
  const loadingMoreRef = useRef(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const notify = useCallback((message: string) => {
    setToastMessage(message);

    if (toastTimer.current) window.clearTimeout(toastTimer.current);

    toastTimer.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setFeedError(null);
    setLoadMoreError(null);
    setPage(1);
    setHasMore(true);
    setLoadingMore(false);
    loadingMoreRef.current = false;

    try {
      const result = await getPosts(1, FEED_PAGE_SIZE);
      setPosts(result.posts);
      setHasMore(result.hasMore);
    } catch (error) {
      setFeedError(
        error instanceof Error ? error.message : "Could not load posts.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMorePosts = useCallback(async () => {
    if (loading || !hasMore || loadingMoreRef.current) return;

    const nextPage = page + 1;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setLoadMoreError(null);

    try {
      const result = await getPosts(nextPage, FEED_PAGE_SIZE);

      setPosts((current) => {
        const existingIds = new Set(current.map((post) => post.id));
        const newPosts = result.posts.filter(
          (post) => !existingIds.has(post.id),
        );
        return [...current, ...newPosts];
      });
      setPage(nextPage);
      setHasMore(result.hasMore);
    } catch (error) {
      setLoadMoreError(
        error instanceof Error ? error.message : "Could not load more posts.",
      );
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [hasMore, loading, page]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    if (
      loading ||
      loadingMore ||
      !hasMore ||
      feedError ||
      loadMoreError ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    const target = loadMoreRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMorePosts();
        }
      },
      { rootMargin: "480px 0px" },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [
    feedError,
    hasMore,
    loadMoreError,
    loadMorePosts,
    loading,
    loadingMore,
  ]);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!loginPromptOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setLoginPromptOpen(false);
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [loginPromptOpen]);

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
            new Date(right.createdAt).getTime() -
            new Date(left.createdAt).getTime(),
        ),
    [posts],
  );

  const ownPosts = posts.filter((post) => post.userId === viewerId);
  const viewerProfile = user;
  const viewerName = user?.name || "Your UniUni profile";
  const foundPosts = posts.filter((post) => post.postType === "FOUND").length;
  const lostPosts = posts.filter((post) => post.postType === "LOST").length;

  function handleCreatePostClick(event: MouseEvent<HTMLAnchorElement>) {
    if (status === "authenticated") return;

    event.preventDefault();

    if (status === "unauthenticated") {
      setLoginPromptOpen(true);
    } else if (status === "error") {
      notify("Unable to verify your Google sign-in session. Use Retry session in the header and try again.");
    } else {
      notify("Checking your sign-in session. Please try again in a moment.");
    }
  }

  async function deletePost(post: Post) {
    if (!viewerId || post.userId !== viewerId) {
      notify("This browser tab cannot verify that this is your post.");
      return;
    }

    if (
      !window.confirm(
        "Are you sure you want to delete this post? This action cannot be undone.",
      )
    ) {
      return;
    }

    try {
      await apiRequest<ApiEnvelope<Post>>(`/post/${post.id}`, {
        method: "DELETE",
      });

      setPosts((current) =>
        current.filter((item) => item.id !== post.id),
      );
      notify("Post deleted.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        notify(
          "The API rejected this deletion. Your session may have expired or this post may not belong to the active account.",
        );
      } else {
        notify(
          error instanceof Error
            ? error.message
            : "Could not delete this post.",
        );
      }
    }
  }

  return (
    <>
      <header className="top">
        <div className="bar">
          <Link className="logo serif" href="/" aria-label="UniUni home">
            <b>U</b>
            <span>UniUni</span>
          </Link>

          <nav className="header-actions" aria-label="Main navigation">
            <ProfileMenu />
          </nav>
        </div>
      </header>

      <div className="layout layout-feed">
        <aside className="left">
          <section className="box profile-box">
            <div className="cover" />
            <div className="me">
              <Avatar
                value={viewerName}
                size="large"
                imageUrl={viewerProfile?.picture}
              />
              <h2>
                {user
                  ? viewerName
                  : status === "checking"
                    ? "Checking your account"
                    : "Welcome to UniUni"}
              </h2>
              <p className="soft">
                {user
                  ? "Your verified UniUni account"
                  : status === "error"
                    ? "We could not verify your sign-in session"
                    : "A community space for lost and found items"}
              </p>
            </div>

            <div className="stats">
              <div>
                <span>Your posts</span>
                <b>{ownPosts.length}</b>
              </div>
              <div>
                <span>Found listings</span>
                <b>{foundPosts}</b>
              </div>
              <div>
                <span>Lost listings</span>
                <b>{lostPosts}</b>
              </div>
            </div>
          </section>

          {status === "unauthenticated" ? (
            <section className="box sign-in-card">
              <b>Have something to share?</b>
              <p className="soft">
                Sign in with Google to publish a lost or found listing.
              </p>
              <a className="primary sign-in-button" href="/api/oauth/google">
                Sign in with Google
              </a>
            </section>
          ) : null}
        </aside>

        <main className="feed-column">
          {feedError ? (
            <div className="box feed-error" role="alert">
              <p>{feedError}</p>
              <button
                className="text-button"
                type="button"
                onClick={() => void loadPosts()}
              >
                <Icon name="refresh" size={16} />
                Try again
              </button>
            </div>
          ) : null}

          <div className="feed-list" aria-busy={loading || loadingMore}>
            {loading ? (
              <>
                <span className="feed-loading-label" role="status">
                  Loading the latest posts…
                </span>
                {Array.from({ length: 3 }, (_, index) => (
                  <FeedSkeletonCard key={`initial-skeleton-${index}`} />
                ))}
              </>
            ) : feedItems.length > 0 ? (
              <>
                {feedItems.map((item) => (
                  <PostCard
                    key={item.key}
                    item={item}
                    viewerId={viewerId}
                    onDeletePost={(post) => void deletePost(post)}
                  />
                ))}

                {loadingMore ? <FeedSkeletonCard /> : null}

                {loadMoreError ? (
                  <div className="box feed-load-more-error" role="alert">
                    <p>{loadMoreError}</p>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => void loadMorePosts()}
                    >
                      <Icon name="refresh" size={16} />
                      Try loading more
                    </button>
                  </div>
                ) : null}

                {hasMore && !loadingMore && !loadMoreError ? (
                  <div
                    ref={loadMoreRef}
                    className="feed-load-more-sentinel"
                    aria-hidden="true"
                  />
                ) : null}

                {!hasMore ? (
                  <p className="feed-end-note">You’re all caught up.</p>
                ) : null}
              </>
            ) : (
              <div className="box empty-state" id="empty">
                <h2 className="serif">No posts yet</h2>
                <p className="soft">
                  Be the first to share a lost or found item with the community.
                </p>
                <Link
                  className="primary"
                  href="/create-post"
                  onClick={handleCreatePostClick}
                >
                  Create the first post
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>

      <Link
        className="create-post-fab"
        href="/create-post"
        aria-label="Add post"
        onClick={handleCreatePostClick}
      >
        <Icon name="plus" size={23} />
        <span>Add Post</span>
      </Link>

      {loginPromptOpen ? (
        <div
          className="auth-prompt-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setLoginPromptOpen(false);
            }
          }}
        >
          <section
            className="box auth-prompt"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-prompt-title"
            aria-describedby="auth-prompt-description"
          >
            <button
              className="auth-prompt-close"
              type="button"
              aria-label="Close sign-in message"
              onClick={() => setLoginPromptOpen(false)}
              autoFocus
            >
              ×
            </button>
            <span className="create-post-kicker">UNIUNI ACCOUNT</span>
            <h2 id="auth-prompt-title" className="serif">
              Sign in to create a post
            </h2>
            <p id="auth-prompt-description" className="soft">
              Log in with your Google account to share a lost or found item with the community.
            </p>
            <a className="primary auth-prompt-login" href="/api/oauth/google">
              Sign in with Google
            </a>
            <button
              className="text-button auth-prompt-cancel"
              type="button"
              onClick={() => setLoginPromptOpen(false)}
            >
              Maybe later
            </button>
          </section>
        </div>
      ) : null}

      {toastMessage ? <Toast>{toastMessage}</Toast> : null}
    </>
  );
}
