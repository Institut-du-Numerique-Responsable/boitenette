// Application : elle tient l'état unique, appelle le moteur et redessine
// l'écran. Ce prototype branche le fournisseur de démonstration : il ne
// contacte aucune messagerie et n'écrit rien dans le navigateur.

import { CATALOGUE } from "../catalogue.js";
import { analyser, annuler, nettoyer, nombre } from "../moteur.js";
import { etatInitial, transition } from "../etat.js";
import { creerFournisseurDemo } from "../fournisseurs/demo.js";
import { genererBoiteFictive } from "../fournisseurs/boite-fictive.js";
import { formaterNombre, formaterPoids } from "../format.js";
import { TEXTES } from "../textes/fr.js";
import { ECRANS, totalCoche } from "./ecrans.js";

const PAS_LISTE = 25;

const principal = document.querySelector("main");
const annonce = document.getElementById("annonce");

let etat = etatInitial();
let vue = nouvelleVue();
let fournisseur = null;
let controleur = null;

function nouvelleVue() {
  return { ouvertes: new Set(), charges: new Map(), enChargement: new Set(), erreurListe: null, pas: PAS_LISTE };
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
  dessiner({ ecranPrecedent, ...options });
}

function estAnnulation(erreur) {
  return erreur?.name === "AbortError";
}

const actions = {
  async demarrerAnalyse() {
    const maintenant = Date.now();
    fournisseur = creerFournisseurDemo({
      emails: genererBoiteFictive({ maintenant }),
      maintenant,
      delaiMs: 150,
    });
    vue = nouvelleVue();
    controleur = new AbortController();
    // Une entrée d'historique : le bouton « Précédent » ramène à l'accueil.
    history.pushState({ boitenette: true }, "");
    appliquer({ type: "ANALYSE_DEMARREE" });
    try {
      const analyse = await analyser(CATALOGUE, fournisseur, {
        signal: controleur.signal,
        surProgression: ({ categorieId, fait, total }) => {
          const rang = CATALOGUE.categories.findIndex((categorie) => categorie.id === categorieId);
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
      if (estAnnulation(erreur)) appliquer({ type: "RETOUR_ACCUEIL" });
      else appliquer({ type: "ERREUR", message: TEXTES.erreurs.analyse });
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
    const bilan = await nettoyer(analyse, choisies, fournisseur, {
      signal: controleur.signal,
      surProgression: ({ fait, total }) => appliquer({ type: "PROGRESSION", fait, total, libelle: "" }),
    });
    appliquer({ type: "NETTOYAGE_TERMINE", bilan });
    const total = bilan.categories.reduce((somme, categorie) => somme + categorie.nombre, 0);
    annoncer(TEXTES.bilan.total(formaterNombre(total)));
  },

  async annulerNettoyage() {
    try {
      await annuler(etat.bilan, fournisseur);
      appliquer({ type: "ANNULATION_TERMINEE" }, { focusDeRepli: "recommencer" });
      annoncer(TEXTES.bilan.annule);
    } catch {
      appliquer({ type: "ERREUR", message: TEXTES.erreurs.annulation });
    }
  },

  retourAccueil() {
    controleur?.abort();
    appliquer({ type: "RETOUR_ACCUEIL" });
  },
};

// « Précédent » du navigateur : retour à l'accueil, sans relancer d'opération.
window.addEventListener("popstate", () => actions.retourAccueil());

// Premier affichage : le focus reste où le navigateur l'a mis.
dessiner({ ecranPrecedent: etat.ecran });
