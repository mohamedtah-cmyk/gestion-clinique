export interface Utilisateur {
  id: number;
  nom: string;
  email: string;
  password: string;
  role: 'admin' | 'medecin' | 'patient';
}

export interface Medecin {
  id: number;
  userId: number;
  nom: string;
  specialite: string;
  telephone: string;
  horaireDebut?: string;
  horaireFin?: string;
}

export interface Patient {
  id: number;
  userId: number;
  nom: string;
  dateNaissance: string;
  telephone: string;
  groupeSanguin?: string;
  allergies?: string;
}

export interface RendezVous {
  id: number;
  patientId: number;
  medecinId: number;
  date: string;
  heure: string;
  statut: 'en_attente' | 'confirme' | 'annule' | 'termine';
  motif: string;
}

export interface Medicament {
  medicament: string;
  dosage: string;
  duree: string;
}

export interface Consultation {
  id: number;
  rdvId: number;
  diagnostic: string;
  notes?: string;
  ordonnance: Medicament[];
}