import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new DatabaseSync(path.join(__dirname, 'cultural-chelyabinsk.db'));

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT DEFAULT 'user' CHECK (role IN ('user', 'moderator', 'admin')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS user_places (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    short_title TEXT NOT NULL,
    address TEXT NOT NULL,
    lat REAL NOT NULL,
    lon REAL NOT NULL,
    category TEXT NOT NULL,
    description_today TEXT,
    description_history TEXT,
    is_public INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    place_id TEXT NOT NULL,
    place_type TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, place_id, place_type)
  );

  CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token_hash TEXT UNIQUE NOT NULL,
    jti TEXT NOT NULL,
    user_agent TEXT,
    ip_address TEXT,
    expires_at DATETIME NOT NULL,
    revoked_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_user_places_user_id ON user_places(user_id);
  CREATE INDEX IF NOT EXISTS idx_user_places_public ON user_places(is_public);
  CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id);
  CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
  CREATE INDEX IF NOT EXISTS idx_refresh_tokens_hash ON refresh_tokens(token_hash);
`);

// Migration: role column for users (idempotent)
const userColumns = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
if (!userColumns.includes('role')) {
  db.exec("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user' CHECK (role IN ('user', 'moderator', 'admin'))");
}

// Migration: image columns for user places (idempotent)
const placeColumns = db.prepare('PRAGMA table_info(user_places)').all().map(c => c.name);
if (!placeColumns.includes('image_today')) {
  db.exec('ALTER TABLE user_places ADD COLUMN image_today TEXT');
}
if (!placeColumns.includes('image_history')) {
  db.exec('ALTER TABLE user_places ADD COLUMN image_history TEXT');
}

// Migration: moderation columns (idempotent)
if (!placeColumns.includes('status')) {
  db.exec("ALTER TABLE user_places ADD COLUMN status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected'))");
}
if (!placeColumns.includes('reject_reason')) {
  db.exec('ALTER TABLE user_places ADD COLUMN reject_reason TEXT');
}
if (!placeColumns.includes('moderated_at')) {
  db.exec('ALTER TABLE user_places ADD COLUMN moderated_at DATETIME');
}
db.exec('CREATE INDEX IF NOT EXISTS idx_user_places_status ON user_places(status)');

// Every new or edited place goes to the moderation queue before it shows on the map
export const statusForSubmission = () => 'pending';

// User operations
export const userDb = {
  create: (email, password, name, role = 'user') => {
    const stmt = db.prepare('INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)');
    return stmt.run(email, password, name, role);
  },

  findByEmail: (email) => {
    const stmt = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)');
    return stmt.get(email);
  },

  findById: (id) => {
    const stmt = db.prepare('SELECT id, email, name, role, created_at FROM users WHERE id = ?');
    return stmt.get(id);
  },

  countAdmins: () => {
    return db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").get().n;
  },

  deleteById: (id) => {
    return db.prepare('DELETE FROM users WHERE id = ?').run(id);
  },

  isModerator: (id) => {
    const stmt = db.prepare('SELECT role FROM users WHERE id = ?');
    const user = stmt.get(id);
    return !!(user && (user.role === 'moderator' || user.role === 'admin'));
  },

  isAdmin: (id) => {
    const stmt = db.prepare('SELECT role FROM users WHERE id = ?');
    const user = stmt.get(id);
    return !!(user && user.role === 'admin');
  }
};

// Refresh Token / Session operations (for JWT rotation & server-side revocation)
export const refreshTokenDb = {
  create: ({ userId, tokenHash, jti, userAgent, ipAddress, expiresAt }) => {
    return db.prepare(`
      INSERT INTO refresh_tokens (user_id, token_hash, jti, user_agent, ip_address, expires_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(userId, tokenHash, jti, userAgent || null, ipAddress || null, expiresAt);
  },

  findValidByHash: (tokenHash) => {
    return db.prepare(`
      SELECT * FROM refresh_tokens
      WHERE token_hash = ? AND revoked_at IS NULL AND datetime(expires_at) > datetime('now')
      LIMIT 1
    `).get(tokenHash);
  },

  revokeByHash: (tokenHash) => {
    return db.prepare(`
      UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP
      WHERE token_hash = ? AND revoked_at IS NULL
    `).run(tokenHash);
  },

  revokeAllForUser: (userId) => {
    return db.prepare(`
      UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP
      WHERE user_id = ? AND revoked_at IS NULL
    `).run(userId);
  },

  listActiveForUser: (userId) => {
    return db.prepare(`
      SELECT id, jti, user_agent, ip_address, created_at, expires_at
      FROM refresh_tokens
      WHERE user_id = ? AND revoked_at IS NULL AND datetime(expires_at) > datetime('now')
      ORDER BY created_at DESC
    `).all(userId);
  },

  countActiveForUser: (userId) => {
    return db.prepare(`
      SELECT COUNT(*) AS n FROM refresh_tokens
      WHERE user_id = ? AND revoked_at IS NULL AND datetime(expires_at) > datetime('now')
    `).get(userId).n;
  },

  countAllActive: () => {
    return db.prepare(`
      SELECT COUNT(*) AS n FROM refresh_tokens
      WHERE revoked_at IS NULL AND datetime(expires_at) > datetime('now')
    `).get().n;
  },

  pruneExpired: () => {
    return db.prepare(`
      DELETE FROM refresh_tokens
      WHERE datetime(expires_at) <= datetime('now') OR revoked_at IS NOT NULL
    `).run();
  }
};

// User places operations
export const userPlacesDb = {
  create: (userId, placeData) => {
    const stmt = db.prepare(`
      INSERT INTO user_places
      (user_id, title, short_title, address, lat, lon, category, description_today, description_history, is_public, image_today, image_history, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      userId,
      placeData.title,
      placeData.shortTitle,
      placeData.address,
      placeData.lat,
      placeData.lon,
      placeData.category,
      placeData.descriptionToday ?? null,
      placeData.descriptionHistory ?? null,
      placeData.isPublic ? 1 : 0,
      placeData.imageToday ?? null,
      placeData.imageHistory ?? null,
      placeData.status ?? statusForSubmission()
    );
  },

  update: (id, userId, placeData) => {
    const hasStatus = placeData.status !== undefined && placeData.status !== null;
    const hasRejectReason = placeData.rejectReason !== undefined;
    const stmt = db.prepare(`
      UPDATE user_places
      SET title = ?, short_title = ?, address = ?, lat = ?, lon = ?,
          category = ?, description_today = ?, description_history = ?,
          is_public = ?, image_today = COALESCE(?, image_today),
          image_history = COALESCE(?, image_history),
          status = COALESCE(?, status),
          reject_reason = CASE
            WHEN ? = 1 THEN ?
            WHEN ? IS NOT NULL AND ? != 'rejected' THEN NULL
            ELSE reject_reason
          END,
          moderated_at = CASE WHEN ? IS NOT NULL THEN CURRENT_TIMESTAMP ELSE moderated_at END,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `);
    return stmt.run(
      placeData.title,
      placeData.shortTitle,
      placeData.address,
      placeData.lat,
      placeData.lon,
      placeData.category,
      placeData.descriptionToday ?? null,
      placeData.descriptionHistory ?? null,
      placeData.isPublic ? 1 : 0,
      placeData.imageToday ?? null,
      placeData.imageHistory ?? null,
      hasStatus ? placeData.status : null,
      hasRejectReason ? 1 : 0,
      placeData.rejectReason ?? null,
      hasStatus ? placeData.status : null,
      hasStatus ? placeData.status : null,
      hasStatus ? placeData.status : null,
      id,
      userId
    );
  },

  // Moderation
  findByIdAny: (id) => {
    return db.prepare(`
      SELECT up.*, u.name AS author_name, u.email AS author_email
      FROM user_places up
      LEFT JOIN users u ON u.id = up.user_id
      WHERE up.id = ?
    `).get(id);
  },

  findAllForModeration: (status = null) => {
    if (status) {
      return db.prepare('SELECT * FROM user_places WHERE status = ? ORDER BY created_at DESC').all(status);
    }
    return db.prepare('SELECT * FROM user_places ORDER BY created_at DESC').all();
  },

  findPending: () => {
    return db.prepare(`
      SELECT up.*, u.name AS author_name, u.email AS author_email
      FROM user_places up
      LEFT JOIN users u ON u.id = up.user_id
      WHERE up.status = 'pending'
      ORDER BY up.created_at ASC
    `).all();
  },

  setStatus: (id, status, rejectReason = null) => {
    return db.prepare(`
      UPDATE user_places
      SET status = ?, reject_reason = ?, moderated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, status === 'rejected' ? rejectReason : null, id);
  },

  countPending: () => {
    return db.prepare("SELECT COUNT(*) AS n FROM user_places WHERE status = 'pending'").get().n;
  },

  delete: (id, userId) => {
    const stmt = db.prepare('DELETE FROM user_places WHERE id = ? AND user_id = ?');
    return stmt.run(id, userId);
  },

  findById: (id, userId = null) => {
    let stmt;
    if (userId) {
      stmt = db.prepare("SELECT * FROM user_places WHERE id = ? AND (user_id = ? OR (is_public = 1 AND status = 'approved'))");
      return stmt.get(id, userId);
    } else {
      stmt = db.prepare("SELECT * FROM user_places WHERE id = ? AND is_public = 1 AND status = 'approved'");
      return stmt.get(id);
    }
  },

  findByUser: (userId) => {
    const stmt = db.prepare('SELECT * FROM user_places WHERE user_id = ? ORDER BY created_at DESC');
    return stmt.all(userId);
  },

  findPublic: () => {
    const stmt = db.prepare("SELECT * FROM user_places WHERE is_public = 1 AND status = 'approved' ORDER BY created_at DESC");
    return stmt.all();
  },

  findAll: (userId = null) => {
    if (userId) {
      const stmt = db.prepare(`
        SELECT * FROM user_places
        WHERE status = 'approved' AND (user_id = ? OR is_public = 1)
        ORDER BY created_at DESC
      `);
      return stmt.all(userId);
    } else {
      return userPlacesDb.findPublic();
    }
  }
};

// Favorites operations
export const favoritesDb = {
  add: (userId, placeId, placeType) => {
    const stmt = db.prepare('INSERT OR IGNORE INTO favorites (user_id, place_id, place_type) VALUES (?, ?, ?)');
    return stmt.run(userId, placeId, placeType);
  },

  remove: (userId, placeId, placeType) => {
    const stmt = db.prepare('DELETE FROM favorites WHERE user_id = ? AND place_id = ? AND place_type = ?');
    return stmt.run(userId, placeId, placeType);
  },

  findByUser: (userId) => {
    const stmt = db.prepare('SELECT place_id, place_type FROM favorites WHERE user_id = ?');
    return stmt.all(userId);
  },

  isFavorite: (userId, placeId, placeType) => {
    const stmt = db.prepare('SELECT 1 FROM favorites WHERE user_id = ? AND place_id = ? AND place_type = ? LIMIT 1');
    return stmt.get(userId, placeId, placeType) !== undefined;
  }
};

export default db;
