# Web

The UniUni frontend is a Next.js App Router application using React and TypeScript.

## Development

Run these commands from the repository root:

```bash
pnpm install
pnpm --filter web dev
```

The development server runs at http://localhost:3000.

## Other commands

```bash
pnpm --filter web build
pnpm --filter web start
pnpm --filter web lint
```

The app uses the shared TypeScript and ESLint configuration packages from the monorepo.
