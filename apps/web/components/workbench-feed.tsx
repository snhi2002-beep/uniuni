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

        {ownsPost ? (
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
          </div>
        ) : null}
      </header>

      <div className="post-type-row">
        <span className={`post-type post-type-${item.post.postType.toLowerCase()}`}>
          {item.post.postType}
        </span>
        <span className="soft">Post #{item.post.id}</span>
      </div>

      {item.post.imageUrl ? (
        <PostImage
          src={item.post.imageUrl}
          alt={`${item.post.postType.toLowerCase()} item posted by ${authorName}`}
        />
      ) : null}

      <p className="text">{item.post.content}</p>

      <div className="post-card-footer">
        <Link className="post-detail-link" href={`/posts/${item.post.id}`}>
          View details
          <Icon name="external" size={14} />
        </Link>
      </div>
    </article>
  );
}

export function WorkbenchFeed() {
  const { viewerId } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToastMessage(message);

    if (toastTimer.current) window.clearTimeout(toastTimer.current);

    toastTimer.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setFeedError(null);

    try {
      setPosts(await getPosts());
    } catch (error) {
      setFeedError(
        error instanceof Error ? error.message : "Could not load posts.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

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
  const viewerProfile =
    posts.find((post) => post.userId === viewerId)?.user ?? null;
  const viewerName = viewerProfile?.name || "Your UniUni profile";
  const foundPosts = posts.filter((post) => post.postType === "FOUND").length;
  const lostPosts = posts.filter((post) => post.postType === "LOST").length;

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
            <ProfileMenu user={viewerProfile} />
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
              <h2>{viewerId ? viewerName : "Welcome to UniUni"}</h2>
              <p className="soft">
                {viewerId
                  ? "Your author profile from this browser tab"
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

          {!viewerId ? (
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
          <section className="box feed-welcome">
            <div>
              <span className="create-post-kicker">UNIUNI COMMUNITY</span>
              <h1 className="serif">Lost something? Found something?</h1>
              <p className="soft">
                Share a listing and help reconnect people with their belongings.
              </p>
            </div>
            <Link className="primary" href="/create-post">
              <Icon name="plus" size={17} />
              Create post
            </Link>
          </section>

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

          <div className="feed-list">
            {loading ? (
              <div className="box feed-state">Loading the latest posts…</div>
            ) : feedItems.length > 0 ? (
              feedItems.map((item) => (
                <PostCard
                  key={item.key}
                  item={item}
                  viewerId={viewerId}
                  onDeletePost={(post) => void deletePost(post)}
                />
              ))
            ) : (
              <div className="box empty-state" id="empty">
                <h2 className="serif">No posts yet</h2>
                <p className="soft">
                  Be the first to share a lost or found item with the community.
                </p>
                <Link className="primary" href="/create-post">
                  Create the first post
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>

      <Link className="create-post-fab" href="/create-post" aria-label="Add post">
        <Icon name="plus" size={23} />
        <span>Add Post</span>
      </Link>

      {toastMessage ? <Toast>{toastMessage}</Toast> : null}
    </>
  );
}
