"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth-provider";
import { Avatar, Icon } from "@/components/ui";
import { ApiError, apiRequest, displayName } from "@/lib/api";
import type { ApiEnvelope, Post, PostType } from "@/lib/types";

export function CreatePostPage() {
  const router = useRouter();
  const { status, user, accessToken, refreshSession } = useAuth();
  const [content, setContent] = useState("");
  const [postType, setPostType] = useState<PostType>("FOUND");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const authenticated = status === "authenticated";
  const authorName = displayName(user);
  const remaining = 5000 - content.length;

  async function submitPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedContent = content.trim();

    if (!trimmedContent) {
      setError("Write a description before publishing your post.");
      return;
    }

    if (!accessToken) {
      setError("Please sign in before publishing a post.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await apiRequest<ApiEnvelope<Post>>("/post/", {
        method: "POST",
        token: accessToken,
        body: { content: trimmedContent, postType },
      });
      router.push("/");
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        await refreshSession();
        setError("Your session has expired. Please sign in again.");
      } else {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not publish your post. Please try again.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <header className="top">
        <div className="bar create-post-bar">
          <Link className="logo serif" href="/" aria-label="Workbench home">
            <b>W</b>
            <span>Workbench</span>
          </Link>
          <nav className="header-actions" aria-label="Page navigation">
            <Link className="inbox-link" href="/">
              <Icon name="arrow-left" size={18} />
              <span>Back to feed</span>
            </Link>
            {authenticated ? (
              <Link className="inbox-link" href="/messages">
                <Icon name="message" size={18} />
                <span>Messages</span>
              </Link>
            ) : null}
            {authenticated ? (
              <a className="auth-action" href="/api/logout">
                <Icon name="logout" size={17} />
                <span>Sign out</span>
              </a>
            ) : (
              <a className="auth-action sign-in-action" href="/api/login">
                Sign in
              </a>
            )}
          </nav>
        </div>
      </header>

      <main className="create-post-layout">
        <section className="box create-post-card">
          <Link className="create-post-back" href="/">
            <Icon name="arrow-left" size={17} />
            Back to home feed
          </Link>

          <div className="create-post-intro">
            <span className="create-post-kicker">UNIUNI COMMUNITY</span>
            <h1 className="serif">Create a post</h1>
            <p className="soft">
              Share a lost or found item with the UniUni community.
            </p>
          </div>

          {status === "loading" ? (
            <div className="create-post-state" role="status">
              Checking your sign-in…
            </div>
          ) : status === "unavailable" ? (
            <div className="create-post-state create-post-error" role="alert">
              <p>We could not connect to the API. Please check your connection.</p>
              <button className="primary" type="button" onClick={() => void refreshSession()}>
                <Icon name="refresh" size={16} />
                Try again
              </button>
            </div>
          ) : !authenticated ? (
            <div className="create-post-signin">
              <div className="create-post-signin-mark">
                <Icon name="plus" size={25} />
              </div>
              <h2>Sign in to create a post</h2>
              <p className="soft">
                You need to sign in before sharing a lost or found item.
              </p>
              <a className="primary" href="/api/login">Sign in</a>
            </div>
          ) : (
            <form className="create-post-form" onSubmit={(event) => void submitPost(event)}>
              <div className="create-post-author">
                <Avatar value={authorName} size="normal" />
                <div>
                  <b>{authorName}</b>
                  <span className="soft">Posting to the UniUni community</span>
                </div>
              </div>

              <fieldset className="create-post-types">
                <legend>What is this post about?</legend>
                <div className="create-post-type-grid">
                  <button
                    className={`create-post-type-choice found-choice${postType === "FOUND" ? " is-selected" : ""}`}
                    type="button"
                    aria-pressed={postType === "FOUND"}
                    onClick={() => setPostType("FOUND")}
                  >
                    <span className="post-type post-type-found">FOUND</span>
                    <span className="create-post-type-copy">
                      <b>I found something</b>
                      <small>Help someone get their item back.</small>
                    </span>
                  </button>
                  <button
                    className={`create-post-type-choice lost-choice${postType === "LOST" ? " is-selected" : ""}`}
                    type="button"
                    aria-pressed={postType === "LOST"}
                    onClick={() => setPostType("LOST")}
                  >
                    <span className="post-type post-type-lost">LOST</span>
                    <span className="create-post-type-copy">
                      <b>I lost something</b>
                      <small>Let the community help you find it.</small>
                    </span>
                  </button>
                </div>
              </fieldset>

              <label className="create-post-description" htmlFor="post-content">
                Description
                <textarea
                  id="post-content"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="Describe the item, where it was last seen or found, and how someone can contact you…"
                  rows={7}
                  maxLength={5000}
                  required
                />
              </label>

              <div className="create-post-form-foot">
                <span className="soft" aria-live="polite">
                  {remaining} characters remaining
                </span>
                <button
                  className="primary create-post-submit"
                  type="submit"
                  disabled={!content.trim() || submitting}
                >
                  {submitting ? "Publishing…" : "Publish post"}
                  {!submitting ? <Icon name="send" size={16} /> : null}
                </button>
              </div>

              {error ? (
                <p className="create-post-error" role="alert">{error}</p>
              ) : null}
            </form>
          )}
        </section>
      </main>
    </>
  );
}
