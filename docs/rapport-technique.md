# Rapport technique - FormaSchool

## Page de garde

- Projet : plateforme de gestion de formations
- Technologies : MongoDB, Node.js, Express, Vue.js, TypeScript
- Document : rapport technique

<div style="page-break-after: always;"></div>

## 1. Présentation du projet

FormaSchool permet à une école de gérer ses utilisateurs, étudiants, formateurs, formations, inscriptions et notes. Trois rôles sont pris en charge : administrateur, formateur et étudiant.

## 2. Analyse des besoins

Le besoin comprend l'administration centrale des données, l'accès personnalisé aux informations selon le rôle, les règles de capacité et de doublon, les statistiques et une sécurité adaptée à une application web.

## 3. Cahier des charges

Le cahier des charges définit les fonctionnalités obligatoires, les acteurs, les règles de gestion, les contraintes techniques et les livrables. Il est disponible dans `docs/cahier-des-charges.md`.

<div style="page-break-after: always;"></div>

## 4. Architecture

```text
Navigateur
   |
   | HTTP /api
   v
Vue.js + Vite
   |
   | Proxy local
   v
Express + routes API
   |
   v
Repositories Node.js
   |
   v
MongoDB
```

- Vue.js affiche les écrans et appelle l'API.
- Express centralise les routes et autorisations.
- Les repositories isolent les opérations MongoDB.
- MongoDB conserve les collections métier et les sessions.

## 5. Choix techniques

Vue.js permet une interface réactive. Express fournit une API légère. Le pilote MongoDB officiel donne accès aux ObjectId, sessions, transactions et agrégations. bcrypt chiffre les mots de passe. Les sessions MongoDB évitent d'exposer un JWT côté navigateur.

<div style="page-break-after: always;"></div>

## 6. Modélisation MongoDB

Le modèle utilise des références ObjectId entre collections. Chaque document reste lisible et indépendant. Cette solution évite d'insérer des listes de données obsolètes dans chaque document.

Les relations principales sont :

- utilisateurs vers étudiants ou formateurs ;
- étudiants vers inscriptions ;
- formations vers inscriptions ;
- formateurs vers formations.

Le modèle détaillé est disponible dans `Projet_School/docs/mongo/modele.md`.

## 7. Validateurs et contraintes

Les collections utilisent des validateurs JSON Schema. Les validations couvrent les champs obligatoires, niveaux, statuts, notes, dates et références. Les emails sont normalisés. Les repositories ajoutent les règles métier non couvertes directement par MongoDB.

## 8. Peuplement

Le script `backend/scripts/seed.js` produit automatiquement 120 étudiants, 20 formateurs, 35 formations, environ 300 inscriptions et 142 comptes. Les données sont déterministes grâce à une graine aléatoire.

<div style="page-break-after: always;"></div>

## 9. CRUD

Les repositories utilisent les opérations exigées :

- `find`
- `findOne`
- `insertOne`
- `updateOne`
- `updateMany`
- `deleteOne`
- `deleteMany`

Les filtres utilisent les expressions `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$and`, `$or` et les expressions régulières échappées.

## 10. Relations métier

Une inscription référence un étudiant et une formation. Le champ `nbInscrits` conserve le nombre d'inscriptions actives. Les transactions mettent à jour l'inscription et le compteur ensemble lorsque MongoDB utilise un replica set.

Une compatibilité standalone est prévue pour permettre le développement sur une instance locale sans replica set.

<div style="page-break-after: always;"></div>

## 11. Pipelines d'agrégation

Le tableau de bord utilise des agrégations avec :

- `$match`
- `$group`
- `$project`
- `$sort`
- `$limit`
- `$lookup`
- `$unwind`

Les statistiques produisent les totaux, catégories, prix moyen, note moyenne, tops et évolution mensuelle.

## 12. Index

Les index couvrent les emails uniques, les catégories, les prix, la recherche textuelle, les formations et les couples étudiant/formation.

L'index composé unique sur `etudiantId + formationId` renforce la règle anti-doublon.

## 13. Performances

Le script `backend/scripts/explain.js` compare une recherche avant/après index. Dans le test réalisé :

- avant index : `COLLSCAN`, 10 000 documents examinés ;
- après index : `IXSCAN`, 1 document examiné.

La mesure confirme l'effet positif de l'index sur une recherche ciblée.

<div style="page-break-after: always;"></div>

## 14. Authentification

Les mots de passe sont hachés avec bcrypt. Après connexion, le backend crée une session dans MongoDB, enregistre un utilisateur actif et retourne un jeton CSRF au frontend. Le secret de session est stocké sous forme hashée dans un cookie HttpOnly.

Les routes protégées vérifient :

- le cookie ;
- l'expiration ;
- l'utilisateur actif ;
- le profil ;
- le rôle ;
- le jeton CSRF pour les mutations.

## 15. Autorisations

- Administrateur : toutes les données et statistiques.
- Formateur : uniquement ses formations et les inscrits autorisés.
- Étudiant : uniquement ses inscriptions et notes.

Les protections sont réalisées côté backend et doublées par les routes protégées du frontend.

## 16. Sécurité

- bcrypt pour les mots de passe ;
- cookies HttpOnly ;
- SameSite Lax ;
- jeton CSRF ;
- validation des entrées ;
- expressions régulières échappées ;
- absence d'exposition des mots de passe ;
- limites de taille des filtres ;
- contrôle des références ObjectId ;
- erreurs métier non révélant les détails internes ;
- clé CSRF exigée sur les mutations.

En production, le cookie Secure doit être activé avec HTTPS et une limitation des tentatives de connexion doit être ajoutée.

<div style="page-break-after: always;"></div>

## 17. Interface

L'interface comprend la connexion, le menu rôle-dépendant, les tableaux, filtres, formulaires modaux, confirmations et graphiques. Elle est responsive grâce à Tailwind CSS.

Les écrans principaux sont :

- tableau de bord ;
- étudiants ;
- formateurs ;
- formations ;
- inscriptions ;
- comptes ;
- espace formateur ;
- espace étudiant.

## 18. Tests

La suite `test-data.js` vérifie le CRUD, les filtres, les doublons, les références, les notes, les transactions métier et les statistiques. `test-api.js` vérifie les routes HTTP, les trois rôles et la protection CSRF. `explain.js` mesure les performances.

Les validations frontend passent avec TypeScript et un build Vite complet.

## 19. Organisation Git

Le dépôt utilise une branche principale et plusieurs branches fonctionnelles fusionnées : modèle de données, couche MongoDB, API et intégration frontend.

Chaque changement doit être commité régulièrement avec un message descriptif. Les collaborateurs doivent utiliser des branches feature et des merges ou pull requests.

<div style="page-break-after: always;"></div>

## 20. Difficultés rencontrées

- Adapter les anciens statuts du frontend aux statuts MongoDB.
- Préserver les sessions et protéger les mutations avec CSRF.
- Gérer les transactions selon que MongoDB est standalone ou replica set.
- Charger les données adaptées à chaque rôle sans exposer des ressources interdites.
- Adapter les contrats d'identité MongoDB ObjectId vers les identifiants Vue.

## 21. Résultats

Le projet fournit une application complète avec base MongoDB, API Express, interface Vue, gestion des rôles, règles métier, statistiques, index, scripts de test et documentation.

## 22. Conclusion

Le socle répond aux objectifs fonctionnels et techniques principaux. Il reste possible d'ajouter HTTPS/production, limitation de connexion, tests navigateur automatisés, export CSV/PDF et notifications.
