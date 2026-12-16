# EduTrack, backend

Serveur Node.js / Express relié à MongoDB.

## Ce qui est en place (étape 1)

| Fichier | Rôle |
|---|---|
| `src/config/db.js` | Connexion à MongoDB (adresse lue dans `.env`) |
| `src/config/schemas.js` | Validation `$jsonSchema` des 5 collections (notes 0-20, statuts, dateFin > dateDebut…) |
| `src/config/indexes.js` | Index de la section 6.4 (emails uniques, double inscription interdite…) |
| `scripts/seed.js` | Vide la base, crée collections + index, insère les données de démo |
| `src/server.js` | Démarre le serveur, route de test `/api/sante` |

## Installation

1. Installer MongoDB (ou utiliser Atlas), voir plus bas
2. Dans ce dossier :
   ```
   npm install
   ```
3. Copier `.env.example` en `.env` (le modifier seulement si vous utilisez Atlas)
4. Remplir la base :
   ```
   npm run seed
   ```
5. Lancer le serveur :
   ```
   npm run dev
   ```
6. Ouvrir http://localhost:3000/api/sante : les nombres d'étudiants, formateurs, etc. doivent s'afficher

## Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | admin@edutrack.local | Admin123! |
| Formateur | formateur@edutrack.local | Form123! |
| Étudiant | etudiant@edutrack.local | Etud123! |

Les autres comptes générés ont le mot de passe `Passe123!`.

## Données générées

120 étudiants, 20 formateurs, 35 formations (passées et à venir), 300 inscriptions, 142 comptes.
Les données sont identiques à chaque exécution. Le script vérifie les règles avant d'écrire :
emails uniques, pas de double inscription, capacité respectée, `nbInscrits` exact, notes entre 0 et 20.

- `npm run seed:gonfle` ajoute 10 000 étudiants pour les mesures `explain()` (section 6.5)
- `node scripts/seed.js --dry-run` génère et vérifie les données sans toucher à la base

## Couche Data MongoDB

- CRUD étudiants, formateurs, utilisateurs et formations.
- Recherches, filtres et tris.
- Transactions pour les inscriptions et annulations.
- Gestion des notes, agrégations et statistiques.
- Index et tests MongoDB.

Documentation : [Couche Data](docs/data-contracts.md)

### Tests

Les tests Data ont été exécutés avec succès.


## Routes API (connexion de la couche Data au frontend)

Depuis `backend/`, sur une base de démonstration locale déjà peuplée :

```bash
npm ci
export MONGODB_URI='mongodb://127.0.0.1:27017/?replicaSet=rs0&directConnection=true'
export MONGODB_DB=school_db
npm start
```

La route `GET /api/sante` vérifie la connexion. Les autres routes utilisent les repositories de `src/repositories` (voir [contrats Data](docs/data-contracts.md)). Les réponses sont en JSON. Le seed existant supprime sa base cible : ne pas le relancer sur une base contenant des données à conserver.

| Méthode et route (préfixe `/api`) | Accès |
|---|---|
| `POST /auth/login` | Public, JSON `{email, password}` |
| `GET /auth/me`, `POST /auth/logout` | Connecté |
| `GET /etudiants`, `GET /formateurs`, `GET /utilisateurs` et `GET /.../:id` | Admin |
| `GET /formations`, `GET /formations/:id` | Connecté (formateur : ses formations) |
| `POST /etudiants`, `/formateurs`, `/utilisateurs`, `/formations` | Admin |
| `PATCH` ou `PUT /.../:id`, `DELETE /.../:id` sur ces quatre ressources | Admin |
| `GET /formations/:id/inscrits` | Admin ou formateur responsable |
| `POST /formations/:id/inscriptions` | Étudiant connecté |
| `POST /inscriptions/:id/annuler` | Étudiant propriétaire |
| `PATCH /inscriptions/:id/note` | Formateur responsable, JSON `{note: 15}` |
| `GET /mes-inscriptions`, `GET /mes-notes` | Étudiant connecté |
| `GET /mes-formations` | Formateur connecté |
| `GET /formations/:id/moyenne` | Admin ou formateur responsable |
| `GET /etudiants/:id/moyenne`, `GET /dashboard` | Admin |

Les listes acceptent les filtres documentés dans les contrats Data (par exemple `GET /api/formations?categorie=Data&prixMax=500&sort=-prix`). Les identifiants sont des ObjectId sérialisés en chaînes JSON. Les créations de profils et de comptes sont distinctes : créer le profil, puis le compte associé avec son `profilId` et son mot de passe ; supprimer un compte avant un profil non référencé. Les dates, le statut et les références sont validés par les repositories. Les erreurs sont renvoyées avec un champ `erreur` (400, 401, 403, 404, 409 ou 500). Les suppressions et la déconnexion réussies renvoient 204.

### Intégration Vue.js

Configurer le proxy Vite dans le frontend, en conservant la configuration existante : `server: { proxy: { '/api': 'http://localhost:3000' } }`. Utiliser des URL relatives `/api/...` et ne pas activer un CORS permissif. La session est stockée dans une collection technique MongoDB `sessions` ; le cookie HttpOnly est envoyé automatiquement pour les requêtes de même origine. Le login et `/auth/me` renvoient `{user, csrfToken}`. Ajouter `X-CSRF-Token: csrfToken` aux POST/PATCH/PUT/DELETE après authentification. Exemple :

```js
const response = await fetch('/api/auth/login', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});
if (!response.ok) throw new Error('Connexion refusée');
const { user, csrfToken } = await response.json();
const liste = await fetch('/api/formations').then(r => {
  if (!r.ok) throw new Error('Chargement impossible');
  return r.json();
});
```

Pour le frontend, adapter les objets métier : `_id` → `id`, `dateCreation` → `createdAt`, `duree` → `dureeHeures`. Les statuts et niveaux de MongoDB sont ceux du modèle Backend (L1–M2, minuscules) ; adapter les formulaires et libellés, ne pas inventer une équivalence avec les anciens niveaux. Les mots de passe hachés ne sont jamais renvoyés. Le dashboard est réservé à l'administrateur ; les espaces personnels utilisent les routes `mes-*`.

### Vérification HTTP

Avec les variables d'environnement ci-dessus et les comptes de démonstration : `node scripts/test-api.js`. Ce test démarre un serveur temporaire sur un port libre, vérifie la santé, le login, les lectures et les refus d'accès des trois rôles, puis se déconnecte. Il ne repeuple pas la base ; seules les sessions et dates de connexion sont affectées. Les mutations métier sont testées par `node scripts/test-data.js` dans une autre base.

Cette API est prévue pour la démonstration locale. En production, HTTPS (cookie Secure), limitation des tentatives de connexion, gestion du déploiement et revue de sécurité restent nécessaires. Le raccordement des écrans Vue et la recette complète restent à faire avec l'équipe.
