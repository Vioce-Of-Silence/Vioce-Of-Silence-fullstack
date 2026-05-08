// =============================================================================
// Voice of Silence — MongoDB Initialisation Script
// Executed automatically by the official mongo Docker image on first startup
// when placed in /docker-entrypoint-initdb.d/
//
// What it does:
//   1. Creates the application database  (voice-of-silence)
//   2. Creates a least-privilege app user with read/write access to that DB
//   3. Creates initial indexes (Mongo also creates them via Mongoose, but
//      having them here ensures they exist before the app connects for the
//      first time in a fresh Docker environment)
// =============================================================================

// The script runs as the root user defined by MONGO_INITDB_ROOT_* env-vars.
// Switch to the application database.
db = db.getSiblingDB('voice-of-silence');

// ── Create application user ───────────────────────────────────────────────────
// In a real deployment, replace the password with a strong secret and inject
// it via an environment variable or a Docker secret.
db.createUser({
  user: 'vos_app',
  pwd:  process.env.MONGO_APP_PASSWORD || 'vos_app_password_changeme',
  roles: [
    {
      role: 'readWrite',
      db:   'voice-of-silence',
    },
  ],
});

print('[mongo-init] Application user "vos_app" created for database "voice-of-silence".');

// ── Seed collections with indexes ─────────────────────────────────────────────
// Mongoose creates these automatically when the app starts, but pre-creating
// them here means the very first request after a cold Docker start is fast.

db.users.createIndex({ email: 1 }, { unique: true, name: 'email_unique' });
print('[mongo-init] Index created: users.email (unique)');

db.gesturedatas.createIndex(
  { user: 1, createdAt: -1 },
  { name: 'user_createdAt_desc' }
);
db.gesturedatas.createIndex(
  { isTrainingData: 1 },
  { name: 'isTrainingData' }
);
db.gesturedatas.createIndex(
  { predictedLetter: 1 },
  { name: 'predictedLetter' }
);
print('[mongo-init] Indexes created: gesturedatas');

db.chats.createIndex(
  { sender: 1, receiver: 1, createdAt: -1 },
  { name: 'sender_receiver_createdAt' }
);
db.chats.createIndex(
  { receiver: 1, isRead: 1 },
  { name: 'receiver_isRead' }
);
print('[mongo-init] Indexes created: chats');

db.videos.createIndex(
  { category: 1, difficulty: 1, isPublished: 1 },
  { name: 'category_difficulty_published' }
);
db.videos.createIndex({ tags: 1 }, { name: 'tags' });
print('[mongo-init] Indexes created: videos');

db.devices.createIndex(
  { deviceId: 1 },
  { unique: true, name: 'deviceId_unique' }
);
db.devices.createIndex(
  { user: 1, deviceId: 1 },
  { name: 'user_deviceId' }
);
print('[mongo-init] Indexes created: devices');

db.sessions.createIndex(
  { user: 1, startTime: -1 },
  { name: 'user_startTime_desc' }
);
db.sessions.createIndex({ status: 1 }, { name: 'status' });
print('[mongo-init] Indexes created: sessions');

print('[mongo-init] ✅  Database initialisation complete.');
