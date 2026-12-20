import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE } from "../site/src/catalogue.js";

test("les catégories suivent l'ordre de priorité de la conception", () => {
  assert.deepEqual(CATALOGUE.categories.map((c) => c.id),
    ["volumineux", "publicites", "reseaux", "livraisons", "invitations", "codes", "enquetes", "alertes", "lourds"]);
});

test("les tranches couvrent 0 à 1 Mo sans trou ni recouvrement", () => {
  let attendu = 0;
  for (const t of CATALOGUE.tranches) {
    assert.equal(t.min, attendu);
    assert.ok(t.poidsEstime > t.min && t.poidsEstime < t.max);
    attendu = t.max;
  }
  assert.equal(attendu, CATALOGUE.seuilPoidsExact);
});

test("chaque catégorie impose une ancienneté d'au moins 180 jours", () => {
  for (const c of CATALOGUE.categories) assert.ok(c.criteres.ageMinJours >= 180);
});

test("les livraisons écartent les emails avec pièce jointe", () => {
  const l = CATALOGUE.categories.find((c) => c.id === "livraisons");
  assert.equal(l.criteres.sansPieceJointe, true);
});

test("les types cherchés par l'objet seul écartent les emails avec pièce jointe", () => {
  for (const id of ["codes", "enquetes"]) {
    const c = CATALOGUE.categories.find((categorie) => categorie.id === id).criteres;
    assert.equal(c.sansPieceJointe, true);
    assert.equal(c.expediteurs, undefined);
  }
});

test("aucun mot d'objet ne vise un courrier administratif", () => {
  const mots = CATALOGUE.categories.flatMap((c) => c.criteres.motsObjet ?? []);
  for (const interdit of ["avis", "securite", "code", "facture"]) assert.ok(!mots.includes(interdit));
});

test("les types définis par la taille portent un poids estimé dans leur tranche", () => {
  const parId = Object.fromEntries(CATALOGUE.categories.map((c) => [c.id, c]));
  assert.equal(parId.volumineux.poidsEstime, 16_000_000);
  assert.equal(parId.lourds.poidsEstime, 3_000_000);
  assert.deepEqual(parId.lourds.criteres, { tailleMin: 1_000_000, tailleMax: 10_000_000, ageMinJours: 365 });
});
