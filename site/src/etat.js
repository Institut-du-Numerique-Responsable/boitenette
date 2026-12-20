// État unique de l'interface et ses transitions. Chaque écran se déduit de
// cet état. transition() est pure : elle renvoie un nouvel état, ou l'état
// reçu tel quel quand l'action n'a pas de sens sur l'écran courant.

import { nombre, retirer } from "./moteur.js";
import { APPAREILS } from "./guide.js";

export function etatInitial() {
  return {
    ecran: "accueil",
    // « demo » pour le tutoriel sur la boîte fictive, « gmail » pour une boîte
    // connectée, « guide » pour le parcours sans connexion.
    mode: null,
    // Nombres d'emails supprimés que la personne déclare, par catégorie.
    declare: {},
    // Espace occupé lu dans la messagerie avant et après, tel que saisi.
    mesure: { avant: "", apres: "", unite: "Go" },
    // Messagerie choisie dans le guide.
    messagerie: "gmail",
    // « ordinateur » ou « telephone » : les gestes du guide en dépendent.
    appareil: "ordinateur",
    progression: null,
    analyse: null,
    coches: new Set(),
    bilan: null,
    annule: false,
    erreur: null,
  };
}

// L'outil s'ouvre sur le guide : aucun écran d'accueil à franchir.
export function etatDepart(appareil = "ordinateur") {
  return { ...etatInitial(), ecran: "guide", mode: "guide", appareil };
}

function nombreCoche(etat) {
  return etat.analyse.categories
    .filter((categorie) => etat.coches.has(categorie.id))
    .reduce((total, categorie) => total + nombre(categorie), 0);
}

export function transition(etat, action) {
  switch (action.type) {
    case "ANALYSE_DEMARREE":
      if (etat.ecran !== "accueil") return etat;
      return { ...etatInitial(), ecran: "analyse", mode: action.mode ?? "demo" };

    case "GUIDE_OUVERT":
      if (etat.ecran !== "accueil") return etat;
      return { ...etatInitial(), ecran: "guide", mode: "guide" };

    case "MESSAGERIE_CHOISIE":
      if (etat.ecran !== "guide") return etat;
      return {
        ...etat,
        messagerie: action.id,
        declare: { ...etat.declare, ...action.declare },
        mesure: action.mesure ?? etat.mesure,
        erreur: null,
      };

    case "APPAREIL_CHOISI":
      if (etat.ecran !== "guide" || !APPAREILS.includes(action.id)) return etat;
      return {
        ...etat,
        appareil: action.id,
        declare: { ...etat.declare, ...action.declare },
        mesure: action.mesure ?? etat.mesure,
        erreur: null,
      };

    case "BILAN_DECLARE": {
      if (etat.ecran !== "guide") return etat;
      // Les nombres notés sous une autre messagerie restent acquis.
      const declare = { ...etat.declare, ...action.declare };
      const total = Object.values(declare).reduce((somme, nombre) => somme + nombre, 0);
      const mesure = action.mesure ?? etat.mesure;
      if (total === 0 && !action.poidsMesure) return { ...etat, declare, mesure, erreur: action.messageVide };
      return { ...etat, ecran: "bilanGuide", declare, mesure, erreur: null };
    }

    case "RETOUR_GUIDE":
      if (etat.ecran !== "bilanGuide") return etat;
      return { ...etat, ecran: "guide" };

    case "PROGRESSION":
      if (etat.ecran !== "analyse" && etat.ecran !== "nettoyage") return etat;
      return { ...etat, progression: { fait: action.fait, total: action.total, libelle: action.libelle } };

    case "ANALYSE_TERMINEE":
      if (etat.ecran !== "analyse") return etat;
      return { ...etat, ecran: "choix", analyse: action.analyse, coches: new Set(), progression: null };

    case "CATEGORIE_BASCULEE": {
      if (etat.ecran !== "choix") return etat;
      const coches = new Set(etat.coches);
      if (!coches.delete(action.id)) coches.add(action.id);
      return { ...etat, coches };
    }

    case "EMAIL_RETIRE":
      if (etat.ecran !== "choix") return etat;
      return { ...etat, analyse: retirer(etat.analyse, action.categorieId, action.emailId) };

    case "CONFIRMATION_DEMANDEE":
      if (etat.ecran !== "choix" || nombreCoche(etat) === 0) return etat;
      return { ...etat, ecran: "confirmation" };

    case "CONFIRMATION_REFUSEE":
      if (etat.ecran !== "confirmation") return etat;
      return { ...etat, ecran: "choix" };

    case "NETTOYAGE_DEMARRE":
      if (etat.ecran !== "confirmation") return etat;
      return { ...etat, ecran: "nettoyage", progression: null };

    case "NETTOYAGE_TERMINE":
      if (etat.ecran !== "nettoyage") return etat;
      return { ...etat, ecran: "bilan", bilan: action.bilan, annule: false, progression: null };

    case "ANNULATION_TERMINEE":
      if (etat.ecran !== "bilan") return etat;
      // Une annulation incomplète laisse le bilan affiché, avec l'erreur.
      if (action.echecs > 0) return { ...etat, erreur: action.message };
      return { ...etat, annule: true, erreur: null };

    case "ERREUR":
      if (etat.ecran === "analyse") return { ...etatInitial(), erreur: action.message };
      return { ...etat, erreur: action.message };

    case "RETOUR_ACCUEIL":
      // Pendant le nettoyage, des emails sont déjà partis à la corbeille :
      // l'écran suivant est le bilan, qui seul permet de les en sortir.
      if (etat.ecran === "nettoyage") return etat;
      // Depuis le guide, recommencer vide les nombres et reste sur le guide.
      if (etat.mode === "guide") return etatDepart(etat.appareil);
      return etatInitial();

    default:
      return etat;
  }
}
