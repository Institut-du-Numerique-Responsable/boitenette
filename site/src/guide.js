// Parcours sans connexion : Boîte Nette prépare les recherches, la personne
// supprime elle-même dans Gmail puis déclare ce qu'elle a supprimé.
// Fonctions pures, sans accès au réseau ni à la page.

import { construireRequete } from "./fournisseurs/requete-gmail.js";

// Poids moyen d'un email, en octets : l'hypothèse du calculateur du Digital
// Cleanup Day (75 Ko par email).
export const POIDS_MOYEN = 75_000;

const NOMBRE_MAX = 1_000_000;

// Le texte à saisir dans la barre de recherche de Gmail.
export function rechercheGmail(criteres) {
  return construireRequete(criteres);
}

// Gmail lit la recherche dans le fragment de l'adresse : elle ne part vers
// aucun serveur. « u/0 » désigne le premier compte ouvert dans le navigateur.
export function lienGmail(criteres) {
  return `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(rechercheGmail(criteres))}`;
}

// Lit un nombre saisi à la main : espaces admis, partie entière seule.
export function lireNombre(saisie) {
  const valeur = Number.parseInt(String(saisie).replace(/\s/g, ""), 10);
  if (!Number.isFinite(valeur) || valeur < 0) return 0;
  return Math.min(valeur, NOMBRE_MAX);
}

// Bilan à partir des nombres déclarés. Un email volumineux compte pour le
// seuil de sa catégorie, donc pour un minimum ; les autres pour le poids moyen.
export function bilanDeclare(catalogue, declare) {
  const categories = [];
  for (const categorie of catalogue.categories) {
    const nombre = lireNombre(declare[categorie.id] ?? 0);
    if (nombre === 0) continue;
    const poidsUnitaire = Math.max(categorie.criteres.tailleMin ?? 0, POIDS_MOYEN);
    categories.push({ id: categorie.id, nombre, poids: nombre * poidsUnitaire });
  }
  return {
    categories,
    nombre: categories.reduce((somme, categorie) => somme + categorie.nombre, 0),
    poids: categories.reduce((somme, categorie) => somme + categorie.poids, 0),
  };
}
