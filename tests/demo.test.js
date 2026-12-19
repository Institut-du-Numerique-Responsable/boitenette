import { test } from "node:test";
import assert from "node:assert/strict";
import { creerFournisseurDemo } from "../site/src/fournisseurs/demo.js";
import { genererBoiteFictive } from "../site/src/fournisseurs/boite-fictive.js";
import { CATALOGUE } from "../site/src/catalogue.js";

const MAINTENANT = Date.UTC(2027, 2, 20);
const JOUR = 86_400_000;

let compteur = 0;
function email(champs = {}) {
  compteur += 1;
  return {
    id: `e${compteur}`,
    expediteur: "lettre@exemple.test",
    objet: "Bonjour",
    date: MAINTENANT - 400 * JOUR,
    taille: 30_000,
    categorieGmail: "primary",
    etoile: false,
    envoye: false,
    brouillon: false,
    libellePerso: false,
    indesirable: false,
    corbeille: false,
    fichiersJoints: [],
    ...champs,
  };
}

function fournisseur(emails) {
  return creerFournisseurDemo({ emails, maintenant: MAINTENANT });
}

test("listerIds applique la taille, l'ancienneté et la catégorie", async () => {
  const vieux = email({ taille: 12_000_000 });
  const recent = email({ taille: 12_000_000, date: MAINTENANT - 100 * JOUR });
  const promo = email({ categorieGmail: "promotions" });
  const f = fournisseur([vieux, recent, promo]);

  const gros = await f.listerIds({ tailleMin: 10_000_000, ageMinJours: 365 });
  assert.deepEqual(gros, { ids: [vieux.id], tronque: false });

  const promos = await f.listerIds({ categorieGmail: "promotions", ageMinJours: 365 });
  assert.deepEqual(promos.ids, [promo.id]);
});

test("listerIds écarte les emails protégés", async () => {
  const drapeaux = ["etoile", "envoye", "brouillon", "libellePerso", "indesirable", "corbeille"];
  const f = fournisseur(drapeaux.map((d) => email({ [d]: true })));
  const { ids } = await f.listerIds({ ageMinJours: 180 });
  assert.deepEqual(ids, []);
});

test("tailleMin est inclusive et tailleMax exclusive", async () => {
  const emails = [19_999, 20_000, 49_999, 50_000].map((taille) => email({ taille }));
  const f = fournisseur(emails);
  const { ids } = await f.listerIds({ tailleMin: 20_000, tailleMax: 50_000 });
  assert.deepEqual(ids, [emails[1].id, emails[2].id]);
});

test("les livraisons exigent expéditeur ET mot de l'objet, sans casse ni accent", async () => {
  const livre = email({ expediteur: "Colissimo <suivi@colissimo.test>", objet: "Votre colis est LIVRÉ" });
  const facture = email({ expediteur: "Colissimo <suivi@colissimo.test>", objet: "Votre facture" });
  const autre = email({ expediteur: "ami@exemple.test", objet: "Ton colis" });
  const f = fournisseur([livre, facture, autre]);
  const { ids } = await f.listerIds({ expediteurs: ["colissimo"], motsObjet: ["colis", "livre"] });
  assert.deepEqual(ids, [livre.id]);
});

test("sansPieceJointe et fichierJoint", async () => {
  const avecPdf = email({ fichiersJoints: ["facture.pdf"] });
  const sans = email();
  const invitation = email({ fichiersJoints: ["invite.ICS"] });
  const f = fournisseur([avecPdf, sans, invitation]);

  const nus = await f.listerIds({ sansPieceJointe: true });
  assert.deepEqual(nus.ids, [sans.id]);

  const ics = await f.listerIds({ fichierJoint: "ics" });
  assert.deepEqual(ics.ids, [invitation.id]);
});

test("le plafond tronque et le signale", async () => {
  const f = fournisseur([email(), email(), email(), email(), email()]);
  const resultat = await f.listerIds({ ageMinJours: 180 }, { plafond: 3 });
  assert.equal(resultat.ids.length, 3);
  assert.equal(resultat.tronque, true);

  const complet = await f.listerIds({ ageMinJours: 180 }, { plafond: 5 });
  assert.equal(complet.tronque, false);
});

test("lireEmails renvoie les champs publics et omet les ids inconnus", async () => {
  const e = email({ taille: 1234, objet: "Objet test" });
  const f = fournisseur([e]);
  const lus = await f.lireEmails([e.id, "inconnu"]);
  assert.deepEqual(lus, [
    { id: e.id, expediteur: e.expediteur, objet: "Objet test", date: e.date, taille: 1234 },
  ]);
});

test("mettreALaCorbeille puis sortirDeLaCorbeille", async () => {
  const e = email();
  const f = fournisseur([e]);

  const mise = await f.mettreALaCorbeille([e.id, "inconnu"]);
  assert.deepEqual(mise, { reussis: [e.id], echecs: ["inconnu"] });
  assert.deepEqual((await f.listerIds({})).ids, []);

  const sortie = await f.sortirDeLaCorbeille([e.id]);
  assert.deepEqual(sortie, { reussis: [e.id], echecs: [] });
  assert.deepEqual((await f.listerIds({})).ids, [e.id]);
});

test("un signal annulé rejette avec AbortError", async () => {
  const f = fournisseur([email()]);
  const controleur = new AbortController();
  controleur.abort();
  const options = { signal: controleur.signal };
  for (const appel of [
    () => f.listerIds({}, options),
    () => f.lireEmails(["e1"], options),
    () => f.mettreALaCorbeille(["e1"], options),
    () => f.sortirDeLaCorbeille(["e1"], options),
  ]) {
    await assert.rejects(appel, { name: "AbortError" });
  }
});

test("la boîte fictive est stable et couvre chaque catégorie", async () => {
  const a = genererBoiteFictive({ maintenant: MAINTENANT });
  const b = genererBoiteFictive({ maintenant: MAINTENANT });
  assert.deepEqual(a.map((e) => [e.id, e.taille]), b.map((e) => [e.id, e.taille]));
  assert.ok(a.length >= 8000 && a.length <= 10_000, `taille ${a.length}`);
  assert.equal(new Set(a.map((e) => e.id)).size, a.length);

  const f = fournisseur(a);
  for (const categorie of CATALOGUE.categories) {
    const { ids } = await f.listerIds(categorie.criteres);
    assert.ok(ids.length >= 10, `${categorie.id} : ${ids.length} emails`);
  }
});

test("la boîte fictive contient chaque cas de garde-fou", () => {
  const boite = genererBoiteFictive({ maintenant: MAINTENANT });
  for (const drapeau of ["etoile", "envoye", "brouillon", "libellePerso", "indesirable", "corbeille"]) {
    assert.ok(boite.some((e) => e[drapeau]), `aucun email avec ${drapeau}`);
  }
});
