-- One career a member. rev counts the writes, so a device with older news
-- can never overwrite newer progress. A document nobody could read any more
-- is kept in spoiled instead of being thrown away.
CREATE TABLE careers (
    account TEXT PRIMARY KEY,
    rev INTEGER NOT NULL DEFAULT 0,
    doc TEXT NOT NULL DEFAULT '',
    spoiled TEXT NOT NULL DEFAULT ''
);
