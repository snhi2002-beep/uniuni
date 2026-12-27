"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  formatRelativeTime,
  getPostById,
  getPosts,
  shortId,
} from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { ProfileMenu } from "@/components/profile-menu";
import { Avatar, Icon, PostImage } from "@/components/ui";
import type { Post } from "@/lib/types";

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
      setError(null);

      try {
        const id = Number(params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
          throw new Error("This post ID is invalid.");
        }

        // The list endpoint includes the selected user profile. The detail
        // endpoint currently returns the post row only, so look up the list
        // first and fall back to the detail endpoint if needed.
        const posts = await getPosts(controller.signal);
        const found = posts.find((item) => item.id === id);

        if (found) {
          setPost(found);
        } else {
          setPost(await getPostById(id, controller.signal));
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

    if (params.id) void loadPost();

    return () => controller.abort();
  }, [params.id]);

  const isOwnPost = Boolean(viewerId && post?.userId === viewerId);
  const authorName = isOwnPost
    ? "You"
    : post?.user?.name || (post ? `Member ${shortId(post.userId)}` : "UniUni member");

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
            <ProfileMenu user={isOwnPost ? post?.user ?? null : null} />
          </nav>
        </div>
      </header>

      <main className="post-detail-layout">
        {loading ? (
          <div className="box feed-state">Loading post…</div>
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
              <Avatar
                value={authorName}
                imageUrl={post.user?.picture}
              />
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
              <span className="soft">Post #{post.id}</span>
            </div>

            {post.imageUrl ? (
              <PostImage
                src={post.imageUrl}
                alt={`${post.postType.toLowerCase()} item`}
              />
            ) : null}

            <p className="text">{post.content}</p>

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
