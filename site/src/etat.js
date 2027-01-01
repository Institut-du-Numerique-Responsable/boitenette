// État unique de l'interface et ses transitions. Chaque écran se déduit de
// cet état. transition() est pure : elle renvoie un nouvel état, ou l'état
// reçu tel quel quand l'action n'a pas de sens sur l'écran courant.

// L'outil s'ouvre sur le guide : aucun écran d'accueil à franchir.
export function etatDepart() {
  return {
    ecran: "guide",
    // Nombres d'emails supprimés que la personne déclare, par catégorie.
    declare: {},
    // Espace occupé lu dans la messagerie avant et après, tel que saisi.
    mesure: { avant: "", apres: "", unite: "Go" },
    // Messagerie choisie dans le guide.
    messagerie: "gmail",
    erreur: null,
  };
}

export function transition(etat, action) {
  switch (action.type) {
    case "MESSAGERIE_CHOISIE":
      if (etat.ecran !== "guide") return etat;
      return {
        ...etat,
        messagerie: action.id,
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

    case "RECOMMENCER":
      return etatDepart();

    default:
      return etat;
  }
}
