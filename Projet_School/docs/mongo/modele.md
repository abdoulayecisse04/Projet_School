
# Modèle de données MongoDB — Projet School

## 1. Présentation

La base de données school_db est une base NoSQL orientée
documents utilisant MongoDB 8.0.

Elle assure le stockage et la gestion des données de la
plateforme de gestion des formations.

MongoDB est exécuté localement dans un conteneur Docker
avec un replica set à un seul membre nommé rs0, afin
de permettre les transactions multidocuments.

## 2. Architecture technique

- Base de données : MongoDB 8.0
- Nom de la base : school_db
- Conteneur : data-alumni-mongo
- Volume : data-alumni-mongo-data
- Replica set : rs0
- Port local : 27017
- Frontend : Vue.js, TypeScript, Vite et Tailwind CSS
- Backend prévu : Node.js et Express
- Pilote prévu : MongoDB Node.js Driver

## 3. Les collections

### 3.1. utilisateurs

Cette collection gère les comptes et les rôles.

| Champ | Type | Description |
|---|---|---|
| _id | ObjectId | Identifiant unique |
| email | String | Email de connexion |
| passwordHash | String | Mot de passe haché |
| role | String | admin, formateur ou etudiant |
| profilId | ObjectId ou Null | Référence vers un profil |
| statut | String | État du compte |

### 3.2. etudiants

Cette collection stocke les profils des étudiants.

| Champ | Type | Description |
|---|---|---|
| _id | ObjectId | Identifiant unique |
| nom | String | Nom |
| prenom | String | Prénom |
| email | String | Adresse email |
| niveau | String | Niveau de formation |
| statut | String | État de l'étudiant |
| dateCreation | Date | Date de création |

Niveaux autorisés :

- Débutant
- Intermédiaire
- Avancé

Statuts autorisés :

- Actif
- Suspendu
- Diplômé

### 3.3. formateurs

Cette collection stocke les profils des formateurs.

| Champ | Type | Description |
|---|---|---|
| _id | ObjectId | Identifiant unique |
| nom | String | Nom |
| prenom | String | Prénom |
| email | String | Adresse email |
| specialite | String | Domaine de spécialisation |
| statut | String | Actif ou Inactif |

### 3.4. formations

Cette collection contient le catalogue des formations.

| Champ | Type | Description |
|---|---|---|
| _id | ObjectId | Identifiant unique |
| titre | String | Titre de la formation |
| description | String | Description |
| categorie | String | Catégorie |
| prix | Number | Prix en euros |
| duree | Number | Durée en heures |
| capaciteMax | Number | Capacité maximale |
| formateurId | ObjectId | Référence vers un formateur |
| dateDebut | Date | Date de début |
| dateFin | Date | Date de fin |
| statut | String | État de la formation |
| nbInscritsActifs | Number | Nombre d'inscriptions confirmées |

Statuts autorisés :

- Ouverte
- Complète
- Terminée
- Annulée

### 3.5. inscriptions

Cette collection représente les inscriptions des
étudiants aux formations.

| Champ | Type | Description |
|---|---|---|
| _id | ObjectId | Identifiant unique |
| etudiantId | ObjectId | Référence vers un étudiant |
| formationId | ObjectId | Référence vers une formation |
| dateInscription | Date | Date de l'inscription |
| statut | String | Confirmée ou Annulée |
| note | Number ou Null | Note comprise entre 0 et 20 |

## 4. Relations et cardinalités

- Un formateur peut assurer plusieurs formations (1:N).
- Un étudiant peut avoir plusieurs inscriptions (1:N).
- Une formation peut avoir plusieurs inscriptions (1:N).
- Les étudiants et les formations possèdent une
  relation plusieurs-à-plusieurs (N:N).
- Un utilisateur étudiant ou formateur possède
  une référence vers son profil.
- Un administrateur peut avoir un profilId null.

Les relations utilisent des références de type ObjectId.

## 5. Contraintes d'intégrité

- Les emails doivent être normalisés.
- Les emails doivent être uniques dans leur collection.
- Les mots de passe doivent être hachés.
- Le prix d'une formation doit être positif ou nul.
- La durée et la capacité doivent être positives.
- La date de fin doit être postérieure à la date de début.
- Une note doit être comprise entre 0 et 20 ou être null.
- Une inscription doit référencer des documents existants.
- Le couple etudiantId et formationId doit être unique.
- Le nombre d'inscrits actifs ne doit pas dépasser
  la capacité maximale.

## 6. Règles de suppression proposées

- Refuser la suppression d'un étudiant référencé.
- Refuser la suppression d'un formateur référencé.
- Refuser la suppression d'une formation ayant
  des inscriptions.
- Privilégier la désactivation ou l'annulation
  lorsque la conservation de l'historique est nécessaire.

## 7. Transactions

Le replica set rs0 permet d'utiliser les transactions
multidocuments.

La création et l'annulation d'une inscription doivent
être réalisées dans une transaction qui met également
à jour le compteur nbInscritsActifs.

En cas d'erreur, les modifications sont annulées afin
de conserver la cohérence des données.

## 8. Volume de données prévu

- 100 étudiants
- 20 formateurs
- 30 formations
- 200 inscriptions
- Comptes de démonstration pour les trois rôles

## 9. Compatibilité avec le frontend

Le backend devra adapter les données MongoDB au format
attendu par le frontend Vue.js.

| MongoDB | Frontend |
|---|---|
| _id | id |
| profilId | refId |
| dateCreation | createdAt |
| duree | dureeHeures |
| ObjectId | String |
| Date BSON | Date sous forme de chaîne |

Le champ passwordHash ne doit jamais être transmis
au frontend.

Les identités et les informations de profil sont
récupérées par le backend après authentification.

## 10. Points à valider avec l'équipe

- Statuts autorisés des comptes utilisateurs.
- Organisation définitive des fichiers backend.
- Contrats entre les repositories et le backend.
- Règles métier de suppression et d'annulation.

