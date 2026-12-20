// Parcours sans connexion : Boîte Nette prépare les recherches, la personne
// supprime elle-même dans Gmail puis déclare ce qu'elle a supprimé.
// Fonctions pures, sans accès au réseau ni à la page.

import { PROTECTIONS, construireCriteres, construireRequete } from "./fournisseurs/requete-gmail.js";
import { rechercheOutlook } from "./fournisseurs/requete-outlook.js";

// Messageries proposées dans le guide. Gmail seul accepte une recherche dans
// l'adresse. Outlook comprend une recherche écrite, à copier puis coller dans
// sa barre de recherche (« syntaxe »). Pour les autres, l'outil ouvre la
// messagerie et donne des mots à chercher.
// Outlook.com (comptes personnels) et Microsoft 365 (comptes professionnels)
// sont deux services aux adresses distinctes.
export const MESSAGERIES = [
  { id: "gmail", nom: "Gmail", adresse: "https://mail.google.com/", syntaxe: "gmail" },
  { id: "outlook", nom: "Outlook.com, Hotmail ou Live", adresse: "https://outlook.live.com/mail/", syntaxe: "outlook" },
  { id: "o365", nom: "Outlook professionnel (Microsoft 365)", adresse: "https://outlook.office.com/mail/", syntaxe: "outlook" },
  { id: "yahoo", nom: "Yahoo Mail", adresse: "https://mail.yahoo.com/" },
  { id: "orange", nom: "Orange", adresse: "https://messagerie.orange.fr/" },
  { id: "free", nom: "Free", adresse: "https://webmail.free.fr/" },
  { id: "laposte", nom: "La Poste", adresse: "https://www.laposte.net/accueil" },
  { id: "sfr", nom: "SFR", adresse: "https://webmail.sfr.fr/" },
  { id: "icloud", nom: "iCloud", adresse: "https://www.icloud.com/mail" },
  { id: "proton", nom: "Proton Mail", adresse: "https://mail.proton.me/" },
  { id: "autre", nom: "Une autre messagerie", adresse: null },
];

// Poids moyen d'un email, en octets : l'hypothèse du calculateur du Digital
// Cleanup Day (75 Ko par email).
export const APPAREILS = ["ordinateur", "telephone"];

// Vrai quand la personne doit coller la recherche elle-même. Outlook ne sait
// pas ouvrir une recherche par un lien. Sur téléphone, le lien de Gmail ouvre
// l'application sans la recherche.
export function parCopie(messagerie, appareil) {
  if (messagerie.syntaxe === "outlook") return true;
  return messagerie.syntaxe === "gmail" && appareil === "telephone";
}

export const POIDS_MOYEN = 75_000;

const NOMBRE_MAX = 1_000_000;

// Le texte à saisir dans la barre de recherche de Gmail.
export function rechercheGmail(criteres) {
  return construireRequete(criteres);
}

// Gmail lit la recherche dans le fragment de l'adresse : elle ne part vers
// aucun serveur. « u/0 » désigne le premier compte ouvert dans le navigateur.
export function lienGmail(criteres) {
  return lienDeRecherche(rechercheGmail(criteres));
}

function lienDeRecherche(recherche) {
  return `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(recherche)}`;
}

// Plusieurs types en une seule recherche. Dans Gmail, des accolades réunissent
// des termes par « ou » ; les protections s'appliquent à l'ensemble.
export function rechercheGroupee(listeCriteres) {
  if (listeCriteres.length === 1) return rechercheGmail(listeCriteres[0]);
  const groupes = listeCriteres.map((criteres) => `(${construireCriteres(criteres)})`);
  return `{${groupes.join(" ")}} ${PROTECTIONS}`;
}

export function lienGmailGroupe(listeCriteres) {
  return lienDeRecherche(rechercheGroupee(listeCriteres));
}

// Le texte à coller dans la barre de recherche d'une messagerie qui comprend
// une recherche écrite ; null pour les autres.
export function rechercheTexte(messagerie, criteres, maintenant) {
  if (messagerie.syntaxe === "outlook") return rechercheOutlook(criteres, maintenant);
  if (messagerie.syntaxe === "gmail") return rechercheGmail(criteres);
  return null;
}

const UNITES = { Mo: 1_000_000, Go: 1_000_000_000 };

// Lit un espace occupé saisi à la main (« 12,4 » Go) et le rend en octets.
export function lireTaille(saisie, unite) {
  const texte = String(saisie).replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(texte)) return null;
  return Math.round(Number.parseFloat(texte) * (UNITES[unite] ?? UNITES.Go));
}

// Poids libéré d'après l'espace occupé affiché par la messagerie avant puis
// après le nettoyage ; null si une valeur manque ou si l'espace n'a pas baissé.
export function poidsMesure(mesure) {
  if (!mesure) return null;
  const avant = lireTaille(mesure.avant, mesure.unite);
  const apres = lireTaille(mesure.apres, mesure.unite);
  if (avant === null || apres === null || avant <= apres) return null;
  return avant - apres;
}

// Lit un nombre saisi à la main : espaces admis, partie entière seule.
export function lireNombre(saisie) {
  const valeur = Number.parseInt(String(saisie).replace(/\s/g, ""), 10);
  if (!Number.isFinite(valeur) || valeur < 0) return 0;
  return Math.min(valeur, NOMBRE_MAX);
}

// Bilan à partir des nombres déclarés : nombre × poids estimé du type, donné
// par le catalogue pour les types définis par la taille, poids moyen sinon.
export function bilanDeclare(catalogue, declare) {
  const categories = [];
  for (const categorie of catalogue.categories) {
    const nombre = lireNombre(declare[categorie.id] ?? 0);
    if (nombre === 0) continue;
    const poidsUnitaire = categorie.poidsEstime ?? POIDS_MOYEN;
    categories.push({ id: categorie.id, nombre, poids: nombre * poidsUnitaire });
  }
  // La recherche groupée mêle les types : elle compte au poids moyen.
  const groupe = lireNombre(declare.groupe ?? 0);
  if (groupe > 0) categories.push({ id: "groupe", nombre: groupe, poids: groupe * POIDS_MOYEN });
  return {
    categories,
    nombre: categories.reduce((somme, categorie) => somme + categorie.nombre, 0),
    poids: categories.reduce((somme, categorie) => somme + categorie.poids, 0),
  };
}
