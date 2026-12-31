# CycloFix

## Prérequis
- **Node.js** (version 18+) et **npm**
- **PostgreSQL** (installé et démarré)
  
## Lancement
1.  `npm install` pour installer les dépendances
2.  créer la base de données "cyclofix" avec PostgreSQL (depuis le terminal ou l'application pgadmin)
    - `createdb cyclofix` depuis le terminal
    - `Servers -> postgre -> databases => clique droit -> create -> database` depuis pgadmin
3. copier le fichier .env.exemple, renommez le .env et renseignez les valeurs locales
- PORT : port d'écoute du serveur (par défaut 3000)
- NODE_ENV : development en local (production active trust proxy et le cookie secure)
- DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME : paramètres de connexion PostgreSQL (ou DATABASE_URL en remplacement)
- SESSION_SECRET : secret servant à signer le cookie de session
- COUNTER_API_KEY : clé secrète exigée dans X-API-Key pour /api/staff/reset-code
4. `npm run dbinit` pour lancer le script des tables (exécute `scripts/init-db.js`, tables de `db/schema.sql`)
5. `npm run seed` pour remplir la table users avec quatre clients
6. `npm run dev` pour démarrer le serveur

### Comptes d'exemple
| Prénom | Nom | Email | Mot de passe |
| --- | --- | --- | --- |
| Jean | Dupont | `jeandupont@test.fr` | `motdepasse1` |
| Jéanne | Dûpont | `jeannedupont@test.fr` | `motdepasse2` |
| Dam | Lug | `damlug@test.fr` | `motdepasse3` |
| Jaja | Bouju | `jajabouju@test.fr` | `motdepasse4` |

## Adresses
**Site client :** `http://localhost:3000`

**Documentation API (Swagger) :** `http://localhost:3000/api-docs`

## Comment se connecter
### Client
1. Créer un compte sur **/signup** (connexion automatique vers **/account**)
2. Se connecter sur **/login** avec un des comptes d'exemple ou un compte créé. Email insensible à la casse
3. Consulter son espace client sur **/account** (prénom, nom, email, date d'inscription)
4. Changer son mot de passe sur **/account/password** : nécessite le mot de passe actuel et un nouveau mot de passe différent. Les autres appareils connectés sont immédiatement déconnectés
5. Se déconnecter avec le bouton **Se déconnecter** dans la barre de navigation

### Staff (mot de passe oublié)
1. Le client clique sur **Mot de passe oublié ?** (**/forgot-password**) et saisit son email. Un message neutre s'affiche que l'email existe ou non
2. Le client appelle l'atelier. Le staff récupère le code actif via la route staff (depuis **/api-docs**) en fournissant la clé API définie dans `.env`
3. le staff lit le code à 6 chiffres au client
4. Le client se rend sur **/reset-password**, saisit son email, le code à 6 chiffres et son nouveau mot de passe (deux fois)
5. Une fois validé, le code est invalidé, toutes les sessions actives sont fermées et le client doit se reconnecter manuellement avec son nouveau mot de passe

## Organisation du code
```text
cyclofix/
├── db/schema.sql             
├── public/css/style.css      
├── scripts/
│   ├── init-db.js            # npm run dbinit
│   └── seed.js               # npm run seed
└── src/
    ├── app.js                
    ├── config/env.js         
    ├── controllers/          
    ├── db/db.js              
    ├── docs/                 
    ├── middlewares/          
    ├── routes/               
    ├── services/             
    └── views/               
```
Pour ajouter une nouvelle fonctionnalité : 
- ajouter la table dans `db/schema.sql`
- créer les fichiers correspondants dans `src/controllers/`, `src/routes/` et `src/views/`, protéger les routes privées avec `requireAuth` (et `noStore`)
- mettre un champ `_csrf` dans chaque formulaire `POST`, puis brancher le routeur dans `src/app.js` après `csrfProtection`.

## Choix
### Nom et prenoms
- sans regex (O'Brien accepté par exemple)
- obligatoires
- 100 caractères max 

### Mots de passe
- Minimum 10 caractères dont 1 chiffre
- Maximum 72 octets UTF-8
- Nouveau mot de passe différent de l'actuel
- Les autres sessions supprimées, session courante régénérée

### Sessions
- Stockage dans PostgreSQL
- Durée absolue de 2 heures
- Cookies configurés avec **HtppOnly** et **SameSite=Lax**

### Mot de passe oublié
- Email demandé avec le code à 6 chiffres sur **/reset-password** 
- **5 essais maximum** avant blocage du code, **expiration après 15 minutes**, invalidation dès utilisation ou génération d'un nouveau code
- Après réinitialisation : toutes les sessions sont fermées et l'utilisateur repasse par **/login**
- Message neutre identique sur **/forgot-password** que l'email soit inscrit ou non

### Sécurité web
- **/login** avec temps constant (verifyDummy)
- CSRF (**_csrf**) sur tous les formulaires HTML `POST` au lieu de bearer, car l'authentification repose sur des cookies de session envoyés automatiquement par le navigateur
- Clé API comparée en temps constant sur la route **/api/staff/reset-code**, exclue du CSRF puisqu'elle n'utilise pas de cookies de session.
- **Anti-bruteforce**  sur la connexion, l'inscription et le mot de passe oublié.
- Empêcher le retour arrière d'afficher des données de compte après déconnexion.
