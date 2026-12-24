# UniUni PostgreSQL schema and migrations

The API uses Prisma ORM 8's contract-based PostgreSQL client. The contract is defined in [`src/prisma/contract.prisma`](src/prisma/contract.prisma); the generated `contract.json` and `contract.d.ts` are committed alongside it.

## Current data model

- `Post`: owner subject ID from ThunderID, content, `FOUND` / `LOST` type, and timestamps.
- `Message`: sender subject ID and display name, receiver subject ID, text, and timestamp.

The user identity provider remains ThunderID. The API intentionally does not duplicate user passwords or identity data in PostgreSQL.

## Requirements and configuration

- PostgreSQL 15 or newer.
- Node.js 24.21 or newer.
- pnpm 12.4.2.

Copy [`.env.example`](.env.example) to `.env` and set `DATABASE_URL`. For local API development, `apps/api/.env.example` can be copied to `apps/api/.env`. The Prisma CLI runs from the API workspace and loads `apps/api/.env`.

Example:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/uniuni?schema=public
```

## Check and apply the existing migrations

Run these commands from the repository root. They use the CLI and contract configured in `apps/api/prisma.config.ts`.

```bash
# Check which migrations are pending.
pnpm --filter api exec prisma migration status --db "$DATABASE_URL"

# Preview changes before applying them.
pnpm --filter api exec prisma db migrate --dry-run --db "$DATABASE_URL"

# Apply migrations that have already been committed to this repository.
pnpm --filter api exec prisma db migrate --db "$DATABASE_URL"

# Confirm the migration state and verify the database contract.
pnpm --filter api exec prisma migration status --db "$DATABASE_URL"
pnpm --filter api exec prisma db verify --db "$DATABASE_URL"
```

**Important for an existing database:** do not run `db migrate` blindly if the database already has application tables but has no Prisma contract signature. First inspect the current schema and migration status, take a backup, and follow Prisma's database-adoption / `db sign` procedure for the exact migration state that the database already matches. An empty database can apply the repository migrations from the beginning; an existing database must be matched to the correct contract state before continuing. The API's `/health` endpoint checks that the `Post` table can be queried, so it remains unhealthy until the schema is ready.

See the [Prisma ORM migration workflow](https://www.prisma.io/docs/orm/migrations/applying-a-migration) for the current Prisma 8 commands and the [migration status reference](https://www.prisma.io/docs/cli/migration-status).

## Creating a future schema change

1. Edit `src/prisma/contract.prisma`.
2. Emit the generated contract files.
3. Plan the migration and review the generated SQL/operations before applying anything.
4. Commit the contract, generated files, and migration files together.
5. Apply the committed migration using `prisma db migrate`.

For example:

```bash
pnpm --filter api exec prisma contract emit
pnpm --filter api exec prisma migration plan --name add_a_field
pnpm --filter api exec prisma migration list
pnpm --filter api exec prisma migration show <migration-directory>
```

Only reviewed migration files should be applied to a shared or production database. Do not reset a database that contains real UniUni data.

## Important files

| File | Purpose |
|---|---|
| `src/prisma/contract.prisma` | Source of truth for the database models |
| `src/prisma/contract.json` | Generated runtime contract |
| `src/prisma/contract.d.ts` | Generated TypeScript contract |
| `src/prisma/db.ts` | PostgreSQL client initialization |
| `prisma.config.ts` | Prisma CLI configuration |
| `migrations/app/` | Versioned application migrations |
| `migrations/snapshots/` | Contract snapshots for migration history |
