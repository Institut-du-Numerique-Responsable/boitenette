// Catalogue des règles de Boîte Nette : données seules, aucune fonction.
// Tailles en octets (1 Mo = 1 000 000 octets). L'ordre des catégories fixe
// la priorité : un email compte dans la première catégorie qui le retient.
//
// Sens des critères, commun à tous les fournisseurs :
//   tailleMin        taille >= tailleMin
//   tailleMax        taille < tailleMax
//   ageMinJours      reçu depuis au moins ce nombre de jours
//   categorieGmail   catégorie attribuée par Gmail
//   expediteurs et motsObjet
//                    l'expéditeur contient l'un des expediteurs ET l'objet
//                    contient l'un des motsObjet, sans casse ni accent
//   sansPieceJointe  aucun fichier joint
//   fichierJoint     un fichier joint porte cette extension

export const CATALOGUE = {
  version: 1,
  seuilPoidsExact: 1_000_000,
  plafondParCategorie: 20_000,
  tranches: [
    { min: 0, max: 20_000, poidsEstime: 10_000 },
    { min: 20_000, max: 50_000, poidsEstime: 35_000 },
    { min: 50_000, max: 100_000, poidsEstime: 75_000 },
    { min: 100_000, max: 250_000, poidsEstime: 175_000 },
    { min: 250_000, max: 500_000, poidsEstime: 375_000 },
    { min: 500_000, max: 1_000_000, poidsEstime: 750_000 },
  ],
  categories: [
    { id: "volumineux", criteres: { tailleMin: 10_000_000, ageMinJours: 365 } },
    { id: "publicites", criteres: { categorieGmail: "promotions", ageMinJours: 365 } },
    { id: "reseaux", criteres: { categorieGmail: "social", ageMinJours: 180 } },
    {
      id: "livraisons",
      criteres: {
        expediteurs: [
          "colissimo", "chronopost", "laposte", "mondialrelay", "dpd", "dhl", "ups",
          "fedex", "gls", "relaiscolis", "amazon", "cdiscount", "vinted", "zalando",
        ],
        motsObjet: ["colis", "livraison", "livre", "expedie", "expedition", "suivi"],
        ageMinJours: 180,
        sansPieceJointe: true,
      },
    },
    { id: "invitations", criteres: { fichierJoint: "ics", ageMinJours: 180 } },
  ],
};
