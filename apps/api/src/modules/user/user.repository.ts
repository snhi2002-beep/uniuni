import { databasePool } from "../../infrastructure/databaseConnection.js";

export interface ThunderIdProfile {
  sub: string;
  displayName?: unknown;
  name?: unknown;
  given_name?: unknown;
  family_name?: unknown;
  preferred_username?: unknown;
  email?: unknown;
  picture?: unknown;
}

export interface PersistedUser {
  id: string;
  name: string;
  picture: string | null;
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : null;
}

export function getProfileDisplayName(profile: ThunderIdProfile): string {
  const givenName = readString(profile.given_name);
  const familyName = readString(profile.family_name);
  const fullName = [givenName, familyName].filter(Boolean).join(" ");

  return (
    fullName ||
    readString(profile.displayName) ||
    readString(profile.name) ||
    readString(profile.preferred_username) ||
    readString(profile.email) ||
    "UniUni member"
  );
}

/**
 * Synchronizes a verified ThunderID identity into UniUni's local database.
 * The ThunderID subject is the stable primary key used by posts and messages.
 */
export async function upsertUser(profile: ThunderIdProfile): Promise<void> {
  const id = readString(profile.sub);

  if (!id) {
    throw new Error("Cannot persist a ThunderID profile without a subject ID.");
  }

  const name = getProfileDisplayName(profile);
  const email = readString(profile.email);
  const picture = readString(profile.picture);
  const preferredUsername = readString(profile.preferred_username);

  await databasePool.query(
    `
      INSERT INTO public."User" AS existing_user (
        "id",
        "name",
        "email",
        "picture",
        "preferredUsername"
      )
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT ("id") DO UPDATE SET
        "name" = CASE
          WHEN EXCLUDED."name" <> 'UniUni member'
            THEN EXCLUDED."name"
          ELSE existing_user."name"
        END,
        "email" = COALESCE(EXCLUDED."email", existing_user."email"),
        "picture" = COALESCE(EXCLUDED."picture", existing_user."picture"),
        "preferredUsername" = COALESCE(
          EXCLUDED."preferredUsername",
          existing_user."preferredUsername"
        ),
        "updatedAt" = CURRENT_TIMESTAMP
    `,
    [id, name, email, picture, preferredUsername],
  );
}

/**
 * Creates a placeholder recipient when a message is sent to a user who has
 * not yet opened UniUni. Their real profile replaces it at their next sign-in.
 */
export async function ensureUserExists(userId: string): Promise<void> {
  await databasePool.query(
    `
      INSERT INTO public."User" ("id", "name")
      VALUES ($1, 'UniUni member')
      ON CONFLICT ("id") DO NOTHING
    `,
    [userId],
  );
}

export async function findUsersByIds(
  userIds: string[],
): Promise<PersistedUser[]> {
  const uniqueIds = [...new Set(userIds.filter(Boolean))];
  if (uniqueIds.length === 0) return [];

  const result = await databasePool.query<PersistedUser>(
    `
      SELECT "id", "name", "picture"
      FROM public."User"
      WHERE "id" = ANY($1::text[])
    `,
    [uniqueIds],
  );

  return result.rows;
}
