CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL,
  nickname TEXT,
  avatar_url TEXT NOT NULL,
  banned INTEGER NOT NULL DEFAULT 0 CHECK (banned IN (0, 1)),
  session_version INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Replies reference the root in the same thread. Deleting it also removes its replies and their likes.
CREATE TABLE comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  thread TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id),
  reply_to INTEGER REFERENCES comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER
);

CREATE TABLE likes (
  comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  PRIMARY KEY (comment_id, user_id)
) WITHOUT ROWID;

CREATE INDEX comments_thread ON comments(thread, reply_to, id);
CREATE INDEX comments_replies ON comments(reply_to, id);
CREATE INDEX comments_author ON comments(user_id, created_at);

CREATE TRIGGER comments_check_root BEFORE INSERT ON comments
WHEN NEW.reply_to IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM comments WHERE id = NEW.reply_to AND thread = NEW.thread AND reply_to IS NULL
)
BEGIN
  SELECT RAISE(ABORT, 'A reply must reference a root comment in the same thread');
END;

CREATE TRIGGER comments_keep_root BEFORE UPDATE OF thread, reply_to ON comments
WHEN NEW.thread != OLD.thread OR NEW.reply_to IS NOT OLD.reply_to
BEGIN
  SELECT RAISE(ABORT, 'A comment cannot change its thread or root');
END;
