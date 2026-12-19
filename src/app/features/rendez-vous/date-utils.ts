/** Utilitaires de dates en heure LOCALE (toISOString() donnerait l'heure UTC). */

const deuxChiffres = (n: number) => String(n).padStart(2, '0');

/** "AAAA-MM-JJ" en heure locale. */
export const dateLocale = (d: Date) =>
  `${d.getFullYear()}-${deuxChiffres(d.getMonth() + 1)}-${deuxChiffres(d.getDate())}`;

/** "HH:MM" en heure locale. */
export const heureLocale = (d: Date) => `${deuxChiffres(d.getHours())}:${deuxChiffres(d.getMinutes())}`;

/** Clé triable "AAAA-MM-JJ HH:MM" pour l'instant présent. */
export const maintenantCle = () => {
  const d = new Date();
  return `${dateLocale(d)} ${heureLocale(d)}`;
};

/** Convertit "AAAA-MM-JJ" en Date locale (minuit), sans décalage UTC. */
export function versDate(iso: string): Date {
  const [a, m, j] = iso.split('-').map(Number);
  return new Date(a, m - 1, j);
}

const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fmtLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtLongAnnee = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtCourt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtCourtAnnee = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtNaissance = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

const anneeCourante = (d: Date) => d.getFullYear() === new Date().getFullYear();

/** "Samedi 19 décembre" (l'année est ajoutée si ce n'est pas l'année en cours). */
export const dateLongue = (iso: string) => {
  const d = versDate(iso);
  return majuscule((anneeCourante(d) ? fmtLong : fmtLongAnnee).format(d));
};

/** "sam. 19 déc." ou "12 janv. 2027" hors de l'année en cours. */
export const dateCourte = (iso: string) => {
  const d = versDate(iso);
  return (anneeCourante(d) ? fmtCourt : fmtCourtAnnee).format(d);
};

/** "12 mai 1998" */
export const dateNaissance = (iso: string) => fmtNaissance.format(versDate(iso));

/** Âge en années à partir d'une date "AAAA-MM-JJ". */
export function calculerAge(dateNaissance: string): number {
  const naissance = new Date(dateNaissance);
  const auj = new Date();
  let age = auj.getFullYear() - naissance.getFullYear();
  const m = auj.getMonth() - naissance.getMonth();
  if (m < 0 || (m === 0 && auj.getDate() < naissance.getDate())) age--;
  return age;
}
