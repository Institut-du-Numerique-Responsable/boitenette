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
//
// poidsEstime sert au bilan du parcours sans connexion, quand la personne note
// elle-même un nombre d'emails. Pour un type défini par la taille, c'est le
// milieu de la tranche en proportion : 3 Mo entre 1 et 10 Mo, 16 Mo entre
// 10 Mo et 25 Mo, la limite courante d'un email avec ses pièces jointes.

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
    { id: "volumineux", poidsEstime: 16_000_000, criteres: { tailleMin: 10_000_000, ageMinJours: 365 } },
    { id: "publicites", criteres: { categorieGmail: "promotions", ageMinJours: 365 } },
    { id: "reseaux", criteres: { categorieGmail: "social", ageMinJours: 180 } },
    {
      id: "livraisons",
      criteres: {
        expediteurs: [
          "colissimo", "chronopost", "mondialrelay", "dpd", "dhl", "ups",
          "fedex", "gls", "relaiscolis", "amazon", "cdiscount", "vinted", "zalando",
        ],
        motsObjet: ["colis", "livraison", "livre", "expedie", "expedition", "suivi"],
        ageMinJours: 180,
        sansPieceJointe: true,
      },
    },
    { id: "invitations", criteres: { fichierJoint: "ics", ageMinJours: 180 } },
    // Codes à usage unique et demandes de confirmation d'adresse. Les mots
    // « code », « avis » et « sécurité » restent dehors : ils ramèneraient des
    // courriers administratifs.
    {
      id: "codes",
      criteres: {
        motsObjet: ["verification", "authentification", "otp", "confirmez"],
        ageMinJours: 180,
        sansPieceJointe: true,
      },
    },
    {
      id: "enquetes",
      criteres: {
        motsObjet: ["satisfaction", "enquete", "sondage", "notez"],
        ageMinJours: 180,
        sansPieceJointe: true,
      },
    },
    {
      id: "alertes",
      criteres: {
        expediteurs: [
          "indeed", "leboncoin", "seloger", "hellowork", "welcometothejungle",
          "apec", "francetravail", "jobteaser", "monster",
        ],
        motsObjet: ["alerte", "annonce", "annonces", "offre", "offres"],
        ageMinJours: 180,
      },
    },
    // En dernier : un email de 1 à 10 Mo déjà retenu plus haut y reste.
    {
      id: "lourds",
      poidsEstime: 3_000_000,
      criteres: { tailleMin: 1_000_000, tailleMax: 10_000_000, ageMinJours: 365 },
    },
  ],
};
