// Application : elle tient l'état unique, appelle le moteur et redessine
// l'écran. Trois parcours : le guide sans connexion, où la personne supprime
// elle-même dans Gmail ; la boîte fictive du tutoriel, sans réseau ; Gmail
// connecté, quand un identifiant Google est configuré. L'outil n'écrit rien
// dans le navigateur, et le jeton de Google reste dans cette page.

import { CATALOGUE } from "../catalogue.js";
import { analyser, annuler, nettoyer, nombre } from "../moteur.js";
import { etatDepart, transition } from "../etat.js";
import { CONFIG } from "../config.js";
import { demanderJeton, retirerAcces } from "../connexion-google.js";
import { creerFournisseurDemo } from "../fournisseurs/demo.js";
import { creerFile } from "../fournisseurs/file-appels.js";
import { creerFournisseurGmail } from "../fournisseurs/gmail.js";
import { genererBoiteFictive } from "../fournisseurs/boite-fictive.js";
import { formaterNombre, formaterPoids } from "../format.js";
import { TEXTES } from "../textes/fr.js";
import { bilanDeclare, poidsMesure } from "../guide.js";
import { ECRANS, lireMesure, lireNombresDeclares, mettreAJourProgression, totalCoche } from "./ecrans.js";

const PAS_LISTE = 25;

const principal = document.querySelector("main");
const annonce = document.getElementById("annonce");

// Écran tactile et étroit : un téléphone, à corriger par la personne si besoin.
const surTelephone = window.matchMedia("(pointer: coarse) and (max-width: 48rem)").matches;
let etat = etatDepart(surTelephone ? "telephone" : "ordinateur");
let vue = nouvelleVue();
let fournisseur = null;
let controleur = null;
let entreeHistorique = false;
let annulationEnCours = false;
let jeton = null;
let connexionEnCours = false;

// Retire à l'outil l'autorisation donnée par la personne et oublie le jeton.
function oublierJeton() {
  if (!jeton) return;
  retirerAcces(jeton);
  jeton = null;
}

function nouvelleVue() {
  return {
    ouvertes: new Set(), charges: new Map(), enChargement: new Set(), erreurListe: null, pas: PAS_LISTE,
    // Types cochés pour la recherche groupée du guide.
    groupe: new Set(),
  };
}

function annoncer(texte) {
  annonce.textContent = texte;
}

// Redessine l'écran. Quand l'écran change, le focus va sur son titre. Sinon
// il revient sur l'élément qui l'avait, retrouvé par son identifiant.
function dessiner({ ecranPrecedent, focusDeRepli, focusImpose } = {}) {
  const idActif = focusImpose ?? document.activeElement?.id;
  principal.replaceChildren(ECRANS[etat.ecran](etat, vue, actions));
  if (ecranPrecedent !== etat.ecran) {
    document.getElementById("titre-ecran").focus();
    window.scrollTo(0, 0);
    return;
  }
  const cible = document.getElementById(idActif) ?? document.getElementById(focusDeRepli);
  cible?.focus();
}

function appliquer(action, options = {}) {
  const ecranPrecedent = etat.ecran;
  const suivant = transition(etat, action);
  if (suivant === etat) return;
  etat = suivant;
  if (action.type === "PROGRESSION") mettreAJourProgression(etat);
  else dessiner({ ecranPrecedent, ...options });
}

// Une entrée d'historique : le bouton « Précédent » ramène à l'accueil.
// Une seule entrée, même après plusieurs parcours.
function entrerDansHistorique() {
  if (entreeHistorique) return;
  history.pushState({ boitenette: true }, "");
  entreeHistorique = true;
}

function estAnnulation(erreur) {
  return erreur?.name === "AbortError";
}

const actions = {
  gmailDisponible: CONFIG.googleClientId !== "",

  // Guide sans connexion : la personne supprime elle-même dans Gmail.
  ouvrirGuide() {
    if (etat.ecran !== "accueil" || connexionEnCours) return;
    vue = nouvelleVue();
    entrerDansHistorique();
    appliquer({ type: "GUIDE_OUVERT" });
  },

  // Changer de messagerie redessine le guide : les nombres saisis passent
  // d'abord dans l'état.
  choisirMessagerie(id) {
    appliquer(
      { type: "MESSAGERIE_CHOISIE", id, declare: lireNombresDeclares(), mesure: lireMesure() },
      { focusImpose: "messagerie" },
    );
  },

  async copier(texte, bouton) {
    try {
      await navigator.clipboard.writeText(texte);
      bouton.textContent = TEXTES.guide.copiee;
      annoncer(TEXTES.guide.copieAnnonce);
    } catch {
      bouton.textContent = TEXTES.guide.copieImpossible;
      annoncer(TEXTES.guide.copieImpossible);
    }
  },

  // Outlook : le lien ouvre la messagerie, ce clic copie la recherche et dit
  // quoi faire ensuite, sur la ligne même.
  // Même transition que le changement de messagerie : rien de saisi ne se perd.
  choisirAppareil(id) {
    appliquer(
      { type: "APPAREIL_CHOISI", id, declare: lireNombresDeclares(), mesure: lireMesure() },
      { focusImpose: "appareil" },
    );
  },

  async copierRecherche(texte, zone, t = TEXTES.guide.outlook) {
    try {
      await navigator.clipboard.writeText(texte);
      zone.textContent = t.copieFaite;
    } catch {
      zone.textContent = t.copieEchec;
    }
  },

  voirBilanGuide() {
    const declare = lireNombresDeclares();
    const mesure = lireMesure();
    const mesurePoids = poidsMesure(mesure);
    appliquer(
      { type: "BILAN_DECLARE", declare, mesure, poidsMesure: mesurePoids, messageVide: TEXTES.guide.aucunNombre },
      { focusDeRepli: "voir-bilan" },
    );
    if (etat.ecran !== "bilanGuide") {
      annoncer(TEXTES.guide.aucunNombre);
      return;
    }
    const bilan = bilanDeclare(CATALOGUE, etat.declare);
    annoncer(TEXTES.bilanGuide.annonce(formaterNombre(bilan.nombre), formaterPoids(mesurePoids ?? bilan.poids)));
  },

  corrigerGuide() {
    appliquer({ type: "RETOUR_GUIDE" });
  },

  // Tutoriel : le même parcours sur une boîte fictive, sans réseau.
  demarrerAnalyse() {
    if (etat.ecran !== "accueil" || connexionEnCours) return;
    const maintenant = Date.now();
    fournisseur = creerFournisseurDemo({
      emails: genererBoiteFictive({ maintenant }),
      maintenant,
      delaiMs: 150,
    });
    return actions.lancerAnalyse("demo");
  },

  async connecter() {
    if (etat.ecran !== "accueil" || connexionEnCours || !actions.gmailDisponible) return;
    connexionEnCours = true;
    annoncer(TEXTES.connexion.ouverture);
    try {
      oublierJeton();
      jeton = await demanderJeton(CONFIG.googleClientId);
    } catch (erreur) {
      const message = TEXTES.connexion.erreurs[erreur?.code] ?? TEXTES.connexion.erreurs.inconnue;
      appliquer({ type: "ERREUR", message }, { focusDeRepli: "connecter" });
      annoncer(message);
      return;
    } finally {
      connexionEnCours = false;
    }
    if (etat.ecran !== "accueil") return;
    const file = creerFile({ jeton: () => jeton });
    fournisseur = creerFournisseurGmail({ appeler: file.appeler });
    return actions.lancerAnalyse("gmail");
  },

  async lancerAnalyse(mode) {
    vue = nouvelleVue();
    controleur = new AbortController();
    entrerDansHistorique();
    appliquer({ type: "ANALYSE_DEMARREE", mode });
    try {
      const analyse = await analyser(CATALOGUE, fournisseur, {
        signal: controleur.signal,
        surProgression: ({ categorieId, fait, total }) => {
          const rang = CATALOGUE.categories.findIndex((categorie) => categorie.id === categorieId);
          if (fait === 1) annoncer(TEXTES.analyse.etape(TEXTES.categories[categorieId].libelle));
          appliquer({
            type: "PROGRESSION",
            fait: rang * total + fait,
            total: CATALOGUE.categories.length * total,
            libelle: TEXTES.categories[categorieId].libelle,
          });
        },
      });
      appliquer({ type: "ANALYSE_TERMINEE", analyse });
      const emails = analyse.categories.reduce((somme, categorie) => somme + nombre(categorie), 0);
      const octets = analyse.categories.reduce(
        (somme, categorie) => somme + [...categorie.poidsParId.values()].reduce((a, b) => a + b, 0), 0);
      annoncer(emails > 0
        ? TEXTES.analyse.terminee(formaterNombre(emails), formaterPoids(octets))
        : TEXTES.choix.rienATrier);
    } catch (erreur) {
      if (estAnnulation(erreur)) {
        oublierJeton();
        appliquer({ type: "RETOUR_ACCUEIL" });
        return;
      }
      const message = { "jeton-expire": TEXTES.erreurs.jetonExpire, indisponible: TEXTES.erreurs.indisponible }[erreur?.code]
        ?? TEXTES.erreurs.analyse;
      oublierJeton();
      appliquer({ type: "ERREUR", message });
      annoncer(message);
    }
  },

  arreter() {
    controleur?.abort();
  },

  basculerCategorie(id) {
    appliquer({ type: "CATEGORIE_BASCULEE", id });
    const coche = totalCoche(etat);
    annoncer(coche.emails > 0
      ? TEXTES.choix.selection(formaterNombre(coche.emails), formaterPoids(coche.octets))
      : TEXTES.choix.selectionVide);
  },

  basculerListe(id) {
    if (vue.ouvertes.has(id)) {
      vue.ouvertes.delete(id);
      dessiner({ ecranPrecedent: etat.ecran });
      return;
    }
    vue.ouvertes.add(id);
    if (!vue.charges.has(id)) actions.chargerEmails(id, { premierChargement: true });
    else dessiner({ ecranPrecedent: etat.ecran });
  },

  async chargerEmails(id, { premierChargement = false } = {}) {
    // Un seul chargement à la fois par catégorie.
    if (vue.enChargement.has(id)) {
      dessiner({ ecranPrecedent: etat.ecran });
      return;
    }
    const vueDeDepart = vue;
    const categorie = etat.analyse.categories.find((c) => c.id === id);
    const dejaCharges = new Set((vue.charges.get(id) ?? []).map((email) => email.id));
    const suivants = [...categorie.poidsParId.keys()].filter((emailId) => !dejaCharges.has(emailId)).slice(0, PAS_LISTE);
    vue.enChargement.add(id);
    vue.erreurListe = null;
    dessiner({ ecranPrecedent: etat.ecran, focusDeRepli: `voir-${id}` });
    try {
      const emails = await fournisseur.lireEmails(suivants);
      vue.charges.set(id, [...(vue.charges.get(id) ?? []), ...emails]);
    } catch {
      vue.erreurListe = id;
    }
    // Une nouvelle analyse a commencé entre-temps : ce résultat ne la concerne pas.
    if (vue !== vueDeDepart) return;
    vue.enChargement.delete(id);
    if (etat.ecran === "choix") {
      // À l'ouverture, le focus reste sur le bouton « Voir ». Après « Afficher
      // la suite », il va sur le premier email arrivé, sauf si la personne
      // est partie ailleurs pendant le chargement.
      const premier = suivants.find((emailId) => categorie.poidsParId.has(emailId));
      const surPlace = document.activeElement?.id === `voir-${id}`;
      dessiner({
        ecranPrecedent: etat.ecran,
        focusImpose: !premierChargement && surPlace && premier ? `garder-${premier}` : undefined,
        focusDeRepli: `voir-${id}`,
      });
    }
  },

  garderEmail(categorieId, email) {
    const liste = (vue.charges.get(categorieId) ?? []);
    const rang = liste.findIndex((e) => e.id === email.id);
    const voisin = liste[rang + 1] ?? liste[rang - 1];
    vue.charges.set(categorieId, liste.filter((e) => e.id !== email.id));
    appliquer(
      { type: "EMAIL_RETIRE", categorieId, emailId: email.id },
      { focusDeRepli: voisin ? `garder-${voisin.id}` : `voir-${categorieId}` },
    );
    annoncer(TEXTES.choix.retire(email.objet));
  },

  demanderConfirmation() {
    const avant = etat;
    appliquer({ type: "CONFIRMATION_DEMANDEE" });
    if (etat === avant) annoncer(TEXTES.choix.selectionVide);
  },

  refuser() {
    appliquer({ type: "CONFIRMATION_REFUSEE" });
  },

  async confirmer() {
    controleur = new AbortController();
    const analyse = etat.analyse;
    const choisies = [...etat.coches];
    appliquer({ type: "NETTOYAGE_DEMARRE" });
    if (etat.ecran !== "nettoyage") return;
    const bilan = await nettoyer(analyse, choisies, fournisseur, {
      signal: controleur.signal,
      surProgression: ({ fait, total }) => {
        appliquer({ type: "PROGRESSION", fait, total, libelle: "" });
        annoncer(TEXTES.nettoyage.avancement(formaterNombre(fait), formaterNombre(total)));
      },
    });
    appliquer({ type: "NETTOYAGE_TERMINE", bilan });
    if (etat.ecran !== "bilan") return;
    const total = bilan.categories.reduce((somme, categorie) => somme + categorie.nombre, 0);
    annoncer(TEXTES.bilan.total(formaterNombre(total)));
  },

  async annulerNettoyage() {
    if (annulationEnCours) return;
    annulationEnCours = true;
    try {
      const resultat = await annuler(etat.bilan, fournisseur);
      appliquer(
        { type: "ANNULATION_TERMINEE", echecs: resultat.echecs.length, message: TEXTES.erreurs.annulation },
        { focusDeRepli: "recommencer" },
      );
      annoncer(etat.annule ? TEXTES.bilan.annule : TEXTES.erreurs.annulation);
    } catch {
      appliquer({ type: "ERREUR", message: TEXTES.erreurs.annulation });
    } finally {
      annulationEnCours = false;
    }
  },

  retourAccueil() {
    controleur?.abort();
    const avant = etat;
    // Recommencer le guide décoche aussi les types réunis dans une recherche.
    if (etat.mode === "guide") vue = nouvelleVue();
    appliquer({ type: "RETOUR_ACCUEIL" });
    // Le retour est refusé pendant un nettoyage : le jeton sert encore.
    if (etat !== avant || etat.ecran === "accueil") oublierJeton();
  },
};

// « Précédent » du navigateur : retour à l'accueil, sans relancer d'opération.
window.addEventListener("popstate", () => {
  entreeHistorique = false;
  actions.retourAccueil();
});

// Premier affichage : le focus reste où le navigateur l'a mis.
dessiner({ ecranPrecedent: etat.ecran });
