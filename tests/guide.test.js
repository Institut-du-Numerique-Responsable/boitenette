import test from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE } from "../site/src/catalogue.js";
import { POIDS_MOYEN, bilanDeclare, lienGmail, lireNombre, rechercheGmail } from "../site/src/guide.js";

const criteresDe = (id) => CATALOGUE.categories.find((categorie) => categorie.id === id).criteres;

test("la recherche Gmail d'un type reprend ses critères et les protections", () => {
  assert.equal(
    rechercheGmail(criteresDe("publicites")),
    "category:promotions older_than:365d -is:starred -in:sent -in:drafts -in:chats has:nouserlabels",
  );
});

test("le lien ouvre Gmail sur la recherche, encodée dans le fragment", () => {
  const lien = lienGmail(criteresDe("livraisons"));
  assert.ok(lien.startsWith("https://mail.google.com/mail/u/0/#search/"));
  assert.equal(decodeURIComponent(lien.split("#search/")[1]), rechercheGmail(criteresDe("livraisons")));
  assert.doesNotMatch(lien.split("#search/")[1], / /);
});

test("un nombre saisi devient un entier positif, zéro sinon", () => {
  assert.equal(lireNombre("1 234"), 1234);
  assert.equal(lireNombre(" 42 "), 42);
  assert.equal(lireNombre(""), 0);
  assert.equal(lireNombre("-5"), 0);
  assert.equal(lireNombre("abc"), 0);
  assert.equal(lireNombre("12.7"), 12);
  assert.equal(lireNombre("99999999"), 1_000_000);
});

test("le bilan déclaré estime le poids par type et ignore les types à zéro", () => {
  const bilan = bilanDeclare(CATALOGUE, { publicites: 1000, volumineux: 3, reseaux: 0, inconnu: 7 });
  assert.deepEqual(bilan.categories, [
    { id: "volumineux", nombre: 3, poids: 30_000_000 },
    { id: "publicites", nombre: 1000, poids: 1000 * POIDS_MOYEN },
  ]);
  assert.equal(bilan.nombre, 1003);
  assert.equal(bilan.poids, 30_000_000 + 75_000_000);
});
