-- Deleting a comment must not release its Gmail quota.
CREATE TABLE mail_attempts (
  comment_id INTEGER PRIMARY KEY,
  reserved_at INTEGER NOT NULL DEFAULT (unixepoch())
);
