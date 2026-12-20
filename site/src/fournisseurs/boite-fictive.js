// Boîte de démonstration : environ 9 000 emails inventés, toujours les mêmes
// pour une même graine. Aucun expéditeur ne désigne une personne réelle.

const JOUR = 86_400_000;

// Générateur pseudo-aléatoire mulberry32 : reproductible, contrairement à Math.random.
function creerHasard(graine) {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BOUTIQUES = ["Boutique Mirabelle", "Jardin des Lilas", "Maison Tournesol", "Atelier Cerise", "Comptoir Olive"];
const OFFRES = ["Vos offres de la semaine", "Derniers jours de soldes", "Nouveautés du mois", "-20 % sur votre panier", "Notre lettre d'information"];
const RESEAUX = ["Réseau Papillon", "Forum Hirondelle", "Club Coquelicot"];
const NOTIFICATIONS = ["Vous avez une nouvelle notification", "Quelqu'un a commenté votre publication", "3 nouvelles suggestions pour vous"];
const TRANSPORTEURS = ["Colissimo", "Chronopost", "Mondial Relay", "DPD", "DHL", "UPS", "GLS"];
const SUIVIS = ["Votre colis est en cours de livraison", "Votre colis a été livré", "Suivi de votre expédition", "Votre commande a été expédiée"];
const REUNIONS = ["Invitation : point d'équipe", "Invitation : réunion de chantier", "Invitation : assemblée générale", "Invitation : déjeuner"];
const SERVICES = ["Compte Pivoine", "Banque Noisette", "Portail Glycine"];
const CODES = ["Code de vérification", "Confirmez votre adresse", "Authentification en deux étapes"];
const ENQUETES = ["Enquête de satisfaction", "Notez votre dernière visite", "Sondage : deux minutes pour nous aider"];
const ANNONCES = ["Indeed", "Leboncoin", "SeLoger", "HelloWork"];
const ALERTES = ["Alerte : 12 nouvelles offres", "Nouvelles annonces pour votre recherche", "Votre alerte du jour"];
const PROCHES = ["Camille", "Dominique", "Sacha", "Claude", "Alix"];
const SUJETS = ["Photos des vacances", "Documents à signer", "Compte rendu", "Re: organisation du week-end", "Présentation"];

export function genererBoiteFictive({ maintenant, graine = 1 }) {
  const hasard = creerHasard(graine);
  const entre = (min, max) => Math.floor(min + hasard() * (max - min));
  const choisir = (liste) => liste[entre(0, liste.length)];
  const adresse = (nom) => `${nom.toLowerCase().replace(/[^a-z]/g, "")}@exemple.test`;
  const emails = [];

  function ajouter(champs) {
    emails.push({
      id: `demo-${emails.length + 1}`,
      categorieGmail: "primary",
      etoile: false,
      envoye: false,
      brouillon: false,
      libellePerso: false,
      indesirable: false,
      corbeille: false,
      fichiersJoints: [],
      ...champs,
    });
  }

  for (let i = 0; i < 4200; i += 1) {
    const boutique = choisir(BOUTIQUES);
    ajouter({
      expediteur: `${boutique} <${adresse(boutique)}>`,
      objet: choisir(OFFRES),
      date: maintenant - entre(30, 1500) * JOUR,
      // Quelques lettres très illustrées dépassent 1 Mo.
      taille: i % 70 === 0 ? entre(1_000_000, 4_000_000) : entre(15_000, 180_000),
      categorieGmail: "promotions",
    });
  }

  for (let i = 0; i < 1500; i += 1) {
    const reseau = choisir(RESEAUX);
    ajouter({
      expediteur: `${reseau} <${adresse(reseau)}>`,
      objet: choisir(NOTIFICATIONS),
      date: maintenant - entre(10, 900) * JOUR,
      taille: entre(8_000, 60_000),
      categorieGmail: "social",
    });
  }

  for (let i = 0; i < 900; i += 1) {
    const transporteur = choisir(TRANSPORTEURS);
    ajouter({
      expediteur: `${transporteur} <suivi@${transporteur.toLowerCase().replace(/[^a-z]/g, "")}.exemple.test>`,
      objet: choisir(SUIVIS),
      date: maintenant - entre(20, 1200) * JOUR,
      taille: entre(20_000, 90_000),
      categorieGmail: "updates",
      fichiersJoints: i % 10 === 0 ? ["facture.pdf"] : [],
    });
  }

  for (let i = 0; i < 450; i += 1) {
    const proche = choisir(PROCHES);
    ajouter({
      expediteur: `${proche} <${adresse(proche)}>`,
      objet: choisir(REUNIONS),
      date: maintenant - entre(5, 1000) * JOUR,
      taille: entre(20_000, 120_000),
      fichiersJoints: ["invite.ics"],
    });
  }

  for (let i = 0; i < 60; i += 1) {
    const proche = choisir(PROCHES);
    ajouter({
      expediteur: `${proche} <${adresse(proche)}>`,
      objet: choisir(SUJETS),
      date: maintenant - entre(100, 1500) * JOUR,
      taille: entre(10_000_000, 24_000_000),
      fichiersJoints: ["archive.zip"],
    });
  }

  for (let i = 0; i < 1700; i += 1) {
    const proche = choisir(PROCHES);
    ajouter({
      expediteur: `${proche} <${adresse(proche)}>`,
      objet: choisir(SUJETS),
      date: maintenant - entre(1, 1500) * JOUR,
      taille: entre(5_000, 3_000_000),
      fichiersJoints: i % 4 === 0 ? ["document.pdf"] : [],
    });
  }

  // Types ajoutés après coup, placés en fin de tirage : les emails précédents
  // gardent leur identifiant et leur taille.
  for (let i = 0; i < 100; i += 1) {
    const service = choisir(SERVICES);
    ajouter({
      expediteur: `${service} <${adresse(service)}>`,
      objet: choisir(CODES),
      date: maintenant - entre(1, 900) * JOUR,
      taille: entre(8_000, 40_000),
      categorieGmail: "updates",
    });
  }

  for (let i = 0; i < 100; i += 1) {
    const boutique = choisir(BOUTIQUES);
    ajouter({
      expediteur: `${boutique} <${adresse(boutique)}>`,
      objet: choisir(ENQUETES),
      date: maintenant - entre(1, 900) * JOUR,
      taille: entre(15_000, 80_000),
      categorieGmail: "updates",
    });
  }

  for (let i = 0; i < 150; i += 1) {
    const site = choisir(ANNONCES);
    ajouter({
      expediteur: `${site} <alertes@${site.toLowerCase()}.exemple.test>`,
      objet: choisir(ALERTES),
      date: maintenant - entre(1, 900) * JOUR,
      taille: entre(15_000, 90_000),
      categorieGmail: "updates",
    });
  }

  // Garde-fous : des emails que l'outil ne doit jamais proposer.
  const drapeaux = ["etoile", "envoye", "brouillon", "libellePerso", "indesirable", "corbeille"];
  emails.forEach((email, rang) => {
    if (rang % 23 === 0) email[drapeaux[(rang / 23) % drapeaux.length]] = true;
  });

  return emails;
}
