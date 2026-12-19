# FormaSchool - Plateforme de gestion de formations

Application web complète pour gérer les étudiants, formateurs, formations, inscriptions, notes, rôles et statistiques avec MongoDB.

## Technologies

- Frontend : Vue 3, TypeScript, Vite, Tailwind CSS
- Backend : Node.js, Express
- Base de données : MongoDB
- Authentification : session HTTP, cookie HttpOnly, jeton CSRF
- Sécurité : bcrypt, validateurs MongoDB, contrôle des rôles

## Architecture

- `Projet_School/` : application frontend Vue
- `backend/` : API Express et couche MongoDB
- `Projet_School/docs/mongo/modele.md` : modèle de données
- `docs/cahier-des-charges.md` : analyse fonctionnelle
- `docs/cas-utilisation.md` : cas d'utilisation
- `docs/rapport-technique.md` : rapport
- `docs/presentation-soutenance.md` : support de soutenance

## Prérequis

- Node.js 20 ou supérieur
- MongoDB 8 ou supérieur
- MongoDB Compass recommandé

## Installation

### 1. Backend

```powershell
cd C:\Users\MSI\Downloads\Projet_School1\backend
npm install
Copy-Item .env.example .env
```

Configurer dans `backend/.env` :

```env
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=edutrack
PORT=3000
```

Pour les transactions, utiliser un replica set et ajouter :

```env
MONGODB_URI=mongodb://127.0.0.1:27017/?replicaSet=rs0&directConnection=true
MONGODB_DB=school_db
```

Peupler les données :

```powershell
npm run seed
```

Démarrer l'API :

```powershell
npm start
```

Santé de l'API :

```text
http://127.0.0.1:3000/api/sante
```

### 2. Frontend

Dans un autre terminal :

```powershell
cd C:\Users\MSI\Downloads\Projet_School1\Projet_School
npm install
npm run dev -- --host 127.0.0.1
```

Ouvrir :

```text
http://127.0.0.1:5173/
```

## Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | admin@edutrack.local | Admin123! |
| Formateur | formateur@edutrack.local | Form123! |
| Étudiant | etudiant@edutrack.local | Etud123! |

Les autres comptes générés utilisent `Passe123!`.

## Tests

Depuis `backend/` :

```powershell
node scripts/test-data.js
node scripts/explain.js
node scripts/test-api.js
```

Depuis `Projet_School/` :

```powershell
npm run typecheck
npm run build
```

## MongoDB Compass

Connexion locale :

```text
mongodb://127.0.0.1:27017
```

Base : `edutrack`

Collections : `utilisateurs`, `etudiants`, `formateurs`, `formations`, `inscriptions`, `sessions`.
