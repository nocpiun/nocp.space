import { query } from "../db";

export async function reserveMailQuota(commentId: number, perMinute: number, perDay: number) {
  // Keep cleanup and reservation in one transaction across all Worker instances.
  const [, reservation] = await query("reserveMailQuota", (db) => db.batch([
    db.prepare("DELETE FROM mail_attempts WHERE reserved_at < unixepoch() - 86400"),
    db
      .prepare(`
        INSERT INTO mail_attempts (comment_id)
        SELECT ?1
        WHERE (SELECT count(*) FROM mail_attempts WHERE reserved_at >= unixepoch() - 60) < ?2
          AND (SELECT count(*) FROM mail_attempts) < ?3
        ON CONFLICT (comment_id) DO NOTHING
      `)
      .bind(commentId, perMinute, perDay)
  ]));

  return reservation.meta.changes === 1;
}
