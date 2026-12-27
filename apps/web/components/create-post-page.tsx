"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { ProfileMenu } from "@/components/profile-menu";
import { Avatar, Icon } from "@/components/ui";
import { ApiError, apiRequest } from "@/lib/api";
import type { ApiEnvelope, Post, PostType } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function CreatePostPage() {
  const router = useRouter();
  const { user, status, refreshSession } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [content, setContent] = useState("");
  const [postType, setPostType] = useState<PostType>("FOUND");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);

  const remaining = 5000 - content.length;

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl(null);
      return;
    }

    const previewUrl = URL.createObjectURL(imageFile);
    setImagePreviewUrl(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [imageFile]);

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;

    setError(null);
    setNeedsSignIn(false);

    if (!file) {
      setImageFile(null);
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setImageFile(null);
      event.currentTarget.value = "";
      setError("Choose a JPEG, PNG or WebP image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageFile(null);
      event.currentTarget.value = "";
      setError("The image must be 5 MB or smaller.");
      return;
    }

    setImageFile(file);
  }

  function clearImage() {
    setImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function submitPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedContent = content.trim();

    if (!trimmedContent) {
      setError("Write a description before publishing your post.");
      return;
    }

    if (!imageFile) {
      setError("Add a photo of the item before publishing.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setNeedsSignIn(false);

    const formData = new FormData();
    formData.append("content", trimmedContent);
    formData.append("postType", postType);
    // The backend's Multer route expects this exact field name.
    formData.append("image", imageFile);

    try {
      const response = await apiRequest<ApiEnvelope<Post>>("/post/", {
        method: "POST",
        body: formData,
      });

      router.push("/");
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        setNeedsSignIn(true);
        setError(
          "Your Google sign-in session expired. Sign in again, then retry publishing.",
        );
        void refreshSession();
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
          <Link className="logo serif" href="/" aria-label="UniUni home">
            <b>U</b>
            <span>UniUni</span>
          </Link>
          <nav className="header-actions" aria-label="Page navigation">
            <Link className="inbox-link" href="/">
              <Icon name="arrow-left" size={18} />
              <span>Back to feed</span>
            </Link>
            <ProfileMenu />
          </nav>
        </div>
      </header>

      <main className="create-post-layout">
        {status === "checking" ? (
          <section className="box create-post-state">
            <p>Checking your Google sign-in session…</p>
          </section>
        ) : status === "unauthenticated" ? (
          <section className="box create-post-signin">
            <span className="create-post-signin-mark" aria-hidden="true">U</span>
            <h2 className="serif">Sign in to create a post</h2>
            <p className="soft">
              Use your Google account to publish a lost or found listing on UniUni.
            </p>
            <a className="primary" href="/api/oauth/google">
              Sign in with Google
            </a>
          </section>
        ) : status === "error" ? (
          <section className="box create-post-signin">
            <h2 className="serif">Could not verify your session</h2>
            <p className="soft">
              We could not reach the authentication service. Check your connection and try again.
            </p>
            <button
              className="primary"
              type="button"
              onClick={() => void refreshSession()}
            >
              Retry session check
            </button>
          </section>
        ) : (
        <section className="box create-post-card">
          <Link className="create-post-back" href="/">
            <Icon name="arrow-left" size={17} />
            Back to home feed
          </Link>

          <div className="create-post-intro">
            <span className="create-post-kicker">UNIUNI COMMUNITY</span>
            <h1 className="serif">Create a post</h1>
            <p className="soft">
              Share a lost or found item. Add a clear photo so the community can
              recognise it.
            </p>
          </div>

          <form
            className="create-post-form"
            onSubmit={(event) => void submitPost(event)}
          >
            <div className="create-post-author">
              <Avatar
                value={user?.name || "UniUni member"}
                imageUrl={user?.picture}
              />
              <div>
                <b>{user?.name || "UniUni member"}</b>
                <span className="soft">
                  {user?.email || "Signed in with Google"}
                </span>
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
                placeholder="Describe the item, where it was last seen or found, and any details that could help identify it…"
                rows={7}
                maxLength={5000}
                required
              />
            </label>

            <div className="create-post-image-field">
              <div className="create-post-image-heading">
                <b>Item photo</b>
                <span className="soft">Required · JPEG, PNG or WebP · 5 MB maximum</span>
              </div>
              <label className="create-post-upload-control" htmlFor="post-image">
                <Icon name="plus" size={19} />
                <span>{imageFile ? "Choose a different photo" : "Choose a photo"}</span>
                <input
                  ref={fileInputRef}
                  id="post-image"
                  className="create-post-file-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                />
              </label>

              {imagePreviewUrl && imageFile ? (
                <div className="create-post-preview">
                  <Image
                    src={imagePreviewUrl}
                    alt="Selected item photo preview"
                    width={1200}
                    height={900}
                    unoptimized
                  />
                  <div className="create-post-preview-caption">
                    <span>{imageFile.name}</span>
                    <button type="button" className="text-button" onClick={clearImage}>
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <p className="create-post-file-help soft">
                  Upload one clear photo of the item. The API accepts images up
                  to 5 MB.
                </p>
              )}
            </div>

            <div className="create-post-form-foot">
              <span className="soft" aria-live="polite">
                {remaining} characters remaining
              </span>
              <button
                className="primary create-post-submit"
                type="submit"
                disabled={!content.trim() || !imageFile || submitting}
              >
                {submitting ? "Publishing…" : "Publish post"}
                {!submitting ? <Icon name="send" size={16} /> : null}
              </button>
            </div>

            {error ? (
              <div className="create-post-feedback" role="alert">
                <p className="create-post-error">{error}</p>
                {needsSignIn ? (
                  <a
                    className="primary"
                    href="/api/oauth/google"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Sign in with Google
                  </a>
                ) : null}
              </div>
            ) : null}
          </form>
        </section>
        )}
      </main>
    </>
  );
}
