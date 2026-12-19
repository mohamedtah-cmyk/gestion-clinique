import { Patient } from '../../core/models/models';

/** Vrai si le champ allergies signale réellement une allergie (pas "Aucune", "-", vide...). */
export function aUneAllergie(p: Patient): boolean {
  const a = p.allergies?.trim() ?? '';
  return a !== '' && !/^(aucune?|non|néant|rien|-)$/i.test(a);
}
