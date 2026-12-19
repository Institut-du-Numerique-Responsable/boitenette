import { test } from "node:test";
import assert from "node:assert/strict";
import { analyser, annuler, nettoyer, nombre, poids, retirer, TAILLE_PAQUET } from "../site/src/moteur.js";
import { creerFournisseurDemo } from "../site/src/fournisseurs/demo.js";
import { CATALOGUE } from "../site/src/catalogue.js";

const MAINTENANT = Date.UTC(2027, 2, 20);
const JOUR = 86_400_000;

let compteur = 0;
function email(champs = {}) {
  compteur += 1;
  return {
    id: `e${compteur}`, expediteur: "lettre@exemple.test", objet: "Bonjour",
    date: MAINTENANT - 400 * JOUR, taille: 30_000, categorieGmail: "primary",
    etoile: false, envoye: false, brouillon: false, libellePerso: false,
    indesirable: false, corbeille: false, fichiersJoints: [], ...champs,
  };
}

function fournisseur(emails) {
  return creerFournisseurDemo({ emails, maintenant: MAINTENANT });
}

const DEUX_CATEGORIES = {
  ...CATALOGUE,
  categories: [
    { id: "publicites", criteres: { categorieGmail: "promotions", ageMinJours: 365 } },
    { id: "reseaux", criteres: { categorieGmail: "social", ageMinJours: 180 } },
  ],
};

function categorie(resultat, id) {
  return resultat.categories.find((c) => c.id === id);
}

test("TAILLE_PAQUET vaut 1000", () => {
  assert.equal(TAILLE_PAQUET, 1000);
});

test("retirer diminue le nombre et le poids sans toucher à l'analyse d'origine", async () => {
  const a = email({ categorieGmail: "promotions", taille: 10_000 });
  const b = email({ categorieGmail: "promotions", taille: 30_000 });
  const analyse = await analyser(DEUX_CATEGORIES, fournisseur([a, b]));

  const apres = retirer(analyse, "publicites", a.id);

  assert.equal(nombre(categorie(apres, "publicites")), 1);
  assert.equal(poids(categorie(apres, "publicites")), 35_000);
  assert.equal(nombre(categorie(analyse, "publicites")), 2);
});

test("nettoyer ne traite que les catégories demandées", async () => {
  const promo = email({ categorieGmail: "promotions" });
  const social = email({ categorieGmail: "social" });
  const f = fournisseur([promo, social]);
  const analyse = await analyser(DEUX_CATEGORIES, f);

  const bilan = await nettoyer(analyse, ["publicites"], f);

  assert.deepEqual(bilan.reussis, [promo.id]);
  assert.deepEqual(bilan.categories, [{ id: "publicites", nombre: 1, poids: 35_000 }]);
  assert.equal(bilan.interrompu, false);
  assert.deepEqual(bilan.restants, []);
  const apres = await analyser(DEUX_CATEGORIES, f);
  assert.equal(nombre(categorie(apres, "publicites")), 0);
  assert.equal(nombre(categorie(apres, "reseaux")), 1);
});

test("le bilan compte les seuls déplacements confirmés", async () => {
  const a = email({ categorieGmail: "promotions" });
  const b = email({ categorieGmail: "promotions" });
  const reel = fournisseur([a, b]);
  const analyse = await analyser(DEUX_CATEGORIES, reel);
  const f = { ...reel, mettreALaCorbeille: async () => ({ reussis: [a.id], echecs: [b.id] }) };

  const bilan = await nettoyer(analyse, ["publicites"], f);

  assert.deepEqual(bilan.categories, [{ id: "publicites", nombre: 1, poids: 35_000 }]);
  assert.deepEqual(bilan.echecs, [b.id]);
  assert.equal(bilan.interrompu, false);
});

test("une panne au deuxième paquet donne un bilan partiel", async () => {
  const emails = Array.from({ length: 2500 }, () => email({ categorieGmail: "promotions" }));
  const reel = fournisseur(emails);
  const analyse = await analyser(DEUX_CATEGORIES, reel);
  let appels = 0;
  const f = {
    ...reel,
    mettreALaCorbeille: (ids, options) => {
      appels += 1;
      if (appels === 2) return Promise.reject(new Error("panne réseau"));
      return reel.mettreALaCorbeille(ids, options);
    },
  };

  const bilan = await nettoyer(analyse, ["publicites"], f);

  assert.equal(bilan.reussis.length, 1000);
  assert.equal(bilan.interrompu, true);
  assert.equal(bilan.restants.length, 1500);
  assert.equal(categorie(bilan, "publicites").nombre, 1000);
});

test("une catégorie vidée à la main ne lance aucun appel", async () => {
  const a = email({ categorieGmail: "promotions" });
  const reel = fournisseur([a]);
  const analyse = retirer(await analyser(DEUX_CATEGORIES, reel), "publicites", a.id);
  let appels = 0;
  const f = { ...reel, mettreALaCorbeille: async () => { appels += 1; return { reussis: [], echecs: [] }; } };

  const bilan = await nettoyer(analyse, ["publicites"], f);

  assert.equal(appels, 0);
  assert.deepEqual(bilan.categories, [{ id: "publicites", nombre: 0, poids: 0 }]);
  assert.equal(bilan.interrompu, false);
});

test("l'annulation par le signal renvoie un bilan interrompu", async () => {
  const emails = Array.from({ length: 1500 }, () => email({ categorieGmail: "promotions" }));
  const reel = fournisseur(emails);
  const analyse = await analyser(DEUX_CATEGORIES, reel);
  const controleur = new AbortController();
  const f = {
    ...reel,
    mettreALaCorbeille: async (ids, options) => {
      const resultat = await reel.mettreALaCorbeille(ids, options);
      controleur.abort();
      return resultat;
    },
  };

  const bilan = await nettoyer(analyse, ["publicites"], f, { signal: controleur.signal });

  assert.equal(bilan.reussis.length, 1000);
  assert.equal(bilan.interrompu, true);
  assert.equal(bilan.restants.length, 500);
});

test("surProgression suit le nombre d'emails traités", async () => {
  const emails = Array.from({ length: 1200 }, () => email({ categorieGmail: "promotions" }));
  const f = fournisseur(emails);
  const analyse = await analyser(DEUX_CATEGORIES, f);
  const evenements = [];

  await nettoyer(analyse, ["publicites"], f, { surProgression: (e) => evenements.push(e) });

  assert.deepEqual(evenements, [{ fait: 1000, total: 1200 }, { fait: 1200, total: 1200 }]);
});

test("annuler remet en place les emails du bilan", async () => {
  const promo = email({ categorieGmail: "promotions" });
  const f = fournisseur([promo]);
  const analyse = await analyser(DEUX_CATEGORIES, f);
  const bilan = await nettoyer(analyse, ["publicites"], f);

  const retour = await annuler(bilan, f);

  assert.deepEqual(retour, { reussis: [promo.id], echecs: [] });
  const apres = await analyser(DEUX_CATEGORIES, f);
  assert.equal(nombre(categorie(apres, "publicites")), 1);
});
