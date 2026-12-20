// Traduit les critères du catalogue en texte à coller dans la barre de
// recherche d'Outlook sur le web. Syntaxe vérifiée le 20 décembre 2026 sur un
// compte Microsoft 365 : « size> » et « size:min..max » en octets, « received< » avec une date
// AAAA-MM-JJ, « from:(a OR b) », « subject:(a OR b) », « hasattachments:no »
// et « attachmentnames: ». Outlook.com n'a pas été vérifié.
//
// Outlook n'a ni les catégories de Gmail ni l'ancienneté relative : des mots
// et des expéditeurs remplacent les premières, une date limite la seconde.

const JOUR = 86_400_000;

const TERME = /^[\p{L}\p{N}._@-]+$/u;

const CATEGORIES_GMAIL = {
  promotions: "(désabonner OR unsubscribe OR newsletter)",
  social: "from:(linkedin OR facebook OR instagram OR twitter OR tiktok OR snapchat OR pinterest)",
};

function groupe(operateur, termes) {
  for (const terme of termes) {
    if (!TERME.test(terme)) throw new Error(`Terme de recherche invalide : ${terme}`);
  }
  return `${operateur}:(${termes.join(" OR ")})`;
}

function dateLimite(maintenant, jours) {
  return new Date(maintenant - jours * JOUR).toISOString().slice(0, 10);
}

const TRADUCTIONS = {
  // Deux bornes écrites séparément s'ajoutent au lieu de se croiser : une
  // tranche s'écrit « size:min..max ».
  tailleMin: (valeur, maintenant, criteres) => {
    if (criteres.tailleMax !== undefined) return `size:${valeur}..${criteres.tailleMax}`;
    return valeur > 0 ? `size>${valeur}` : null;
  },
  tailleMax: (valeur, maintenant, criteres) => (criteres.tailleMin === undefined ? `size<${valeur}` : null),
  categorieGmail: (valeur) => {
    if (!(valeur in CATEGORIES_GMAIL)) throw new Error(`Catégorie sans équivalent : ${valeur}`);
    return CATEGORIES_GMAIL[valeur];
  },
  expediteurs: (valeur) => groupe("from", valeur),
  motsObjet: (valeur) => groupe("subject", valeur),
  sansPieceJointe: (valeur) => (valeur ? "hasattachments:no" : null),
  fichierJoint: (valeur) => groupe("attachmentnames", [`.${valeur}`]).replace(/[()]/g, ""),
  ageMinJours: (valeur, maintenant) => `received<${dateLimite(maintenant, valeur)}`,
};

export function rechercheOutlook(criteres, maintenant) {
  for (const cle of Object.keys(criteres)) {
    if (!(cle in TRADUCTIONS)) throw new Error(`Critère inconnu : ${cle}`);
  }
  const morceaux = [];
  for (const [cle, traduire] of Object.entries(TRADUCTIONS)) {
    if (criteres[cle] === undefined) continue;
    const morceau = traduire(criteres[cle], maintenant, criteres);
    if (morceau) morceaux.push(morceau);
  }
  return morceaux.join(" ");
}
