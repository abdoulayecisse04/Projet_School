export type Role = 'admin' | 'formateur' | 'etudiant';

export interface User {
  id: string;
  email: string;
  password: string;
  role: Role;
  nom: string;
  prenom: string;
  refId: string;
}

export interface Etudiant {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  niveau: 'Débutant' | 'Intermédiaire' | 'Avancé';
  statut: 'Actif' | 'Suspendu' | 'Diplômé';
  createdAt: string;
}

export interface Formateur {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  specialite: string;
  statut: 'Actif' | 'Inactif';
}

export interface Formation {
  id: string;
  titre: string;
  description: string;
  categorie: string;
  prix: number;
  dureeHeures: number;
  capaciteMax: number;
  formateurId: string;
  dateDebut: string;
  dateFin: string;
  statut: 'Ouverte' | 'Complète' | 'Terminée' | 'Annulée';
}

export interface Inscription {
  id: string;
  etudiantId: string;
  formationId: string;
  dateInscription: string;
  statut: 'Confirmée' | 'Annulée';
  note: number | null;
}

export interface Toast {
  id: number;
  kind: 'success' | 'error' | 'info';
  message: string;
}
