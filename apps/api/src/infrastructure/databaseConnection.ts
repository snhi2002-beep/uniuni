import "dotenv/config";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl?.trim()) {
  throw new Error(
    "DATABASE_URL is required to persist UniUni user profiles.",
  );
}

export const databasePool = new Pool({
  connectionString: databaseUrl,
  max: 10,
  connectionTimeoutMillis: 5_000,
  idleTimeoutMillis: 30_000,
});

databasePool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

/**
 * Creates the local user table, imports IDs already referenced by posts and
 * messages, and adds foreign keys. The operation is safe to run on every
 * application start, including deployments with an existing database.
 */
export async function initializeUserStorage(): Promise<void> {
  const client = await databasePool.connect();

  try {
    await client.query("BEGIN");

    await client.query(`
      CREATE TABLE IF NOT EXISTS public."User" (
        "id" TEXT PRIMARY KEY,
        "name" TEXT NOT NULL DEFAULT 'UniUni member',
        "email" TEXT,
        "picture" TEXT,
        "preferredUsername" TEXT,
        "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS "User_email_idx"
      ON public."User" ("email")
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS "User_preferredUsername_idx"
      ON public."User" ("preferredUsername")
    `);

    // Preserve existing posts while creating placeholder profiles for
    // members whose ThunderID profile has not yet been synchronized.
    await client.query(`
      INSERT INTO public."User" ("id", "name")
      SELECT DISTINCT "userId", 'UniUni member'
      FROM public."Post"
      WHERE "userId" IS NOT NULL
      ON CONFLICT ("id") DO NOTHING
    `);

    // Existing message senders already have a display name on each message.
    await client.query(`
      INSERT INTO public."User" AS existing_user ("id", "name")
      SELECT DISTINCT
        "senderId",
        COALESCE(NULLIF(BTRIM("senderName"), ''), 'UniUni member')
      FROM public."Message"
      WHERE "senderId" IS NOT NULL
      ON CONFLICT ("id") DO UPDATE SET
        "name" = CASE
          WHEN existing_user."name" = 'UniUni member'
            THEN EXCLUDED."name"
          ELSE existing_user."name"
        END
    `);

    // A recipient may not have signed in to UniUni yet. Keep a placeholder
    // row so messages can still reference a valid user ID.
    await client.query(`
      INSERT INTO public."User" ("id", "name")
      SELECT DISTINCT "receiverId", 'UniUni member'
      FROM public."Message"
      WHERE "receiverId" IS NOT NULL
      ON CONFLICT ("id") DO NOTHING
    `);

    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'Post_userId_fkey'
            AND conrelid = 'public."Post"'::regclass
        ) THEN
          ALTER TABLE public."Post"
          ADD CONSTRAINT "Post_userId_fkey"
          FOREIGN KEY ("userId") REFERENCES public."User" ("id")
          ON UPDATE CASCADE ON DELETE RESTRICT;
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'Message_senderId_fkey'
            AND conrelid = 'public."Message"'::regclass
        ) THEN
          ALTER TABLE public."Message"
          ADD CONSTRAINT "Message_senderId_fkey"
          FOREIGN KEY ("senderId") REFERENCES public."User" ("id")
          ON UPDATE CASCADE ON DELETE RESTRICT;
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'Message_receiverId_fkey'
            AND conrelid = 'public."Message"'::regclass
        ) THEN
          ALTER TABLE public."Message"
          ADD CONSTRAINT "Message_receiverId_fkey"
          FOREIGN KEY ("receiverId") REFERENCES public."User" ("id")
          ON UPDATE CASCADE ON DELETE RESTRICT;
        END IF;
      END;
      $$;
    `);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function closeDatabaseConnection(): Promise<void> {
  await databasePool.end();
}
