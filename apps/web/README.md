# UniUni frontend

The Next.js App Router frontend provides the public lost-and-found feed, post details, and image-backed post creation. It communicates with the Express API through the same-origin `/api/*` rewrite configured in `next.config.ts`.

## Local development

Requirements: Node.js 24.21 or newer and pnpm 12.4.2.

1. Configure the API environment and PostgreSQL connection. The checked-in API configuration currently reads `APP_PORT`, `CLIENT_ID`, `CLIENT_SECRET`, `REDIRECT_URL`, `COOKIE_NAME`, `SESSION_SECRET`, `APP_ENV`, `AZURE_CONNECTION_STRING`, `AZURE_CONTAINER_NAME`, and `DATABASE_URL`.
2. Set `REDIRECT_URL` to the frontend callback URL, for example `http://localhost:5000/api/oauth/google/callback`, and register that exact URL in the Google OAuth client. In production, use your public frontend origin with the same `/api/oauth/google/callback` path. This sends the callback through the Next.js rewrite so the Express session cookie is returned to the frontend origin. The current `apps/api/.env.example` still contains the older ThunderID variable names, so verify the variable names against `apps/api/src/configs/dotenv.config.ts`.
3. Configure `apps/web/.env.local` from `apps/web/.env.example`. Set `API_INTERNAL_URL` to the API origin (default `http://localhost:3000`).
4. From the repository root, run:

```bash
pnpm install
pnpm --filter api dev
```

In a second terminal:

```bash
pnpm --filter web dev
```

Open http://localhost:5000.

The browser calls paths under `/api/*`; Next.js rewrites them to the API origin. Keep the browser and API on the same public origin when deploying so the Express session cookie can be sent with post creation and deletion requests.

## Routes used by the frontend

| Purpose | Method and API route | Access |
|---|---|---|
| Start Google sign-in | `GET /oauth/google` | Public redirect |
| Google OAuth callback | `GET /oauth/google/callback` | OAuth provider callback |
| Read feed | `GET /post/` | Public |
| Read a post | `GET /post/:id` | Public |
| Create a post | `POST /post/` | Express session |
| Delete a post | `DELETE /post/:id` | Express session and post ownership |

The post creation request is `multipart/form-data` with these fields:

- `content`: required text, up to 5,000 characters.
- `postType`: `FOUND` or `LOST`.
- `image`: one required JPEG, PNG, or WebP image, up to 5 MB.

The field name `image` is required by the API's Multer configuration. The browser must set the multipart boundary itself, so the frontend does not manually set a `Content-Type` header for this request.

The collection response includes the author as `post.user` with `id`, `name`, and `picture`, and the post image URL as `post.imageUrl`.

## Current API boundaries

The current Express app mounts only `/oauth` and `/post`. Although message router source files exist, `/message` is not mounted in `apps/api/src/app.ts`; the frontend therefore displays an unavailable state instead of issuing requests to a missing route.

The current app also does not expose a current-session/profile endpoint or a logout endpoint. The frontend cannot reliably discover the signed-in Google profile from an HttpOnly Express session cookie. After a post is successfully created, its returned `userId` is remembered in the current browser tab to display that author's own-post controls. This is only a UI hint: the API remains responsible for validating the session and ownership on every protected request. A fresh tab may not know which older posts belong to the current account.

## Azure image visibility

The API stores image blobs in Azure and returns the blob URL. The browser can render that URL only when the blob is readable by the browser. If the storage account or container blocks anonymous reads, the image URL will fail; the current API does not return a SAS URL or expose a media-proxy endpoint. The frontend shows an unavailable-image fallback in that case.

## Frontend checks

```bash
pnpm --filter web lint
pnpm --filter web build
```
