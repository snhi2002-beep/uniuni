# UniUni Workbench frontend

This app recreates the supplied Workbench HTML reference as a responsive Next.js App Router application. It uses the existing API; it does not add or modify backend routes.

## Local development

The backend currently configures ThunderID's post-login and post-logout return URLs to `http://localhost:5000/login` and `http://localhost:5000/logout`. The web development server therefore uses port **5000**.

1. Start your existing API with its current environment configuration.
2. Copy `.env.example` to `.env.local` and set `API_INTERNAL_URL` to the API origin. The backend defaults to port 3000 unless `APP_PORT` is set.
3. From the repository root run:

```bash
pnpm install
pnpm --filter web dev
```

Open http://localhost:5000.

The frontend proxies `/api/*` through Next.js to the configured API origin. For the existing Docker Compose network, the default API origin is `http://api:3000` (the API service's current default listen port); the published host port does not change the container-to-container port. This keeps ThunderID's session cookie on the browser's frontend origin while the frontend reads the access token from the existing `GET /config` response.

ThunderID's configured return URLs already point to port 5000 in the current backend. This frontend intentionally works with that existing configuration; the backend was not changed.

## Frontend commands

```bash
pnpm --filter web lint
pnpm --filter web build
pnpm --filter web start
```

The production server listens on port 3000 to match the existing web container port in Docker Compose. The existing backend's hard-coded localhost return URLs are development URLs; deploying to a different public domain requires the ThunderID redirect configuration in the backend/provider to match that domain.

## Existing API routes used

| Purpose | Method and route | Authentication |
|---|---|---|
| Read current session and access token | `GET /config` | ThunderID session |
| Sign in | `GET /login` | Redirect flow |
| Sign out | `GET /logout` | ThunderID session |
| Read feed | `GET /post/` | Public |
| Read one post | `GET /post/:id` | Public |
| Publish a post | `POST /post/` | Bearer token |
| Delete own post | `DELETE /post/:id` | Bearer token |
| Read all messages | `GET /message/` | Bearer token |
| Read a conversation | `GET /message/?with=USER_ID` | Bearer token |
| Send a message | `POST /message/send?to=USER_ID` | Bearer token |

Message bodies use `{ "text": "..." }`. Post bodies use `{ "content": "...", "postType": "FOUND" }` or `LOST`.

## Feature boundaries

Posts and direct messages are stored by the existing backend. Conversation lists and open threads are refreshed by polling because the API does not expose a realtime event route.

The current backend does not expose routes or database fields for likes, comments, nested replies, reshares, follows, user discovery, or notifications. Those visible Workbench interactions are implemented in the frontend and stored in the browser's local storage. They work in the current browser/device, but are not synchronized with other users or devices. No mock API endpoints are called.

The People to follow panel is populated from authors already present in the feed because the backend does not expose a users-directory endpoint.
