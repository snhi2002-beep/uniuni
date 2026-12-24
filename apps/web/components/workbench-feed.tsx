"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ApiError,
  apiRequest,
  displayName,
  formatRelativeTime,
  getAllMessages,
  getPosts,
  shortId,
} from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { Avatar, Icon, Toast } from "@/components/ui";
import type {
  ApiEnvelope,
  LocalComment,
  LocalFeedState,
  Message,
  Post,
  PostInteraction,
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
  isReshare: boolean;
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
      interactions:
        parsed.interactions && typeof parsed.interactions === "object"
          ? parsed.interactions
          : {},
      follows: Array.isArray(parsed.follows) ? parsed.follows : [],
      reshares: Array.isArray(parsed.reshares) ? parsed.reshares : [],
    };
  } catch {
    return EMPTY_FEED_STATE;
  }
}

function countComments(comments: LocalComment[]): number {
  return comments.reduce(
    (total, comment) => total + 1 + countComments(comment.replies),
    0,
  );
}

function updateCommentTree(
  comments: LocalComment[],
  commentId: string,
  update: (comment: LocalComment) => LocalComment,
): LocalComment[] {
  return comments.map((comment) =>
    comment.id === commentId
      ? update(comment)
      : {
          ...comment,
          replies: updateCommentTree(comment.replies, commentId, update),
        },
  );
}

function removeCommentTree(
  comments: LocalComment[],
  commentId: string,
): LocalComment[] {
  return comments
    .filter((comment) => comment.id !== commentId)
    .map((comment) => ({
      ...comment,
      replies: removeCommentTree(comment.replies, commentId),
    }));
}

function PostTypeBadge({ type }: { type: PostType }) {
  return (
    <span className={`post-type post-type-${type.toLowerCase()}`}>
      {type}
    </span>
  );
}

function CommentItem({
  comment,
  viewerId,
  onLike,
  onReply,
  onDelete,
  notify,
}: {
  comment: LocalComment;
  viewerId: string | null;
  onLike: (id: string) => void;
  onReply: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  notify: (message: string) => void;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  function submitReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = replyText.trim();
    if (!text) return;
    onReply(comment.id, text);
    setReplyText("");
    setReplyOpen(false);
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(comment.text);
      notify("Comment copied");
    } catch {
      notify("Could not copy this comment");
    }
    setMenuOpen(false);
  }

  return (
    <div className="cmt">
      <div className="cmt-row">
        <Avatar value={comment.authorName || comment.authorId} size="small" />
        <div className="cmt-body">
          <div className="cmt-head">
            <div className="cmt-who">
              <b>{comment.authorName}</b>
              <span className="soft cmt-time">
                {formatRelativeTime(comment.createdAt)}
              </span>
            </div>
            <div className="cmt-menu-wrap">
              <button
                className="icon-btn"
                type="button"
                aria-label={`Options for ${comment.authorName}'s comment`}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
              >
                <Icon name="more" size={18} />
              </button>
              {menuOpen ? (
                <div className="menu" role="menu">
                  <button
                    className="menu-item"
                    type="button"
                    role="menuitem"
                    onClick={() => void copyText()}
                  >
                    Copy text
                  </button>
                  <button
                    className="menu-item"
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      notify("Thanks. We'll review this comment.");
                      setMenuOpen(false);
                    }}
                  >
                    Report comment
                  </button>
                  {viewerId === comment.authorId ? (
                    <button
                      className="menu-item danger"
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onDelete(comment.id);
                        setMenuOpen(false);
                      }}
                    >
                      Delete comment
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <p className="comment-text">{comment.text}</p>
          <div className="cmt-meta">
            <button
              className="cmt-act"
              type="button"
              aria-pressed={comment.liked}
              onClick={() => onLike(comment.id)}
            >
              {comment.liked ? "Liked" : "Like"}
            </button>
            <button
              className="cmt-act"
              type="button"
              onClick={() => setReplyOpen((open) => !open)}
            >
              Reply
            </button>
            {comment.likes > 0 ? (
              <span className="soft">{comment.likes} likes</span>
            ) : null}
          </div>
        </div>
      </div>

      {comment.replies.length > 0 ? (
        <div className="replies">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              viewerId={viewerId}
              onLike={onLike}
              onReply={onReply}
              onDelete={onDelete}
              notify={notify}
            />
          ))}
        </div>
      ) : null}

      {replyOpen ? (
        <form className="reply-form" onSubmit={submitReply}>
          <input
            autoFocus
            value={replyText}
            onChange={(event) => setReplyText(event.target.value)}
            placeholder={`Reply to ${comment.authorName}`}
            aria-label={`Reply to ${comment.authorName}`}
            maxLength={2000}
          />
          <button
            className="comment-submit"
            type="submit"
            disabled={!replyText.trim()}
          >
            Reply
          </button>
        </form>
      ) : null}
    </div>
  );
}

function PostCard({
  item,
  interaction,
  viewerId,
  viewerName,
  authenticated,
  onLike,
  onComment,
  onCommentLike,
  onReply,
  onDeleteComment,
  onReshare,
  onDeletePost,
  notify,
}: {
  item: FeedItem;
  interaction: PostInteraction;
  viewerId: string | null;
  viewerName: string;
  authenticated: boolean;
  onLike: (postId: number) => void;
  onComment: (postId: number, text: string) => void;
  onCommentLike: (postId: number, commentId: string) => void;
  onReply: (postId: number, commentId: string, text: string) => void;
  onDeleteComment: (postId: number, commentId: string) => void;
  onReshare: (post: Post) => void;
  onDeletePost: (post: Post) => void;
  notify: (message: string) => void;
}) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const ownsPost = Boolean(viewerId && item.post.userId === viewerId);
  const authorName = ownsPost ? viewerName : `Member ${shortId(item.post.userId)}`;
  const commentsCount = countComments(interaction.comments);

  function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = commentText.trim();
    if (!text) return;
    onComment(item.post.id, text);
    setCommentText("");
  }

  return (
    <article className="box post">
      <header>
        <Avatar value={item.isReshare ? viewerName : authorName} />
        <div className="post-heading">
          <h3>{item.isReshare ? `${viewerName} reshared` : authorName}</h3>
          <p className="soft">
            {item.isReshare ? "Shared with your network" : ownsPost ? "Your post" : "UniUni member"}
          </p>
          <p className="soft">{formatRelativeTime(item.createdAt)}</p>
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
          {!item.isReshare && ownsPost ? (
            <button
              className="icon-btn"
              type="button"
              aria-label="Delete post"
              title="Delete post"
              onClick={() => onDeletePost(item.post)}
            >
              <Icon name="more" size={18} />
            </button>
          ) : null}
        </div>
      </header>

      {item.isReshare ? (
        <p className="reshare-label">Shared with your network</p>
      ) : null}

      {item.isReshare ? (
        <div className="embed">
          <div className="row">
            <Avatar value={shortId(item.post.userId)} size="small" />
            <div>
              <b>Member {shortId(item.post.userId)}</b>
              <p className="soft">Original post</p>
              <p className="soft">{formatRelativeTime(item.post.createdAt)}</p>
            </div>
          </div>
          <div className="embed-post-type">
            <PostTypeBadge type={item.post.postType} />
          </div>
          <p className="embed-text">{item.post.content}</p>
        </div>
      ) : (
        <>
          <div className="post-type-row">
            <PostTypeBadge type={item.post.postType} />
            <Link className="post-detail-link" href={`/posts/${item.post.id}`}>
              View post <Icon name="external" size={13} />
            </Link>
          </div>
          <p className="text">{item.post.content}</p>
        </>
      )}

      <div className="counts soft">
        <span>{interaction.likeCount} {interaction.likeCount === 1 ? "like" : "likes"}</span>
        <span>
          {commentsCount} {commentsCount === 1 ? "comment" : "comments"} ·{" "}
          {interaction.shareCount} {interaction.shareCount === 1 ? "reshare" : "reshares"}
        </span>
      </div>

      <div className="actions">
        <button
          type="button"
          aria-pressed={interaction.liked}
          onClick={() => {
            if (!authenticated) {
              notify("Sign in to like a post");
              return;
            }
            onLike(item.post.id);
          }}
        >
          <Icon name="like" />
          <span>{interaction.liked ? "Liked" : "Like"}</span>
        </button>
        <button
          type="button"
          aria-expanded={commentsOpen}
          onClick={() => {
            if (!authenticated) {
              notify("Sign in to comment");
              return;
            }
            setCommentsOpen((open) => !open);
          }}
        >
          <Icon name="message" />
          <span>Comment</span>
        </button>
        <button
          type="button"
          aria-pressed={interaction.reshared}
          onClick={() => {
            if (!authenticated) {
              notify("Sign in to reshare a post");
              return;
            }
            onReshare(item.post);
          }}
        >
          <Icon name="reshare" />
          <span>{interaction.reshared ? "Reshared" : "Reshare"}</span>
        </button>
      </div>

      {commentsOpen ? (
        <div className="comments">
          <div className="cmt-list">
            {interaction.comments.length > 0 ? (
              interaction.comments.map((comment) => (
                <CommentItem
                  key={comment.id}
                  comment={comment}
                  viewerId={viewerId}
                  onLike={(id) => onCommentLike(item.post.id, id)}
                  onReply={(id, text) => onReply(item.post.id, id, text)}
                  onDelete={(id) => onDeleteComment(item.post.id, id)}
                  notify={notify}
                />
              ))
            ) : (
              <p className="soft comment-empty">
                No comments yet. Be the first to respond.
              </p>
            )}
          </div>
          <form className="comment-form" onSubmit={submitComment}>
            <input
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              placeholder="Add a comment, then press Enter"
              aria-label="Add a comment"
              maxLength={2000}
            />
            <button
              className="comment-submit"
              type="submit"
              disabled={!commentText.trim()}
            >
              Reply
            </button>
          </form>
        </div>
      ) : null}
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
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [postType, setPostType] = useState<PostType>("FOUND");
  const [publishing, setPublishing] = useState(false);
  const [messageCount, setMessageCount] = useState(0);
  const [localState, setLocalState] = useState<LocalFeedState>(EMPTY_FEED_STATE);
  const [localStateReady, setLocalStateReady] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    void loadPosts();
  }, [loadPosts]);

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

  const feedItems = useMemo<FeedItem[]>(() => {
    const sharedItems = localState.reshares.flatMap((reshare) => {
      const post = posts.find((candidate) => candidate.id === reshare.postId);
      return post
        ? [{
            key: `reshare-${reshare.id}`,
            post,
            isReshare: true,
            createdAt: reshare.createdAt,
          }]
        : [];
    });

    const originalItems = posts.map((post) => ({
      key: `post-${post.id}`,
      post,
      isReshare: false,
      createdAt: post.createdAt,
    }));

    return [...sharedItems, ...originalItems].sort(
      (left, right) =>
        new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
    );
  }, [posts, localState.reshares]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return feedItems;

    return feedItems.filter(({ post }) =>
      `${post.content} ${post.userId} ${post.postType}`.toLowerCase().includes(query),
    );
  }, [feedItems, search]);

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

  const updateInteraction = useCallback(
    (postId: number, update: (current: PostInteraction) => PostInteraction) => {
      const key = String(postId);
      setLocalState((current) => {
        const existing = current.interactions[key] ?? emptyInteraction();
        return {
          ...current,
          interactions: {
            ...current.interactions,
            [key]: update(existing),
          },
        };
      });
    },
    [],
  );

  function togglePostLike(postId: number) {
    updateInteraction(postId, (current) => {
      const liked = !current.liked;
      return {
        ...current,
        liked,
        likeCount: Math.max(0, current.likeCount + (liked ? 1 : -1)),
      };
    });
  }

  function addComment(postId: number, text: string) {
    if (!viewerId) return;

    const comment: LocalComment = {
      id: newId("comment"),
      authorId: viewerId,
      authorName: viewerName,
      text,
      createdAt: new Date().toISOString(),
      likes: 0,
      liked: false,
      replies: [],
    };

    updateInteraction(postId, (current) => ({
      ...current,
      comments: [...current.comments, comment],
    }));
  }

  function toggleCommentLike(postId: number, commentId: string) {
    updateInteraction(postId, (current) => ({
      ...current,
      comments: updateCommentTree(current.comments, commentId, (comment) => {
        const liked = !comment.liked;
        return {
          ...comment,
          liked,
          likes: Math.max(0, comment.likes + (liked ? 1 : -1)),
        };
      }),
    }));
  }

  function replyToComment(postId: number, commentId: string, text: string) {
    if (!viewerId) return;

    const reply: LocalComment = {
      id: newId("reply"),
      authorId: viewerId,
      authorName: viewerName,
      text,
      createdAt: new Date().toISOString(),
      likes: 0,
      liked: false,
      replies: [],
    };

    updateInteraction(postId, (current) => ({
      ...current,
      comments: updateCommentTree(current.comments, commentId, (comment) => ({
        ...comment,
        replies: [...comment.replies, reply],
      })),
    }));
  }

  function deleteComment(postId: number, commentId: string) {
    updateInteraction(postId, (current) => ({
      ...current,
      comments: removeCommentTree(current.comments, commentId),
    }));
    notify("Comment deleted");
  }

  function resharePost(post: Post) {
    const key = String(post.id);
    const existingInteraction = localState.interactions[key] ?? emptyInteraction();

    if (existingInteraction.reshared) {
      notify("You already reshared this post");
      return;
    }

    setLocalState((current) => ({
      ...current,
      interactions: {
        ...current.interactions,
        [key]: {
          ...(current.interactions[key] ?? emptyInteraction()),
          reshared: true,
          shareCount: (current.interactions[key] ?? emptyInteraction()).shareCount + 1,
        },
      },
      reshares: [
        {
          id: newId("reshare"),
          postId: post.id,
          createdAt: new Date().toISOString(),
        },
        ...current.reshares,
      ],
    }));

    notify("Reshared to your feed on this device");
  }

  function toggleFollow(userId: string) {
    setLocalState((current) => ({
      ...current,
      follows: current.follows.includes(userId)
        ? current.follows.filter((id) => id !== userId)
        : [...current.follows, userId],
    }));
  }

  async function publishPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content) return;
    if (!accessToken) {
      notify("Sign in to publish a post");
      return;
    }

    setPublishing(true);
    try {
      const response = await apiRequest<ApiEnvelope<Post>>("/post/", {
        method: "POST",
        token: accessToken,
        body: { content, postType },
      });
      setPosts((current) => [response.data, ...current]);
      setDraft("");
      setSearch("");
      notify("Post published");
    } catch (error) {
      if (error instanceof Error) {
        notify(error.message);
        if (error instanceof ApiError && error.status === 401) {
          await refreshSession();
        }
      } else {
        notify("Could not publish your post.");
      }
    } finally {
      setPublishing(false);
    }
  }

  async function deletePost(post: Post) {
    if (!accessToken) {
      notify("Sign in to delete a post");
      return;
    }
    if (!window.confirm("Delete this post permanently?")) return;

    try {
      await apiRequest<ApiEnvelope<Post>>(`/post/${post.id}`, {
        method: "DELETE",
        token: accessToken,
      });
      setPosts((current) => current.filter((item) => item.id !== post.id));
      setLocalState((current) => ({
        ...current,
        reshares: current.reshares.filter((reshare) => reshare.postId !== post.id),
      }));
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

          <label className="find">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search posts"
              aria-label="Search posts"
            />
          </label>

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
          {authenticated ? (
            <form className="box composer" onSubmit={(event) => void publishPost(event)}>
              <div className="row">
                <Avatar value={viewerName} />
                <textarea
                  rows={1}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={`Share an update, ${viewerName.split(" ")[0]}`}
                  aria-label="Write a post"
                  maxLength={5000}
                />
              </div>
              <div className="composer-foot">
                <label className="post-type-control">
                  <span>Post type</span>
                  <select
                    value={postType}
                    onChange={(event) => setPostType(event.target.value as PostType)}
                    aria-label="Post type"
                  >
                    <option value="FOUND">Found</option>
                    <option value="LOST">Lost</option>
                  </select>
                </label>
                <button className="primary" type="submit" disabled={!draft.trim() || publishing}>
                  {publishing ? "Posting…" : "Post"}
                </button>
              </div>
            </form>
          ) : (
            <section className="box composer signed-out-composer">
              <div className="row">
                <Avatar value="Guest" />
                <div>
                  <b>Share an update with your community</b>
                  <p className="soft">Sign in to publish a post.</p>
                </div>
              </div>
              <div className="composer-foot">
                <a className="primary" href="/api/login">Sign in</a>
              </div>
            </section>
          )}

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
            ) : filteredItems.length > 0 ? (
              filteredItems.map((item) => (
                <PostCard
                  key={item.key}
                  item={item}
                  interaction={localState.interactions[String(item.post.id)] ?? emptyInteraction()}
                  viewerId={viewerId}
                  viewerName={viewerName}
                  authenticated={authenticated}
                  onLike={togglePostLike}
                  onComment={addComment}
                  onCommentLike={toggleCommentLike}
                  onReply={replyToComment}
                  onDeleteComment={deleteComment}
                  onReshare={resharePost}
                  onDeletePost={(post) => void deletePost(post)}
                  notify={notify}
                />
              ))
            ) : (
              <p className="box soft empty-state" id="empty">
                No posts match. Try a different word.
              </p>
            )}
          </div>

          <p className="interaction-note">
            Posts and messages are saved by the UniUni API. Likes, comments, replies,
            reshares, and follows are stored in this browser because the current API
            does not provide routes for those interactions.
          </p>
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

      {toastMessage ? <Toast>{toastMessage}</Toast> : null}
    </>
  );
}
