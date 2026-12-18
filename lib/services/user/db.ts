import { query } from "../db";
import type { UserProfile, UserRecord } from "./types";

const userFields = "id, username, nickname, avatar_url AS avatarUrl, banned, session_version AS sessionVersion";

export function getUserById(id: number): Promise<UserRecord | null> {
  return query("getUserById", (db) => db
    .prepare(`SELECT ${userFields} FROM users WHERE id = ?`)
    .bind(id)
    .first<UserRecord>()
  );
}

// Sync the GitHub profile at sign-in while preserving the ban status and session version.
export function saveProfile(profile: UserProfile): Promise<UserRecord | null> {
  return query("saveProfile", (db) => db
    .prepare(`
      INSERT INTO users (id, username, nickname, avatar_url)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        username = excluded.username,
        nickname = excluded.nickname,
        avatar_url = excluded.avatar_url,
        updated_at = unixepoch()
      RETURNING ${userFields}
    `)
    .bind(profile.id, profile.username, profile.nickname, profile.avatarUrl)
    .first<UserRecord>()
  );
}

export async function incrementSessionVersion(id: number) {
  await query("incrementSessionVersion", (db) => db
    .prepare("UPDATE users SET session_version = session_version + 1 WHERE id = ?")
    .bind(id)
    .run()
  );
}

export async function updateBanStatus(id: number, banned: boolean): Promise<boolean> {
  // Revoke sessions only when the account transitions to banned.
  const updatedId = await query("updateBanStatus", (db) => db
    .prepare(`
      UPDATE users SET
        banned = ?1,
        session_version = session_version + CASE WHEN banned = 0 AND ?1 = 1 THEN 1 ELSE 0 END
      WHERE id = ?2
      RETURNING id
    `)
    .bind(Number(banned), id)
    .first<number>("id")
  );

  return updatedId !== null;
}
