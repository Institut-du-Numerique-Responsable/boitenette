// Moteur de Boîte Nette : il applique le catalogue à un fournisseur.
// Il ignore tout de la messagerie réelle et ne connaît que le contrat
// de fournisseur décrit dans fournisseurs/demo.js.

export function nombre(categorie) {
  return categorie.poidsParId.size;
}

export function poids(categorie) {
  let total = 0;
  for (const valeur of categorie.poidsParId.values()) total += valeur;
  return total;
}

// Recherches d'une catégorie : une par tranche de taille utile, puis une
// pour les emails dont le fournisseur donnera le poids exact.
function recherchesDe(categorie, catalogue) {
  const plancher = categorie.criteres.tailleMin ?? 0;
  const recherches = [];
  for (const tranche of catalogue.tranches) {
    const tailleMin = Math.max(plancher, tranche.min);
    if (tailleMin >= tranche.max) continue;
    recherches.push({
      criteres: { ...categorie.criteres, tailleMin, tailleMax: tranche.max },
      poidsEstime: tranche.poidsEstime,
    });
  }
  recherches.push({
    criteres: { ...categorie.criteres, tailleMin: Math.max(plancher, catalogue.seuilPoidsExact) },
    poidsEstime: null,
  });
  return recherches;
}

// Analyse la boîte sans rien modifier. Le nombre d'emails est exact. Le poids
// est exact à partir de seuilPoidsExact et estimé par tranche en dessous.
export async function analyser(catalogue, fournisseur, { signal, surProgression } = {}) {
  const dejaVus = new Set();
  const categories = [];

  for (const categorie of catalogue.categories) {
    const poidsParId = new Map();
    const recherches = recherchesDe(categorie, catalogue);
    let reste = catalogue.plafondParCategorie;
    let tronque = false;
    let fait = 0;

    for (const recherche of recherches) {
      if (reste <= 0) {
        // Le plafond est atteint : la catégorie contient peut-être d'autres emails.
        tronque = true;
        break;
      }
      const resultat = await fournisseur.listerIds(recherche.criteres, { plafond: reste, signal });
      if (resultat.tronque) tronque = true;
      reste -= resultat.ids.length;

      const nouveaux = resultat.ids.filter((id) => !dejaVus.has(id));
      if (recherche.poidsEstime !== null) {
        for (const id of nouveaux) poidsParId.set(id, recherche.poidsEstime);
      } else if (nouveaux.length > 0) {
        // Un email disparu entre-temps n'est pas renvoyé : il sort de l'analyse.
        const lus = await fournisseur.lireEmails(nouveaux, { signal });
        for (const email of lus) poidsParId.set(email.id, email.taille);
      }

      fait += 1;
      surProgression?.({ categorieId: categorie.id, fait, total: recherches.length });
    }

    if (fait < recherches.length) {
      surProgression?.({ categorieId: categorie.id, fait: recherches.length, total: recherches.length });
    }
    for (const id of poidsParId.keys()) dejaVus.add(id);
    categories.push({ id: categorie.id, poidsParId, tronque });
  }

  return { categories };
}

export const TAILLE_PAQUET = 1000;

// Renvoie une nouvelle analyse sans cet email. L'analyse reçue reste intacte.
export function retirer(analyse, categorieId, emailId) {
  return {
    categories: analyse.categories.map((categorie) => {
      if (categorie.id !== categorieId) return categorie;
      const poidsParId = new Map(categorie.poidsParId);
      poidsParId.delete(emailId);
      return { ...categorie, poidsParId };
    }),
  };
}

// Met à la corbeille les emails des catégories demandées, par paquets.
// Le bilan compte les seuls emails que le fournisseur confirme. Une panne ou
// une annulation ne lève pas d'erreur : le bilan dit ce qui est fait
// (reussis), ce qui a échoué (echecs) et ce qui reste à faire (restants).
export async function nettoyer(analyse, categorieIds, fournisseur, { signal, surProgression } = {}) {
  const choisies = analyse.categories.filter((categorie) => categorieIds.includes(categorie.id));
  const categorieDe = new Map();
  for (const categorie of choisies) {
    for (const id of categorie.poidsParId.keys()) categorieDe.set(id, categorie);
  }

  const aTraiter = [...categorieDe.keys()];
  const reussis = [];
  const echecs = [];
  let restants = [];
  let interrompu = false;

  for (let debut = 0; debut < aTraiter.length; debut += TAILLE_PAQUET) {
    const paquet = aTraiter.slice(debut, debut + TAILLE_PAQUET);
    try {
      signal?.throwIfAborted();
      const resultat = await fournisseur.mettreALaCorbeille(paquet, { signal });
      reussis.push(...resultat.reussis);
      echecs.push(...resultat.echecs);
    } catch {
      interrompu = true;
      restants = aTraiter.slice(debut);
      break;
    }
    surProgression?.({ fait: Math.min(debut + TAILLE_PAQUET, aTraiter.length), total: aTraiter.length });
  }

  const compteurs = new Map(choisies.map((categorie) => [categorie.id, { id: categorie.id, nombre: 0, poids: 0 }]));
  for (const id of reussis) {
    const categorie = categorieDe.get(id);
    const compteur = compteurs.get(categorie.id);
    compteur.nombre += 1;
    compteur.poids += categorie.poidsParId.get(id);
  }

  return { categories: [...compteurs.values()], reussis, echecs, restants, interrompu };
}

// Sort de la corbeille les emails qu'un nettoyage vient d'y mettre.
export function annuler(bilan, fournisseur, { signal } = {}) {
  return fournisseur.sortirDeLaCorbeille(bilan.reussis, { signal });
}
