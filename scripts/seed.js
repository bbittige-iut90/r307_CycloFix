const pool = require('../src/db/db');
const { hashPassword } = require('../src/services/password.service');

const DEMO = [
  { firstName: 'Jean', lastName: 'Dupont', email: 'jeandupont@test.fr', password: 'motdepasse1' },
  { firstName: 'Jéanne', lastName: 'Dûpont', email: 'jeannedupont@test.fr', password: 'motdepasse2' },
  { firstName: 'Dam', lastName: 'Lug', email: 'damlug@test.fr', password: 'motdepasse3' },
  { firstName: 'Jaja', lastName: 'Bouju', email: 'jajabouju@test.fr', password: 'motdepasse4' },
];

async function seed() {
  try {
    for (const user of DEMO) {
      const hash = await hashPassword(user.password);
      await pool.query(
        `INSERT INTO users (first_name, last_name, email, password_hash)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO NOTHING`,
        [user.firstName, user.lastName, user.email.trim().toLowerCase(), hash]
      );
    }
    console.log('Comptes créés (ou déjà présents).');
  } catch (err) {
    console.error('Erreur lors du remplissage des tables :', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seed();