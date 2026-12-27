"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { initials } from "@/lib/api";

export type IconName =
  | "search"
  | "message"
  | "like"
  | "reshare"
  | "more"
  | "send"
  | "arrow-left"
  | "logout"
  | "plus"
  | "refresh"
  | "external";

const paths: Record<IconName, ReactNode> = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  message: <path d="M4 5h16v11H10l-5 4v-4H4z" />,
  like: (
    <>
      <path d="M7 11 11 3c2 0 3 1.5 2.5 4L13 9h6c1.5 0 2 1 1.8 2.2l-1.5 7c-.2 1-1 1.8-2.3 1.8H7z" />
      <path d="M3 11h4v9H3z" />
    </>
  ),
  reshare: (
    <>
      <path d="m17 1 4 4-4 4" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <path d="m7 23-4-4 4-4" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none" />
    </>
  ),
  send: <path d="m3 11 18-8-8 18-2-8zM11 13l10-10" />,
  "arrow-left": <path d="m15 18-6-6 6-6" />,
  logout: (
    <>
      <path d="M10 17l5-5-5-5" />
      <path d="M15 12H3" />
      <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
    </>
  ),
  plus: <path d="M12 5v14m-7-7h14" />,
  refresh: (
    <>
      <path d="M20 7v5h-5" />
      <path d="M4 17v-5h5" />
      <path d="M5.5 9a7 7 0 0 1 12-2L20 12" />
      <path d="M4 12l2.5 5a7 7 0 0 0 12-2" />
    </>
  ),
  external: (
    <>
      <path d="M14 3h7v7" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </>
  ),
};

export function Icon({
  name,
  size = 20,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  );
}

const avatarColors = [
  "#8a3b12",
  "#2b5f75",
  "#57436e",
  "#245f55",
  "#7a2f4e",
  "#6e5312",
];

function colorFor(value: string): string {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }

  return avatarColors[Math.abs(hash) % avatarColors.length] ?? "#14263f";
}

export function Avatar({
  value,
  size = "normal",
  imageUrl,
}: {
  value: string;
  size?: "small" | "normal" | "large";
  imageUrl?: string | null;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const dimensions = size === "small" ? 32 : size === "large" ? 76 : 48;
  const style = { "--c": colorFor(value) } as CSSProperties;

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  return (
    <div className={`avatar avatar-${size}`} style={style} aria-hidden="true">
      {imageUrl && !imageFailed ? (
        <Image
          src={imageUrl}
          alt=""
          width={dimensions}
          height={dimensions}
          unoptimized
          className="avatar-photo"
          onError={() => setImageFailed(true)}
        />
      ) : (
        initials(value)
      )}
    </div>
  );
}

/**
 * Image URLs are returned by the existing API. If Azure blocks anonymous
 * reads, show a useful fallback instead of leaving a broken image icon.
 */
export function PostImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div className="post-image-fallback" role="img" aria-label={alt}>
        Image unavailable. The Azure storage URL may not allow public reads.
      </div>
    );
  }

  return (
    <div className="post-image-wrap">
      <Image
        src={src}
        alt={alt}
        width={1200}
        height={900}
        unoptimized
        loading="lazy"
        className="post-image"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export function Toast({ children }: { children: ReactNode }) {
  return (
    <div className="toast" role="status" aria-live="polite">
      {children}
    </div>
  );
}
