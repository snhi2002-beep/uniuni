"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiRequest, formatRelativeTime, shortId } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { ProfileMenu } from "@/components/profile-menu";
import { Avatar, Icon } from "@/components/ui";
import type { ApiEnvelope, Post } from "@/lib/types";

export function PostDetail() {
  const params = useParams<{ id: string }>();
  const { user, status } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "loading") return;

    const controller = new AbortController();

    async function loadPost() {
      setLoading(true);
      setError(null);

      try {
        const response = await apiRequest<ApiEnvelope<Post>>(
          `/post/${encodeURIComponent(params.id)}`,
          { signal: controller.signal },
        );
        setPost(response.data);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "Could not load this post.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    if (params.id) void loadPost();

    return () => controller.abort();
  }, [params.id, status]);

  return (
    <>
      <header className="top">
        <div className="bar">
          <Link className="logo serif" href="/" aria-label="Workbench home">
            <b>W</b>
            <span>Workbench</span>
          </Link>
          <nav className="header-actions" aria-label="Post navigation">
            <Link className="inbox-link" href="/">
              <Icon name="arrow-left" size={18} />
              <span>Back to feed</span>
            </Link>
            {status === "authenticated" ? (
              <Link className="inbox-link" href="/messages">
                <Icon name="message" size={18} />
                <span>Messages</span>
              </Link>
            ) : null}
            <ProfileMenu user={status === "authenticated" ? user : null} />
          </nav>
        </div>
      </header>

      <main className="post-detail-layout">
        {loading ? (
          <div className="box feed-state">Loading post…</div>
        ) : error || !post ? (
          <div className="box feed-error" role="alert">
            <p>{error ?? "Post not found."}</p>
            <Link className="text-button" href="/">Return to feed</Link>
          </div>
        ) : (
          <article className="box post">
            <header>
              <Avatar value={post.userId} />
              <div className="post-heading">
                <h3>{post.userId === user?.sub ? "You" : `Member ${shortId(post.userId)}`}</h3>
                <p className="soft">
                  {post.userId === user?.sub ? "Your post" : "UniUni member"}
                </p>
                <p className="soft">{formatRelativeTime(post.createdAt)}</p>
              </div>
            </header>
            <div className="post-type-row">
              <span className={`post-type post-type-${post.postType.toLowerCase()}`}>
                {post.postType}
              </span>
              <span className="soft">Post #{post.id}</span>
            </div>
            <p className="text">{post.content}</p>
            {post.userId !== user?.sub ? (
              <div className="post-detail-actions">
                <Link
                  className="primary"
                  href={`/messages?with=${encodeURIComponent(post.userId)}`}
                >
                  <Icon name="message" size={16} />
                  Message author
                </Link>
              </div>
            ) : null}
          </article>
        )}
      </main>
    </>
  );
}
