"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { formatRelativeTime, getPostById, shortId } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { ProfileMenu } from "@/components/profile-menu";
import { Avatar, Icon, PostImage } from "@/components/ui";
import type { Post } from "@/lib/types";

function PostDetailSkeleton() {
  return (
    <article
      className="box feed-skeleton post-detail-skeleton"
      aria-label="Loading post"
      role="status"
    >
      <span className="feed-loading-label">Loading post…</span>
      <div className="feed-skeleton-header">
        <span className="feed-skeleton-shimmer feed-skeleton-avatar" />
        <div className="feed-skeleton-heading">
          <span className="feed-skeleton-shimmer feed-skeleton-title" />
          <span className="feed-skeleton-shimmer feed-skeleton-meta" />
        </div>
      </div>
      <div className="feed-skeleton-content">
        <span className="feed-skeleton-shimmer post-detail-skeleton-type" />
        <span className="feed-skeleton-shimmer feed-skeleton-text" />
        <span className="feed-skeleton-shimmer feed-skeleton-text" />
        <span className="feed-skeleton-shimmer feed-skeleton-text feed-skeleton-text-short" />
      </div>
      <span className="feed-skeleton-shimmer post-detail-skeleton-image" />
    </article>
  );
}

export function PostDetail() {
  const params = useParams<{ id: string }>();
  const { viewerId } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPost() {
      setLoading(true);
      setPost(null);
      setError(null);

      try {
        const id = Number(params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
          throw new Error("This post ID is invalid.");
        }

        // Fetch this post directly. The paginated feed is not a reliable
        // lookup source because the requested post may be on another page.
        const result = await getPostById(id, controller.signal);

        if (!controller.signal.aborted) {
          setPost(result);
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load this post.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    if (params.id) {
      void loadPost();
    } else {
      setLoading(false);
      setError("This post ID is invalid.");
    }

    return () => controller.abort();
  }, [params.id]);

  const isOwnPost = Boolean(viewerId && post?.userId === viewerId);
  const authorName = isOwnPost
    ? "You"
    : post?.user?.name ||
      (post ? `Member ${shortId(post.userId)}` : "UniUni member");

  return (
    <>
      <header className="top">
        <div className="bar">
          <Link className="logo serif" href="/" aria-label="UniUni home">
            <b>U</b>
            <span>UniUni</span>
          </Link>
          <nav className="header-actions" aria-label="Post navigation">
            <Link className="inbox-link" href="/">
              <Icon name="arrow-left" size={18} />
              <span>Back to feed</span>
            </Link>
            <ProfileMenu />
          </nav>
        </div>
      </header>

      <main className="post-detail-layout" aria-busy={loading}>
        {loading ? (
          <PostDetailSkeleton />
        ) : error || !post ? (
          <div className="box feed-error" role="alert">
            <p>{error ?? "Post not found."}</p>
            <Link className="text-button" href="/">
              Return to feed
            </Link>
          </div>
        ) : (
          <article className="box post">
            <header>
              <Avatar value={authorName} imageUrl={post.user?.picture} />
              <div className="post-heading">
                <h3>{authorName}</h3>
                <p className="soft">
                  {isOwnPost ? "Your post" : "UniUni community member"}
                </p>
                <p className="soft">{formatRelativeTime(post.createdAt)}</p>
              </div>
            </header>

            <div className="post-type-row">
              <span
                className={`post-type post-type-${post.postType.toLowerCase()}`}
              >
                {post.postType}
              </span>
            </div>

            <p className="text">{post.content}</p>

            {post.imageUrl ? (
              <PostImage
                src={post.imageUrl}
                alt={`${post.postType.toLowerCase()} item`}
              />
            ) : null}

            {!isOwnPost ? (
              <div className="post-detail-note">
                Direct messaging is not available in the current API version.
              </div>
            ) : null}
          </article>
        )}
      </main>
    </>
  );
}
