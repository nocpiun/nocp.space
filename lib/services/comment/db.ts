import type { CommentQueryWithViewer, CommentRow, CountRow, ReplyTargetRow, ThreadCountRow } from "./types";
import { query } from "../db";

// The first parameter is the viewer ID, or null for anonymous requests.
const selectComments = `
  SELECT c.*, author.username, author.nickname, author.avatar_url,
    target.id AS target_id, target_author.id AS target_user,
    target_author.username AS target_username, target_author.nickname AS target_nickname,
    target_author.avatar_url AS target_avatar,
    (SELECT count(*) FROM likes WHERE comment_id = c.id) AS likes,
    EXISTS(SELECT 1 FROM likes WHERE comment_id = c.id AND user_id = ?) AS liked,
    (SELECT count(*) FROM comments WHERE reply_to = c.id) AS replies
  FROM comments c
  JOIN users author ON author.id = c.user_id
  LEFT JOIN comments target ON target.id = c.reply_to
  LEFT JOIN users target_author ON target_author.id = target.user_id
`;

export function findComment(id: number, userId?: number) {
  return query("findComment", (db) => db
    .prepare(`${selectComments} WHERE c.id = ?`)
    .bind(userId ?? null, id)
    .first<CommentRow>()
  );
}

export function findAuthorId(id: number) {
  return query("findAuthorId", (db) => db
    .prepare(`
      SELECT user_id FROM comments WHERE id = ?
    `)
    .bind(id)
    .first<number>("user_id")
  );
}

export async function listComments({ thread, parentId, userId }: CommentQueryWithViewer) {
  // NULL sorts first, so roots precede their replies. Each group is ordered oldest first.
  const { results } = await query("listComments", (db) => {
    const statement = (
      parentId === undefined
      ? db.prepare(`
            ${selectComments}
            WHERE c.thread = ?
            ORDER BY c.reply_to, c.id
          `)
        .bind(userId ?? null, thread)
      : db.prepare(`
            ${selectComments}
            WHERE c.thread = ? AND c.reply_to = ?
            ORDER BY c.id
          `)
        .bind(userId ?? null, thread, parentId)
    );

    return statement.all<CommentRow>();
  });

  return results;
}

export async function countCommentsByThread(threads: string[]) {
  const placeholders = threads
    .map(() => "?")
    .join(",");

  const { results } = await query("countCommentsByThread", (db) => db
    .prepare(`
      SELECT thread, count(*) AS total FROM comments
      WHERE thread IN (${placeholders})
      GROUP BY thread
    `)
    .bind(...threads)
    .all<ThreadCountRow>()
  );

  return results;
}

export function findReplyTarget(thread: string, id: number) {
  return query("findReplyTarget", (db) => db
    .prepare(`
      SELECT c.reply_to, author.username
      FROM comments c JOIN users author ON author.id = c.user_id
      WHERE c.thread = ? AND c.id = ?
    `)
    .bind(thread, id)
    .first<ReplyTargetRow>()
  );
}

// Comment mutations
export function insertComment(thread: string, userId: number, content: string, targetId: number | null) {
  // Check that the target still exists and use the root ID for both storage and duplicate detection.
  return query("insertComment", (db) => db
    .prepare(`
      INSERT INTO comments (thread, user_id, content, reply_to)
      SELECT ?1, ?2, ?3, coalesce(t.reply_to, t.id)
      FROM (SELECT 1) LEFT JOIN comments t ON t.id = ?4 AND t.thread = ?1
      WHERE (?4 IS NULL OR t.id IS NOT NULL)
        AND NOT EXISTS (
          SELECT 1 FROM comments
          WHERE user_id = ?2 AND thread = ?1 AND reply_to IS coalesce(t.reply_to, t.id)
            AND content = ?3 AND created_at > unixepoch() - 60
        )
      RETURNING id, created_at
    `)
    .bind(thread, userId, content, targetId)
    .first<Pick<CommentRow, "id" | "created_at">>()
  );
}

export function updateContent(id: number, userId: number, content: string) {
  return query("updateContent", (db) => db
    .prepare(`
      UPDATE comments
      SET content = ?, updated_at = unixepoch()
      WHERE id = ? AND user_id = ?
      RETURNING id
    `)
    .bind(content, id, userId)
    .first<number>("id")
  );
}

export function deleteComment(id: number) {
  // Foreign keys cascade the deletion to replies and likes.
  return query("deleteComment", (db) => db
    .prepare("DELETE FROM comments WHERE id = ? RETURNING id")
    .bind(id)
    .first<number>("id")
  );
}

export async function updateLike(userId: number, id: number, liked: boolean) {
  const [, result] = await query("updateLike", (db) => {
    const mutation = (
      liked
      ? db.prepare(`
          INSERT OR IGNORE INTO likes (user_id, comment_id)
          SELECT ?, id FROM comments WHERE id = ?
        `)
      : db.prepare("DELETE FROM likes WHERE user_id = ? AND comment_id = ?")
    );

    return db.batch<CountRow>([
      mutation.bind(userId, id),
      db
        .prepare(`
          SELECT (SELECT count(*) FROM likes WHERE comment_id = c.id) AS total
          FROM comments c WHERE c.id = ?
        `)
        .bind(id)
    ]);
  });

  return result.results[0]?.total ?? null;
}
