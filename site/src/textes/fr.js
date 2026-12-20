// Tous les textes affichés par Boîte Nette, en français.
// L'interface ne contient aucun texte : elle lit ce fichier.

export const TEXTES = {
  accueil: {
    titre: "Allégez votre messagerie",
    chapeau: "Boîte Nette repère les emails inutiles de votre boîte, vous laisse choisir, puis met à la corbeille ce que vous avez coché.",
    titreInutile: "Ce que l'outil appelle un email inutile",
    inutile: "Un email qui a fini de servir : son moment est passé, et vous n'aurez plus à le retrouver. L'outil en reconnaît cinq types.",
    types: [
      ["Les publicités et lettres d'information", "reçues il y a plus d'un an."],
      ["Les notifications de réseaux sociaux", "reçues il y a plus de six mois."],
      ["Les avis de livraison", "(colis expédié, en cours, livré) reçus il y a plus de six mois, sans pièce jointe."],
      ["Les invitations d'agenda", "reçues il y a plus de six mois : l'événement a eu lieu."],
      ["Les emails de plus de 10 Mo", "reçus il y a plus d'un an. Une pièce jointe explique presque toujours ce poids."],
    ],
    jamais: "L'outil ne propose jamais un email marqué d'une étoile, envoyé par vous, en brouillon ou rangé sous un libellé.",
    titreChoix: "Vous décidez, type par type",
    choix: [
      "L'outil ne sait pas ce qui compte pour vous : il propose, vous décidez. L'analyse affiche chaque type avec son nombre d'emails et son poids, et aucune case n'est cochée d'avance.",
      "Vous cochez les types à nettoyer et vous laissez les autres. Vous pouvez ouvrir la liste d'un type, la parcourir et garder un email à l'unité.",
      "Rien ne part à la corbeille sans votre confirmation, et rien n'est effacé pour de bon : les emails restent 30 jours dans la corbeille.",
    ],
    avisDemo: "Ce prototype travaille sur une boîte fictive d'environ 9 000 emails inventés. Il ne se connecte à aucune messagerie.",
    demarrer: "Analyser la boîte fictive",
    sansJavascript: "L'analyse automatique demande JavaScript. Activez-le dans votre navigateur pour essayer l'outil.",
  },

  analyse: {
    titre: "Analyse en cours",
    explication: "L'outil compte les emails de chaque catégorie. Il ne modifie rien.",
    arreter: "Arrêter",
    etape: (libelle) => `Catégorie en cours : ${libelle}`,
    terminee: (nombre, poids) => `Analyse terminée : ${nombre} emails proposés, environ ${poids}.`,
  },

  choix: {
    titre: "Choisissez ce qui part à la corbeille",
    resume: (nombre, poids) => `L'analyse propose ${nombre} emails, soit environ ${poids}.`,
    rienATrier: "L'analyse n'a trouvé aucun email à proposer. Votre boîte est déjà nette.",
    legende: "Catégories proposées",
    colonneCategorie: "Catégorie",
    colonneNombre: "Emails",
    colonnePoids: "Poids estimé",
    environ: (poids) => `environ ${poids}`,
    plusDe: (nombre) => `plus de ${nombre}`,
    voir: (libelle) => `Voir les emails : ${libelle}`,
    masquer: (libelle) => `Masquer les emails : ${libelle}`,
    voirCourt: "Voir",
    masquerCourt: "Masquer",
    chargement: "Chargement de la liste…",
    listeVide: "Cette catégorie ne contient plus aucun email.",
    retirer: "Garder cet email",
    retirerDe: (objet) => `Garder cet email : ${objet}`,
    retire: (objet) => `Email gardé : ${objet}. Il ne partira pas à la corbeille.`,
    suite: (nombre) => `Afficher ${nombre} emails de plus`,
    etoiles: "Les emails marqués d'une étoile ne figurent dans aucune catégorie.",
    protections: "L'outil laisse aussi de côté les emails envoyés, les brouillons et ceux que vous avez rangés sous un libellé.",
    methodePoids: "Le poids est exact pour les emails de 1 Mo et plus. Il est estimé par tranches de taille pour les autres.",
    selection: (nombre, poids) => `Sélection : ${nombre} emails, environ ${poids}`,
    selectionVide: "Cochez au moins une catégorie.",
    nettoyer: "Mettre à la corbeille",
    recommencer: "Revenir à l'accueil",
  },

  confirmation: {
    titre: "Confirmez le nettoyage",
    question: (nombre, poids) => `Mettre ${nombre} emails à la corbeille, soit environ ${poids} ?`,
    rappel: "Les emails restent 30 jours dans la corbeille. Vous pourrez annuler juste après le nettoyage.",
    confirmer: "Mettre à la corbeille",
    refuser: "Revenir au choix",
  },

  nettoyage: {
    titre: "Nettoyage en cours",
    explication: "L'outil déplace les emails choisis vers la corbeille.",
    arreter: "Arrêter",
    avancement: (fait, total) => `${fait} emails sur ${total}`,
  },

  bilan: {
    titre: "Bilan du nettoyage",
    total: (nombre) => `${nombre} emails à la corbeille`,
    poids: (poids) => `environ ${poids}`,
    colonneCategorie: "Catégorie",
    colonneNombre: "Emails",
    colonnePoids: "Poids estimé",
    interrompu: (restants) => `Le nettoyage s'est arrêté avant la fin. ${restants} emails restent en place.`,
    echecs: (nombre) => `${nombre} emails n'ont pas pu être déplacés.`,
    corbeille: "Gmail libère la place quand vous videz la corbeille, ou au bout de 30 jours.",
    corbeilleDemo: "Dans ce prototype, la corbeille est fictive : aucun email réel n'a bougé.",
    annuler: "Annuler",
    annulerAide: "Annuler sort ces emails de la corbeille et les remet à leur place.",
    annule: "Nettoyage annulé : les emails ont retrouvé leur place.",
    recommencer: "Revenir à l'accueil",
  },

  categories: {
    volumineux: { libelle: "Emails de plus de 10 Mo", regle: "reçus il y a plus d'un an" },
    publicites: { libelle: "Publicités", regle: "reçues il y a plus d'un an" },
    reseaux: { libelle: "Notifications de réseaux sociaux", regle: "reçues il y a plus de 6 mois" },
    livraisons: { libelle: "Avis de livraison", regle: "reçus il y a plus de 6 mois, sans pièce jointe" },
    invitations: { libelle: "Invitations d'agenda", regle: "reçues il y a plus de 6 mois" },
  },

  erreurs: {
    analyse: "L'analyse s'est interrompue. Relancez-la.",
    annulation: "L'annulation est incomplète : des emails sont restés dans la corbeille.",
    liste: "La liste n'a pas pu être chargée.",
  },
};
