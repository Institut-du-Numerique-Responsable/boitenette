// Traduit les critères du catalogue en recherche Gmail (paramètre « q » de
// messages.list, même syntaxe que la barre de recherche de Gmail).
//
// Deux points restent à vérifier sur un vrai compte :
//   - « larger: » et « smaller: » comparent-ils au sens strict ? Un email dont la
//     taille tombe pile sur une borne peut manquer ou compter deux fois. Le moteur
//     dédoublonne par identifiant, l'écart porte donc sur un octet de taille.
//   - « older_than: » compte en jours pleins.

// Gardes appliquées à toute recherche. Gmail écarte déjà de lui-même les
// indésirables et la corbeille.
export const PROTECTIONS = "-is:starred -in:sent -in:drafts -in:chats has:nouserlabels";

const TERME = /^[\p{L}\p{N}._@-]+$/u;

function groupe(operateur, termes) {
  for (const terme of termes) {
    if (!TERME.test(terme)) throw new Error(`Terme de recherche invalide : ${terme}`);
  }
  return `${operateur}:(${termes.join(" OR ")})`;
}

const TRADUCTIONS = {
  categorieGmail: (valeur) => groupe("category", [valeur]).replace(/[()]/g, ""),
  tailleMin: (valeur) => (valeur > 0 ? `larger:${valeur}` : null),
  tailleMax: (valeur) => `smaller:${valeur}`,
  ageMinJours: (valeur) => `older_than:${valeur}d`,
  expediteurs: (valeur) => groupe("from", valeur),
  motsObjet: (valeur) => groupe("subject", valeur),
  sansPieceJointe: (valeur) => (valeur ? "-has:attachment" : null),
  fichierJoint: (valeur) => groupe("filename", [valeur]).replace(/[()]/g, ""),
};

// Les critères seuls, sans les protections.
export function construireCriteres(criteres) {
  for (const cle of Object.keys(criteres)) {
    if (!(cle in TRADUCTIONS)) throw new Error(`Critère inconnu : ${cle}`);
  }
  const morceaux = [];
  for (const [cle, traduire] of Object.entries(TRADUCTIONS)) {
    if (criteres[cle] === undefined) continue;
    const morceau = traduire(criteres[cle]);
    if (morceau) morceaux.push(morceau);
  }
  return morceaux.join(" ");
}

export function construireRequete(criteres) {
  return [construireCriteres(criteres), PROTECTIONS].filter(Boolean).join(" ");
}
