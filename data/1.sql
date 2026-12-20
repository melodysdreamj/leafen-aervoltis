-- Stable game-only callsigns, separate from Leafen account identifiers.
CREATE TABLE pilots (
    account TEXT PRIMARY KEY,
    callsign TEXT NOT NULL UNIQUE DEFAULT (upper(hex(randomblob(4))))
);
CREATE TABLE records (
    board INTEGER NOT NULL,
    callsign TEXT NOT NULL,
    score INTEGER NOT NULL,
    cleared INTEGER NOT NULL,
    ship INTEGER NOT NULL,
    primary_id INTEGER NOT NULL,
    support_id INTEGER NOT NULL,
    PRIMARY KEY (board, callsign)
);
CREATE INDEX scores_desc ON records (board, score DESC, callsign);
