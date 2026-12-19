export type Role = 'admin' | 'formateur' | 'etudiant';

export interface User {
  id: string;
  email: string;
  password?: string;
  role: Role;
  nom: string;
  prenom: string;
  refId: string | null;
  actif?: boolean;
}

export interface Etudiant {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  niveau: 'L1' | 'L2' | 'L3' | 'M1' | 'M2';
  statut: 'actif' | 'inactif';
  createdAt: string;
}

export interface Formateur {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  specialite: string;
  statut: 'actif' | 'inactif';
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
  statut: 'ouverte' | 'complète' | 'terminée' | 'archivée';
}

export interface Inscription {
  id: string;
  etudiantId: string;
  formationId: string;
  dateInscription: string;
  statut: 'validée' | 'annulée' | 'terminée';
  note: number | null;
}

export interface Toast {
  id: number;
  kind: 'success' | 'error' | 'info';
  message: string;
}
