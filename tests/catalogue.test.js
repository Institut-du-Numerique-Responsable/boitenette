import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE } from "../site/src/catalogue.js";

test("les catégories suivent l'ordre de priorité de la conception", () => {
  assert.deepEqual(CATALOGUE.categories.map((c) => c.id),
    ["volumineux", "publicites", "reseaux", "livraisons", "invitations"]);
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
