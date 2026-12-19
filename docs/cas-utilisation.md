# Diagramme des cas d'utilisation

```mermaid
flowchart LR
  A[Administrateur] --> C[Se connecter]
  A --> U[Gérer les comptes]
  A --> E[Gérer les étudiants]
  A --> F[Gérer les formateurs]
  A --> O[Gérer les formations]
  A --> I[Gérer les inscriptions]
  A --> S[Consulter les statistiques]

  T[Formateur] --> C
  T --> MF[Consulter ses formations]
  T --> IE[Consulter les étudiants inscrits]
  T --> N[Attribuer ou modifier les notes]
  T --> MO[Consulter les moyennes]

  S1[Étudiant] --> C
  S1 --> R[Rechercher les formations]
  S1 --> IN[S'inscrire]
  S1 --> AN[Annuler une inscription]
  S1 --> MI[Consulter ses inscriptions]
  S1 --> NO[Consulter ses notes]
  S1 --> MA[Consulter sa moyenne]
```

## Cas principaux

### UC01 - Connexion

1. L'utilisateur saisit son email et mot de passe.
2. Le backend recherche le compte.
3. Le mot de passe est vérifié avec bcrypt.
4. Une session MongoDB est créée.
5. Le frontend reçoit l'utilisateur et le jeton CSRF.

### UC02 - Inscription

1. L'étudiant sélectionne une formation ouverte.
2. Le backend vérifie son profil actif.
3. Le backend vérifie les doublons et la capacité.
4. L'inscription est créée et le compteur est mis à jour.

### UC03 - Attribution d'une note

1. Le formateur sélectionne une de ses formations.
2. Le backend vérifie la responsabilité.
3. Le backend vérifie que l'inscription est évaluable.
4. La note est validée entre 0 et 20.
