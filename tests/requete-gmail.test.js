import { test } from "node:test";
import assert from "node:assert/strict";
import { construireRequete, PROTECTIONS } from "../site/src/fournisseurs/requete-gmail.js";
import { CATALOGUE } from "../site/src/catalogue.js";

test("toute requête écarte les emails protégés", () => {
  const q = construireRequete({ ageMinJours: 365 });
  assert.ok(q.endsWith(PROTECTIONS));
  for (const garde of ["-is:starred", "-in:sent", "-in:drafts", "has:nouserlabels"]) {
    assert.ok(PROTECTIONS.includes(garde), garde);
  }
});

test("la taille et l'âge deviennent larger, smaller et older_than", () => {
  const q = construireRequete({ tailleMin: 20_000, tailleMax: 50_000, ageMinJours: 180 });
  assert.ok(q.startsWith("larger:20000 smaller:50000 older_than:180d "));
});

test("une taille minimale nulle n'ajoute aucun critère", () => {
  assert.ok(!construireRequete({ tailleMin: 0, tailleMax: 20_000 }).includes("larger:"));
});

test("la catégorie Gmail devient category", () => {
  assert.ok(construireRequete({ categorieGmail: "promotions" }).startsWith("category:promotions "));
});

test("expéditeurs et mots de l'objet se combinent par OR dans chaque groupe", () => {
  const q = construireRequete({ expediteurs: ["colissimo", "dhl"], motsObjet: ["colis", "suivi"] });
  assert.ok(q.includes("from:(colissimo OR dhl)"));
  assert.ok(q.includes("subject:(colis OR suivi)"));
});

test("pièces jointes : absence ou extension", () => {
  assert.ok(construireRequete({ sansPieceJointe: true }).includes("-has:attachment"));
  assert.ok(construireRequete({ fichierJoint: "ics" }).includes("filename:ics"));
});

test("un critère inconnu est refusé plutôt qu'ignoré", () => {
  assert.throws(() => construireRequete({ inconnu: 1 }), /inconnu/);
});

test("un terme du catalogue ne peut pas injecter d'opérateur", () => {
  assert.throws(() => construireRequete({ expediteurs: ["a) OR in:sent ("] }), /terme/i);
});

test("chaque catégorie du catalogue produit une requête", () => {
  for (const categorie of CATALOGUE.categories) {
    assert.ok(construireRequete(categorie.criteres).length > PROTECTIONS.length, categorie.id);
  }
});
