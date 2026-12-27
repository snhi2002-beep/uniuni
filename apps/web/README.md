# UniUni frontend

The Next.js App Router frontend provides the UniUni lost-and-found feed, post creation with an item photo, and post details. It communicates with the Express API through the same-origin `/api/*` rewrite.

## Local development

Requirements: Node.js 24.21 or newer and pnpm 12.4.2.

1. Configure the API environment and PostgreSQL connection. The current backend reads these variables in `apps/api/src/configs/dotenv.config.ts` and related modules:

   - `APP_PORT=3000`
   - `APP_ENV=dev` for local HTTP development. The backend sets the session cookie's `Secure` flag when `APP_ENV=prod`; leaving the default `prod` while using plain `http://localhost` prevents the browser from sending that cookie.
   - `CLIENT_ID` and `CLIENT_SECRET` for the Google OAuth client
   - `REDIRECT_URL=http://localhost:5000/api/oauth/google/callback`
   - `COOKIE_NAME` (optional; defaults to `express.sid`)
   - `SESSION_SECRET` (set a long random secret)
   - `DATABASE_URL`
   - `AZURE_CONNECTION_STRING` and `AZURE_CONTAINER_NAME`

   The current `.env.example` still contains older ThunderID variable names; use the actual names read by `apps/api/src/configs/dotenv.config.ts`.

2. In the Google OAuth client configuration, register the exact callback URL `http://localhost:5000/api/oauth/google/callback` as an authorised redirect URI. For production, use your public frontend origin followed by `/api/oauth/google/callback`, and set `REDIRECT_URL` to that same URL. The callback is deliberately sent through the frontend rewrite so the Express session cookie is issued for the frontend origin.
3. Copy `apps/web/.env.example` to `apps/web/.env.local`. Set `API_INTERNAL_URL=http://localhost:3000` for local development.
4. From the repository root, install dependencies and start the API:

```bash
pnpm install
pnpm --filter api dev
```

In a second terminal, start the frontend:

```bash
pnpm --filter web dev
```

Open http://localhost:5000.

## Routes used by the frontend

| Purpose | Method and API route | Access |
|---|---|---|
| Start Google sign-in | `GET /oauth/google` | Public redirect |
| Google OAuth callback | `GET /oauth/google/callback` | OAuth provider callback |
| Read feed | `GET /post/` | Public |
| Read a post | `GET /post/:id` | Public |
| Create a post | `POST /post/` | Express session |
| Delete a post | `DELETE /post/:id` | Express session and post ownership |

Post creation is sent as `multipart/form-data` with:

- `content`: required text, up to 5,000 characters.
- `postType`: `FOUND` or `LOST`.
- `image`: one required JPEG, PNG, or WebP image, up to 5 MB.

The `image` field name matches the backend's Multer configuration. The browser sets the multipart boundary automatically, so the frontend does not set the `Content-Type` header manually.

The feed response includes `post.user` with `id`, `name`, and `picture`, plus `post.imageUrl`.

## Current API boundaries

The current Express app mounts `/oauth` and `/post`. Message router source files exist, but `/message` is not mounted in `apps/api/src/app.ts`; the frontend therefore shows an unavailable state rather than sending requests to a missing route.

The API does not expose a current-session/profile endpoint or a logout endpoint. Since the session cookie is HttpOnly, the frontend cannot inspect the signed-in user directly. After a post is successfully created, its returned `userId` is remembered in the current browser tab as a display hint for own-post controls. This is not an authentication mechanism: the API continues to validate the session and post ownership on protected requests. A fresh tab may not know which older posts belong to the active account.

## Azure image visibility

The API stores images in Azure and returns the blob URL. The browser can render that URL only if the blob is readable by the browser. When the storage account/container blocks anonymous reads, the image cannot load; the current API does not return a SAS URL or expose a media-proxy endpoint. The frontend shows an image-unavailable fallback in that case.

## Frontend checks

```bash
pnpm --filter web lint
pnpm --filter web build
```
