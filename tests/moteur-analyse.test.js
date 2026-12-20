import { test } from "node:test";
import assert from "node:assert/strict";
import { analyser, nombre, poids } from "../site/src/moteur.js";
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

function catalogueSimple(extra = {}) {
  return {
    ...CATALOGUE,
    categories: [{ id: "anciens", criteres: { ageMinJours: 180 } }],
    ...extra,
  };
}

// Enregistre les appels sans changer le comportement du fournisseur.
function espion(reel) {
  const appels = [];
  return {
    appels,
    listerIds: (criteres, options) => {
      appels.push({ methode: "listerIds", criteres });
      return reel.listerIds(criteres, options);
    },
    lireEmails: (ids, options) => {
      appels.push({ methode: "lireEmails", ids });
      return reel.lireEmails(ids, options);
    },
  };
}

function categorie(analyse, id) {
  return analyse.categories.find((c) => c.id === id);
}

test("le nombre est exact et le poids additionne estimations et tailles exactes", async () => {
  const f = fournisseur([email({ taille: 10_000 }), email({ taille: 30_000 }), email({ taille: 2_500_000 })]);
  const analyse = await analyser(catalogueSimple(), f);
  const anciens = categorie(analyse, "anciens");
  assert.equal(nombre(anciens), 3);
  assert.equal(poids(anciens), 10_000 + 35_000 + 2_500_000);
  assert.equal(anciens.tronque, false);
});

test("un email de 1 000 000 octets reçoit son poids exact", async () => {
  const limite = email({ taille: 1_000_000 });
  const juste = email({ taille: 999_999 });
  const analyse = await analyser(catalogueSimple(), fournisseur([limite, juste]));
  const anciens = categorie(analyse, "anciens");
  assert.equal(anciens.poidsParId.get(limite.id), 1_000_000);
  assert.equal(anciens.poidsParId.get(juste.id), 750_000);
});

test("un email qui répond à deux catégories compte dans la première", async () => {
  const double = email({ taille: 12_000_000, categorieGmail: "promotions" });
  const analyse = await analyser(CATALOGUE, fournisseur([double]));
  assert.equal(nombre(categorie(analyse, "volumineux")), 1);
  assert.equal(nombre(categorie(analyse, "publicites")), 0);
});

test("une boîte sans email éligible donne une catégorie vide par type", async () => {
  const analyse = await analyser(CATALOGUE, fournisseur([email({ date: MAINTENANT - JOUR })]));
  assert.equal(analyse.categories.length, CATALOGUE.categories.length);
  for (const c of analyse.categories) {
    assert.equal(nombre(c), 0);
    assert.equal(poids(c), 0);
    assert.equal(c.tronque, false);
  }
});

test("le plafond vaut pour la catégorie entière", async () => {
  const emails = [10_000, 10_000, 10_000, 30_000, 30_000].map((taille) => email({ taille }));
  const analyse = await analyser(catalogueSimple({ plafondParCategorie: 3 }), fournisseur(emails));
  const anciens = categorie(analyse, "anciens");
  assert.equal(nombre(anciens), 3);
  assert.equal(anciens.tronque, true);
});

test("la catégorie volumineux ne lance aucune recherche sous 10 Mo", async () => {
  const f = espion(fournisseur([email({ taille: 12_000_000 })]));
  await analyser({ ...CATALOGUE, categories: [CATALOGUE.categories[0]] }, f);
  const recherches = f.appels.filter((a) => a.methode === "listerIds");
  assert.equal(recherches.length, 1);
  assert.equal(recherches[0].criteres.tailleMin, 10_000_000);
  assert.equal(recherches[0].criteres.tailleMax, undefined);
});

test("un email disparu avant la lecture de sa taille sort de l'analyse", async () => {
  const gros = email({ taille: 2_000_000 });
  const reel = fournisseur([gros]);
  const f = { ...reel, lireEmails: async () => [] };
  const analyse = await analyser(catalogueSimple(), f);
  assert.equal(nombre(categorie(analyse, "anciens")), 0);
});

test("l'annulation interrompt l'analyse", async () => {
  const controleur = new AbortController();
  const reel = fournisseur([email()]);
  let appels = 0;
  const f = {
    ...reel,
    listerIds: (criteres, options) => {
      appels += 1;
      if (appels === 3) controleur.abort();
      return reel.listerIds(criteres, options);
    },
  };
  await assert.rejects(() => analyser(CATALOGUE, f, { signal: controleur.signal }), { name: "AbortError" });
});

test("surProgression reçoit fait === total à la fin de chaque catégorie", async () => {
  const evenements = [];
  await analyser(CATALOGUE, fournisseur([email()]), { surProgression: (e) => evenements.push(e) });
  for (const c of CATALOGUE.categories) {
    const derniers = evenements.filter((e) => e.categorieId === c.id);
    assert.ok(derniers.length > 0, `aucune progression pour ${c.id}`);
    const dernier = derniers[derniers.length - 1];
    assert.equal(dernier.fait, dernier.total);
  }
});
