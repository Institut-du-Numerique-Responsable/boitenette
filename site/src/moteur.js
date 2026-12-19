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
