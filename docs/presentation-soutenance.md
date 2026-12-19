# Présentation de soutenance - FormaSchool

## Diapositive 1 - Titre

FormaSchool

Plateforme de gestion des formations

MongoDB, Node.js, Express, Vue.js

## Diapositive 2 - Contexte

- Besoin d'une gestion centralisée
- Étudiants
- Formateurs
- Formations
- Inscriptions
- Notes
- Statistiques

## Diapositive 3 - Objectifs

- Application complète
- Trois rôles
- Base MongoDB
- Sécurité
- Agrégations
- Index et performances
- Travail collaboratif Git

## Diapositive 4 - Architecture

Vue.js -> API Express -> Repositories -> MongoDB

Vite agit comme proxy `/api` vers le backend pendant le développement.

## Diapositive 5 - Modèle MongoDB

- utilisateurs
- etudiants
- formateurs
- formations
- inscriptions
- sessions

Relations par ObjectId. Références privilégiées pour éviter les documents trop lourds.

## Diapositive 6 - Rôles

- Administrateur : gestion complète
- Formateur : ses formations et ses notes
- Étudiant : ses formations, inscriptions et notes

## Diapositive 7 - Démonstration administrateur

- Connexion
- Tableau de bord
- Gestion des étudiants
- Gestion des formateurs
- Gestion des formations
- Gestion des inscriptions
- Gestion des comptes

## Diapositive 8 - Démonstration formateur

- Connexion
- Consultation des formations attribuées
- Liste des étudiants
- Attribution/modification des notes
- Moyennes

## Diapositive 9 - Démonstration étudiant

- Catalogue
- Recherche
- Inscription
- Annulation
- Notes
- Moyenne générale

## Diapositive 10 - Sécurité

- bcrypt
- cookie HttpOnly
- CSRF
- session MongoDB
- contrôle des rôles
- validateurs
- validations serveur
- absence d'exposition des mots de passe

## Diapositive 11 - Agrégations

- nombre d'inscriptions
- nombre de formations par catégorie
- prix moyen
- note moyenne
- top formations
- top étudiants
- évolution mensuelle

## Diapositive 12 - Index et performances

- Index emails uniques
- Index formations
- Index inscriptions
- Index composé
- Comparaison COLLSCAN / IXSCAN

## Diapositive 13 - Tests

- Tests CRUD
- Tests Data
- Tests HTTP
- Tests rôles et CSRF
- Type-check TypeScript
- Build Vite
- Mesure explain

## Diapositive 14 - Git

- Branches feature
- Pull requests/merges
- Commits réguliers
- Séparation backend/frontend/base Data

## Diapositive 15 - Difficultés et solutions

- Transactions standalone / replica set
- Statuts harmonisés
- Autorisations CSRF
- Adaptation frontend/backend
- Chargement des données par rôle

## Diapositive 16 - Conclusion

Application complète, sécurisée, documentée et testée.
