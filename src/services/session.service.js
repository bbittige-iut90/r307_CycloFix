const pool = require('../db/db');

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
}

function destroyCurrentSession(req, res) {
  return new Promise((resolve, reject) => {
    req.session.destroy((err) => {
      res.clearCookie('connect.sid');
      if (err) return reject(err);
      resolve();
    });
  });
}

async function destroyAllUserSessions(userId, exceptSid = null) {
  const uid = String(userId);
  if (exceptSid) {
    await pool.query(
      `DELETE FROM "session" WHERE sess->>'userId' = $1 AND sid <> $2`,
      [uid, exceptSid]
    );
  } else {
    await pool.query(
      `DELETE FROM "session" WHERE sess->>'userId' = $1`,
      [uid]
    );
  }
}

module.exports = {
  regenerateSession,
  destroyCurrentSession,
  destroyAllUserSessions,
};