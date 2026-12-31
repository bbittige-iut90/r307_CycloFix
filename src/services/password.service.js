const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

// Faux hash généré une fois au démarrage pour garder un temps constant au login
const dummyHashPromise = bcrypt.hash('FauxMotDePasse123', SALT_ROUNDS);

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 10) {
    return 'Le mot de passe doit contenir au moins 10 caractères.';
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return 'Le mot de passe est trop long (72 caractères maximum, les accents comptent double).';
  }
  if (!/\d/.test(password)) {
    return 'Le mot de passe doit contenir au moins un chiffre.';
  }
  return null;
}

async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

async function verifyPassword(hash, plainPassword) {
  try {
    return await bcrypt.compare(plainPassword, hash);
  } catch {
    return false;
  }
}

async function verifyDummy(plainPassword) {
  const dummyHash = await dummyHashPromise;
  await verifyPassword(dummyHash, plainPassword);
  return false;
}

module.exports = {
  validatePassword,
  hashPassword,
  verifyPassword,
  verifyDummy,
};