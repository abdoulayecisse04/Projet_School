// Point d’entrée du serveur Express.
require('dotenv').config();
const express = require('express');
const { connect, getDb, close } = require('./config/db');

const app = express();
app.use(express.json());

// Route de test : vérifie que le serveur et la base répondent
app.get('/api/sante', async (req, res) => {
  const db = getDb();
  const [etudiants, formateurs, formations, inscriptions] = await Promise.all([
    db.collection('etudiants').countDocuments(),
    db.collection('formateurs').countDocuments(),
    db.collection('formations').countDocuments(),
    db.collection('inscriptions').countDocuments(),
  ]);
  res.json({ statut: 'ok', base: db.databaseName, etudiants, formateurs, formations, inscriptions });
});

// Routes métier utilisant les repositories Data.
app.use('/api', require('./routes/api'));

const PORT = process.env.PORT || 3000;

connect()
  .then(() => {
    app.listen(PORT, () => console.log(`Serveur démarré : http://localhost:${PORT}/api/sante`));
  })
  .catch((err) => {
    console.error('Impossible de se connecter à MongoDB :', err.message);
    process.exit(1);
  });

process.on('SIGINT', async () => {
  await close();
  process.exit(0);
});
