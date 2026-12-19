# Cahier des charges - FormaSchool

## 1. Présentation

FormaSchool est une plateforme de gestion des formations destinée à une école. Elle centralise les profils utilisateurs, les cursus, les inscriptions et les résultats.

## 2. Acteurs

| Acteur | Responsabilités |
|---|---|
| Administrateur | Gérer les comptes, profils, formations, inscriptions et consulter les statistiques |
| Formateur | Consulter ses formations, les étudiants inscrits et attribuer les notes |
| Étudiant | Rechercher les formations, s'inscrire, annuler et consulter ses résultats |

## 3. Exigences fonctionnelles

### Authentification

- Connexion et déconnexion
- Mot de passe haché avec bcrypt
- Session MongoDB
- Cookie HttpOnly
- Protection CSRF sur les mutations
- Accès privés selon le rôle

### Étudiants

- Création, consultation, modification, suppression
- Recherche et filtres
- Niveau : L1, L2, L3, M1, M2
- Statut : actif ou inactif
- Email unique

### Formateurs

- Création, consultation, modification, suppression
- Recherche et affichage des formations responsables
- Statut actif ou inactif
- Email unique

### Formations

- CRUD complet
- Recherche, filtres par catégorie/statut/formateur, filtres de prix/dates et tri
- Capacité maximale, dates, prix, durée et formateur responsable
- Statuts : ouverte, complète, terminée, archivée

### Inscriptions

- Inscription étudiant/formation
- Annulation selon les dates
- Historique des inscriptions
- Liste des étudiants d'une formation
- Attribution de note par le formateur responsable

### Tableau de bord

- Totaux
- Formations par catégorie
- Inscriptions par formation
- Prix moyen
- Note moyenne
- Top 5 des formations
- Top 5 des étudiants
- Évolution mensuelle
- Diagrammes Vue.js

## 4. Règles de gestion

- RG-01 : email étudiant unique
- RG-02 : email formateur unique
- RG-03 : un étudiant ne peut pas être inscrit deux fois activement à une même formation
- RG-04 : capacité maximale respectée
- RG-05 : note comprise entre 0 et 20
- RG-06 : l'étudiant ne consulte que ses propres données
- RG-07 : seul le formateur responsable peut noter
- RG-08 : seul l'administrateur supprime les données métier
- RG-09 : une suppression référencée est refusée
- RG-10 : toutes les entrées sont validées côté backend

## 5. Contraintes techniques

- MongoDB comme base principale
- Backend Express avec MongoDB Node.js Driver
- Frontend Vue.js responsive
- Schémas `$jsonSchema`
- Index, agrégations et scripts de mesure
- Validation, hachage, contrôle des rôles, gestion des erreurs

## 6. Livrables

- Code source complet
- Script de peuplement
- Compte rendu technique
- Diagramme des cas d'utilisation
- Documentation MongoDB
- Présentation de soutenance
- Dépôt Git multi-branches
