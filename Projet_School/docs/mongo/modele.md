# Modèle de données MongoDB

## Bases

- Base principale : `edutrack`
- Base de test temporaire : `school_test_*`
- Base de performance temporaire : `school_perf_*`

## Justification du modèle

MongoDB utilise des documents pour représenter les entités métier et des ObjectId de référence pour les relations entre collections. Cette approche évite la duplication des données personnelles tout en préservant l'historique des inscriptions.

Les informations du formateur sont aussi copiées dans `formations.formateur` pour certains documents afin d'accélérer les lectures, mais `formateurId` reste la référence officielle. Les mises à jour synchronisent ce champ avec les profils.

## Collections

### utilisateurs

| Champ | Type | Description |
|---|---|---|
| _id | ObjectId | Identifiant |
| email | String | Email normalisé |
| motDePasse | String | Hash bcrypt |
| role | String | `admin`, `formateur`, `etudiant` |
| profilId | ObjectId/null | Référence du profil |
| actif | Boolean | Compte actif |
| derniereConnexion | Date/null | Dernière connexion |

### etudiants

| Champ | Type | Description |
|---|---|---|
| _id | ObjectId | Identifiant |
| nom | String | Nom |
| prenom | String | Prénom |
| email | String | Email unique |
| niveau | String | L1, L2, L3, M1 ou M2 |
| statut | String | actif ou inactif |
| dateCreation | Date | Date de création |

### formateurs

| Champ | Type | Description |
|---|---|---|
| _id | ObjectId | Identifiant |
| nom | String | Nom |
| prenom | String | Prénom |
| email | String | Email unique |
| specialite | String | Spécialité |
| statut | String | actif ou inactif |

### formations

| Champ | Type | Description |
|---|---|---|
| _id | ObjectId | Identifiant |
| titre | String | Titre |
| description | String | Description |
| categorie | String | Catégorie |
| prix | Number | Prix |
| duree | Number | Durée en heures |
| capaciteMax | Number | Capacité |
| formateurId | ObjectId | Formateur responsable |
| formateur | Document | Nom/prénom copiés |
| dateDebut | Date | Date de début |
| dateFin | Date | Date de fin |
| statut | String | ouverte, complète, terminée ou archivée |
| nbInscrits | Number | Compteur actif |

### inscriptions

| Champ | Type | Description |
|---|---|---|
| _id | ObjectId | Identifiant |
| etudiantId | ObjectId | Référence étudiant |
| formationId | ObjectId | Référence formation |
| dateInscription | Date | Date d'inscription |
| statut | String | validée, annulée ou terminée |
| note | Number/null | Note de 0 à 20 |

### sessions

| Champ | Type | Description |
|---|---|---|
| _id | String | Hash SHA-256 du secret |
| userId | ObjectId | Utilisateur |
| csrfToken | String | Jeton CSRF |
| expiresAt | Date | Date d'expiration |

## Relations

- Formateur 1 - N Formations
- Étudiant 1 - N Inscriptions
- Formation 1 - N Inscriptions
- Utilisateur 1 - 0/1 profil

## Index

| Collection | Index | Fonction |
|---|---|---|
| utilisateurs | email unique | Empêcher les comptes dupliqués |
| etudiants | email unique | RG-01 |
| formateurs | email unique | RG-02 |
| formations | categorie | Recherche par catégorie |
| formations | categorie + prix | Filtre composé |
| formations | texte titre/description | Recherche |
| inscriptions | formationId | Lectures par formation |
| inscriptions | etudiantId + formationId unique | RG-03 |
