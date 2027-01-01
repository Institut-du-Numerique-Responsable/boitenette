// Catalogue des règles de Boîte Nette : données seules, aucune fonction.
// Tailles en octets (1 Mo = 1 000 000 octets). Les catégories s'affichent dans
// cet ordre.
//
// Sens des critères, commun à toutes les messageries :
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
// poidsEstime sert au bilan, quand la personne note
// elle-même un nombre d'emails. Pour un type défini par la taille, c'est le
// milieu de la tranche en proportion : 3 Mo entre 1 et 10 Mo, 16 Mo entre
// 10 Mo et 25 Mo, la limite courante d'un email avec ses pièces jointes.

export const CATALOGUE = {
  version: 1,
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
    // En dernier : un email de 1 à 10 Mo déjà supprimé plus haut n'y revient pas.
    {
      id: "lourds",
      poidsEstime: 3_000_000,
      criteres: { tailleMin: 1_000_000, tailleMax: 10_000_000, ageMinJours: 365 },
    },
  ],
};
