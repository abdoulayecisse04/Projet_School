# Couche Data — contrats proposés au Backend

## Démarrage local

Depuis `backend/` après `npm ci` :

```bash
export MONGODB_URI='mongodb://127.0.0.1:27017/?replicaSet=rs0&directConnection=true'
export MONGODB_DB=school_db
npm run seed -- --dry-run
node scripts/init-data.js
node scripts/test-data.js
node scripts/explain.js
```

Le seed existant est destructif : le nouveau script init-data ne le lance que si la base locale school_db ne contient pas de documents ni d'objets particuliers. Ne pas exécuter simultanément avec le serveur ou d'autres écritures. Les scripts de test et explain utilisent chacun une base temporaire distincte, supprimée en fin de test. Utiliser uniquement sur le serveur de développement. Les variables exportées restent dans le terminal courant. L'application peut aussi lire son fichier `.env` local (ne jamais le committer).

## Contrats CommonJS

Appeler `await connect()` avant les repositories, puis importer `require('./repositories')` depuis `src/`. Les modules renvoient des documents MongoDB bruts (ObjectId, Date), ou un booléen pour remove, null pour un getById absent et une moyenne sans notes. Les erreurs de validation, conflit et absence ont un `code` (`VALIDATION`, `CONFLICT`, `NOT_FOUND`, `FORBIDDEN` ; 11000 pour doublons MongoDB). Le Backend convertit ces erreurs en réponses HTTP, valide les entrées, contrôle les rôles et dérive l'identité de la session.

| Module | Fonctions |
|---|---|
| etudiants / formateurs | list(filters={},sort), getById(id), create(data), update(id,data), remove(id) |
| utilisateurs | findUserByEmail(email), list(filters), getById(id), create(data), update(id,data), remove(id) |
| formations | list(filters={},sort), getById(id), create(data), update(id,data), remove(id), listByTrainer(formateurId,filters,sort) |
| inscriptions | inscrireAtomique(etudiantId,formationId), annulerAtomique(inscriptionId,etudiantId?), listByStudent(etudiantId,filters), listByFormation(formationId,filters), listByTrainer(formateurId), updateNote(inscriptionId,note,formateurId?) |
| statistiques | getDashboardStats(), getStudentAverage(etudiantId), getFormationAverage(formationId) |

Le Backend doit obligatoirement passer l'identité de session pour les opérations d'un étudiant ou d'un formateur. Les paramètres optionnels ne remplacent pas une autorisation (administrateur seulement si autorisé par le métier). Les listes et getById utilisateurs excluent le hash ; findUserByEmail le renvoie pour l'authentification interne uniquement, jamais dans une réponse HTTP. create/update utilisateurs attendent un mot de passe en clair reçu par le Backend, haché par le repository. Pas de modification du rôle/profil via update. Création et suppression d'un compte et de son profil sont des opérations distinctes ; le service Backend doit orchestrer le cycle de vie selon les règles de l'équipe.

Filtres : `q` ou `search`, `statut`, `email`, `niveau` (étudiants), `specialite` (formateurs), `categorie`, `formateurId`, `prixMin`, `prixMax`, `dateMin`, `dateMax` (formations), `role` et `actif` (utilisateurs). Les nombres doivent être convertis et validés par le Backend avant appel. Tri : ex. `'-prix'`, `'nom'` ou `{ prix: -1 }` selon champs autorisés.

## Compatibilité et règles proposées

Le code suit les validateurs réellement présents dans le Backend, et non les noms proposés dans A01 : `motDePasse` (hash), `actif` booléen, `nbInscrits`, niveaux L1/L2/L3/M1/M2, statuts minuscules. Le compteur inclut toutes les inscriptions non annulées, y compris terminées. Les inscriptions sont ouvertes avant la date de début ; annulation avant début, réactivation de l'ancienne inscription annulée. Les inscriptions et le compteur sont modifiés dans la même transaction, y compris la transition ouverte/complète. Les moyennes excluent les notes nulles et les inscriptions annulées. Les suppressions référencées sont refusées ; les vérifications de références ne constituent pas une garantie complète contre des créations concurrentes par du code extérieur. Les transitions métier plus complexes et l'actualisation automatique des statuts selon les dates restent à coordonner avec le Backend.

Le dashboard renvoie `totals`, `parCategorie`, `parFormation`, `prixMoyen`, `noteMoyenne`, `topFormations` (nombre d'inscriptions), `topEtudiants` (moyenne), `inscriptionsParMois`. Le Backend adaptera les noms à l'interface et convertira les dates/ObjectId. La correspondance exacte des niveaux/statuts du frontend doit être validée par l'équipe. Ne jamais exposer les hash.

## Validation

`test-data.js` : CRUD, validation, email unique, regex échappée, comptes liés, références, dernière place concurrente, annulation/réactivation, notes, statistiques. `explain.js` : mesures sur données de test, avant/après création d'index (hint après), opérations de masse, exemples d'opérateurs et pipeline de sept étapes. Les exemples sont à comparer à la liste précise des opérateurs imposés par le professeur (non fournie dans le plan de travail).
