const crypto = require('crypto');
const pool = require('../db/db');
const env = require('../config/env');
const { hashPassword } = require('./password.service');
const { destroyAllUserSessions } = require('./session.service');
const { deliverResetCode } = require('./code-delivery.service');

const MAX_FAILED_ATTEMPTS = 5;

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function generateCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

async function requestCode(email) {
  const result = await pool.query(
    `INSERT INTO password_reset_codes (user_id, code, expires_at)
     SELECT id, $2, now() + make_interval(mins => $3)
     FROM users
     WHERE email = $1
     ON CONFLICT (user_id) DO UPDATE
     SET code = EXCLUDED.code,
         expires_at = EXCLUDED.expires_at,
         failed_attempts = 0,
         created_at = now()
     RETURNING code, expires_at`,
    [email, generateCode(), env.resetCodeTtlMinutes]
  );

  if (result.rowCount === 1) {
    await deliverResetCode(email, result.rows[0].code, result.rows[0].expires_at);
  }
}

async function findValidCode(email) {
  const result = await pool.query(
    `SELECT c.code, c.expires_at
     FROM password_reset_codes c
     JOIN users u ON u.id = c.user_id
     WHERE u.email = $1 AND c.expires_at > now()`,
    [email]
  );
  return result.rows[0] || null;
}

async function resetPassword(email, code, newPassword) {
  const passwordHash = await hashPassword(newPassword);

  const userId = await pool.withTransaction(async (client) => {
    const result = await client.query(
      `SELECT c.user_id, c.code, c.failed_attempts, c.expires_at > now() AS is_valid
       FROM password_reset_codes c
       JOIN users u ON u.id = c.user_id
       WHERE u.email = $1
       FOR UPDATE OF c`,
      [email]
    );
    const row = result.rows[0];

    if (!row || !row.is_valid) {
      return null;
    }

    if (row.code !== code) {
      if (row.failed_attempts + 1 >= MAX_FAILED_ATTEMPTS) {
        await client.query('DELETE FROM password_reset_codes WHERE user_id = $1', [row.user_id]);
      } else {
        await client.query(
          'UPDATE password_reset_codes SET failed_attempts = failed_attempts + 1 WHERE user_id = $1',
          [row.user_id]
        );
      }
      return null;
    }

    await client.query('DELETE FROM password_reset_codes WHERE user_id = $1', [row.user_id]);
    await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, row.user_id]);
    return row.user_id;
  });

  if (userId === null) {
    return false;
  }

  await destroyAllUserSessions(userId);
  return true;
}

module.exports = {
  normalizeEmail,
  requestCode,
  findValidCode,
  resetPassword,
};
