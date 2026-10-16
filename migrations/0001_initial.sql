CREATE TABLE IF NOT EXISTS rooms (
 id TEXT PRIMARY KEY,
 admin_hash TEXT NOT NULL,
 view_key TEXT NOT NULL,
 upload_key TEXT NOT NULL,
 created INTEGER NOT NULL,
 expires INTEGER NOT NULL,
 title TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS rooms_expiry ON rooms(expires);
CREATE TABLE IF NOT EXISTS fish (
 id TEXT PRIMARY KEY,
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 facing TEXT NOT NULL,
 image TEXT NOT NULL,
 created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS fish_room ON fish(room_id,created);
