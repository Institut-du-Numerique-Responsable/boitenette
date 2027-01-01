// Application : elle tient l'état unique et redessine l'écran. La personne
// supprime elle-même dans sa messagerie : l'outil n'y accède pas et n'écrit
// rien dans le navigateur.

import { CATALOGUE } from "../catalogue.js";
import { etatDepart, transition } from "../etat.js";
import { formaterNombre, formaterPoids } from "../format.js";
import { TEXTES } from "../textes/fr.js";
import { bilanDeclare, poidsMesure } from "../guide.js";
import { ECRANS, lireMesure, lireNombresDeclares } from "./ecrans.js";

const principal = document.querySelector("main");
const annonce = document.getElementById("annonce");

let etat = etatDepart();
let vue = nouvelleVue();

function nouvelleVue() {
  // Types cochés pour la recherche groupée du guide.
  return { groupe: new Set() };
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

const actions = {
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
  async copierRecherche(texte, zone) {
    const t = TEXTES.guide.outlook;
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

  // Recommencer décoche aussi les types réunis dans une recherche.
  recommencer() {
    vue = nouvelleVue();
    appliquer({ type: "RECOMMENCER" });
  },
};

// Premier affichage : le focus reste où le navigateur l'a mis.
dessiner({ ecranPrecedent: etat.ecran });
