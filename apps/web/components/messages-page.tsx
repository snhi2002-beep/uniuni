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
import { ApiError, apiRequest, formatRelativeTime, getAllMessages, shortId } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { ProfileMenu } from "@/components/profile-menu";
import { Avatar, Icon, Toast } from "@/components/ui";
import type { ApiEnvelope, Message } from "@/lib/types";

type Conversation = {
  userId: string;
  messages: Message[];
  latest: Message;
};

function buildConversations(
  messages: Message[],
  currentUserId: string,
): Conversation[] {
  const grouped = new Map<string, Message[]>();

  for (const message of messages) {
    const otherUserId =
      message.senderId === currentUserId ? message.receiverId : message.senderId;
    if (!otherUserId) continue;

    const list = grouped.get(otherUserId) ?? [];
    list.push(message);
    grouped.set(otherUserId, list);
  }

  return Array.from(grouped.entries())
    .map(([userId, items]) => {
      const ordered = [...items].sort(
        (left, right) =>
          new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
      );
      const latest = ordered[ordered.length - 1];
      return latest ? { userId, messages: ordered, latest } : null;
    })
    .filter((item): item is Conversation => item !== null)
    .sort(
      (left, right) =>
        new Date(right.latest.createdAt).getTime() -
        new Date(left.latest.createdAt).getTime(),
    );
}

export function MessagesPage() {
  const { status, user, accessToken, refreshSession } = useAuth();
  const currentUserId = user?.sub ?? "";
  const [allMessages, setAllMessages] = useState<Message[]>([]);
  const [thread, setThread] = useState<Message[]>([]);
  const [activeUserId, setActiveUserId] = useState("");
  const [recipientDraft, setRecipientDraft] = useState("");
  const [messageDraft, setMessageDraft] = useState("");
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [threadError, setThreadError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const authenticated = status === "authenticated";
  const conversations = useMemo(
    () =>
      currentUserId
        ? buildConversations(allMessages, currentUserId)
        : [],
    [allMessages, currentUserId],
  );

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMessage(null), 2200);
  }, []);

  const refreshInbox = useCallback(async () => {
    if (!accessToken) return;

    try {
      const messages = await getAllMessages(accessToken);
      setAllMessages(messages);
      setInboxError(null);
    } catch (error) {
      setInboxError(error instanceof Error ? error.message : "Could not load your inbox.");
      if (error instanceof ApiError && error.status === 401) {
        await refreshSession();
      }
    } finally {
      setLoadingInbox(false);
    }
  }, [accessToken, refreshSession]);

  useEffect(() => {
    const initialUserId = new URLSearchParams(window.location.search).get("with");
    if (initialUserId) {
      setActiveUserId(initialUserId);
      setRecipientDraft(initialUserId);
    }
  }, []);

  useEffect(() => {
    if (status === "loading") return;
    if (!authenticated || !accessToken) {
      setLoadingInbox(false);
      return;
    }

    setLoadingInbox(true);
    let cancelled = false;
    const refresh = async () => {
      try {
        const messages = await getAllMessages(accessToken);
        if (!cancelled) {
          setAllMessages(messages);
          setInboxError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setInboxError(error instanceof Error ? error.message : "Could not load your inbox.");
          if (error instanceof ApiError && error.status === 401) {
            await refreshSession();
          }
        }
      } finally {
        if (!cancelled) setLoadingInbox(false);
      }
    };

    void refresh();
    const interval = window.setInterval(() => void refresh(), 10000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [status, authenticated, accessToken, refreshSession]);

  useEffect(() => {
    if (!accessToken || !activeUserId) {
      setThread([]);
      setLoadingThread(false);
      setThreadError(null);
      return;
    }

    if (activeUserId === currentUserId) {
      setThread([]);
      setLoadingThread(false);
      setThreadError("You cannot start a conversation with your own account.");
      return;
    }

    let cancelled = false;

    const refreshThread = async (showLoading: boolean) => {
      if (showLoading) setLoadingThread(true);
      try {
        const response = await apiRequest<ApiEnvelope<Message[]>>(
          `/message/?with=${encodeURIComponent(activeUserId)}`,
          { token: accessToken },
        );

        if (!cancelled) {
          setThread(Array.isArray(response.data) ? response.data : []);
          setThreadError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setThreadError(
            error instanceof Error
              ? error.message
              : "Could not load this conversation.",
          );
          if (error instanceof ApiError && error.status === 401) {
            await refreshSession();
          }
        }
      } finally {
        if (!cancelled && showLoading) setLoadingThread(false);
      }
    };

    void refreshThread(true);
    const interval = window.setInterval(() => void refreshThread(false), 5000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [accessToken, activeUserId, currentUserId, refreshSession]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread]);

  function selectConversation(userId: string) {
    setActiveUserId(userId);
    setRecipientDraft(userId);
    setThreadError(null);
    window.history.replaceState(
      null,
      "",
      userId ? `/messages?with=${encodeURIComponent(userId)}` : "/messages",
    );
  }

  function startConversation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const userId = recipientDraft.trim();

    if (!userId) {
      notify("Enter the member's user ID");
      return;
    }
    if (userId === currentUserId) {
      notify("You cannot message yourself");
      return;
    }

    selectConversation(userId);
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = messageDraft.trim();
    if (!text || !activeUserId || !accessToken || sending) return;

    if (activeUserId === currentUserId) {
      notify("You cannot send a message to yourself");
      return;
    }

    setSending(true);
    try {
      const response = await apiRequest<ApiEnvelope<Message>>(
        `/message/send?to=${encodeURIComponent(activeUserId)}`,
        {
          method: "POST",
          token: accessToken,
          body: { text },
        },
      );

      setThread((current) => [...current, response.data]);
      setAllMessages((current) => [...current, response.data]);
      setMessageDraft("");
      setThreadError(null);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Message could not be sent.");
      if (error instanceof ApiError && error.status === 401) {
        await refreshSession();
      }
    } finally {
      setSending(false);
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
          <div className="messages-heading">Messages</div>
          <nav className="header-actions" aria-label="Messages navigation">
            <Link className="inbox-link" href="/">
              <Icon name="arrow-left" size={18} />
              <span>Back to feed</span>
            </Link>
            <ProfileMenu user={authenticated ? user : null} />
          </nav>
        </div>
      </header>

      <main className={`messages-layout ${authenticated ? (activeUserId ? "has-active-conversation" : "has-inbox") : ""}`}>
        {status === "loading" ? (
          <section className="box messages-signed-out" role="status">
            <Avatar value="UniUni" size="large" />
            <h1>Checking your session…</h1>
            <p className="soft">Connecting to your UniUni account.</p>
          </section>
        ) : status === "unavailable" ? (
          <section className="box messages-signed-out" role="alert">
            <Avatar value="UniUni" size="large" />
            <h1>Cannot connect to UniUni</h1>
            <p className="soft">
              We could not validate your session. Check the API connection and try again.
            </p>
            <button className="primary" type="button" onClick={() => void refreshSession()}>
              <Icon name="refresh" size={16} />
              Try again
            </button>
          </section>
        ) : !authenticated ? (
          <section className="box messages-signed-out">
            <Avatar value="Guest" size="large" />
            <h1>Sign in to view your messages</h1>
            <p className="soft">
              Your conversations are protected by your UniUni account.
            </p>
            <a className="primary sign-in-button" href="/api/login">Sign in</a>
          </section>
        ) : (
          <>
            <aside className="box conversation-pane">
              <div className="conversation-pane-heading">
                <div>
                  <h1>Inbox</h1>
                  <p className="soft">Your recent conversations</p>
                </div>
                <button
                  className="icon-btn"
                  type="button"
                  aria-label="Refresh inbox"
                  title="Refresh inbox"
                  onClick={() => void refreshInbox()}
                >
                  <Icon name="refresh" size={18} />
                </button>
              </div>

              <form className="new-thread-form" onSubmit={startConversation}>
                <label htmlFor="recipient-id">Start a conversation</label>
                <div className="new-thread-row">
                  <input
                    id="recipient-id"
                    value={recipientDraft}
                    onChange={(event) => setRecipientDraft(event.target.value)}
                    placeholder="Enter member user ID"
                    autoComplete="off"
                  />
                  <button type="submit" aria-label="Open conversation" title="Open conversation">
                    <Icon name="plus" size={18} />
                  </button>
                </div>
              </form>

              {inboxError ? (
                <p className="chat-error" role="alert">{inboxError}</p>
              ) : null}

              <div className="conversation-list">
                {loadingInbox ? (
                  <p className="soft conversation-empty">Loading conversations…</p>
                ) : conversations.length > 0 ? (
                  conversations.map((conversation) => {
                    const last = conversation.latest;
                    const preview =
                      last.senderId === currentUserId
                        ? `You: ${last.text}`
                        : `${last.senderName || shortId(last.senderId)}: ${last.text}`;

                    return (
                      <button
                        className={`conversation-item ${activeUserId === conversation.userId ? "active" : ""}`}
                        key={conversation.userId}
                        type="button"
                        onClick={() => selectConversation(conversation.userId)}
                      >
                        <Avatar value={conversation.userId} />
                        <span className="conversation-copy">
                          <b>{shortId(conversation.userId)}</b>
                          <span className="soft conversation-preview">{preview}</span>
                        </span>
                        <time className="soft">{formatRelativeTime(last.createdAt)}</time>
                      </button>
                    );
                  })
                ) : (
                  <p className="soft conversation-empty">
                    No conversations yet. Enter another member&apos;s user ID above
                    or choose Message from a post.
                  </p>
                )}
              </div>
              <p className="soft inbox-note">
                Inbox refreshes automatically every 10 seconds.
              </p>
            </aside>

            <section className="box chat-pane">
              {activeUserId ? (
                <>
                  <div className="chat-header">
                    <button
                      className="chat-mobile-back"
                      type="button"
                      aria-label="Back to inbox"
                      title="Back to inbox"
                      onClick={() => selectConversation("")}
                    >
                      <Icon name="arrow-left" size={19} />
                    </button>
                    <Avatar value={activeUserId} />
                    <div>
                      <h2>{shortId(activeUserId)}</h2>
                      <p className="soft">UniUni member</p>
                    </div>
                    <span className="chat-id" title={activeUserId}>
                      ID · {shortId(activeUserId)}
                    </span>
                  </div>

                  {threadError ? (
                    <p className="chat-error" role="alert">{threadError}</p>
                  ) : null}

                  <div className="message-thread">
                    {loadingThread ? (
                      <p className="soft thread-state">Loading messages…</p>
                    ) : thread.length > 0 ? (
                      thread.map((message) => {
                        const mine = message.senderId === currentUserId;
                        return (
                          <div
                            className={`message-row ${mine ? "message-row-mine" : ""}`}
                            key={message.id}
                          >
                            <div className="message-bubble">
                              {!mine ? (
                                <b className="message-sender">
                                  {message.senderName || shortId(message.senderId)}
                                </b>
                              ) : null}
                              <p>{message.text}</p>
                              <time>{formatRelativeTime(message.createdAt)}</time>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="thread-state">
                        <span className="thread-state-mark">
                          <Icon name="message" size={22} />
                        </span>
                        <b>This is the beginning of your conversation.</b>
                        <p className="soft">
                          Send a message to start chatting with this member.
                        </p>
                      </div>
                    )}
                    <div ref={bottomRef} />
                  </div>

                  <form
                    className="message-composer"
                    onSubmit={(event) => void sendMessage(event)}
                  >
                    <input
                      value={messageDraft}
                      onChange={(event) => setMessageDraft(event.target.value)}
                      placeholder="Write a message…"
                      aria-label="Write a message"
                      maxLength={5000}
                      disabled={Boolean(threadError)}
                    />
                    <button
                      className="primary"
                      type="submit"
                      disabled={!messageDraft.trim() || sending || Boolean(threadError)}
                    >
                      {sending ? "Sending…" : "Send"}
                      <Icon name="send" size={16} />
                    </button>
                  </form>
                  <p className="soft message-limit">
                    Messages can contain up to 5,000 characters.
                  </p>
                </>
              ) : (
                <div className="chat-placeholder">
                  <span className="thread-state-mark">
                    <Icon name="message" size={24} />
                  </span>
                  <h2>Select a conversation</h2>
                  <p className="soft">
                    Choose someone from your inbox or enter their user ID to start
                    a new conversation.
                  </p>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {toastMessage ? <Toast>{toastMessage}</Toast> : null}
    </>
  );
}
