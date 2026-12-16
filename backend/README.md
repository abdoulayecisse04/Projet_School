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

