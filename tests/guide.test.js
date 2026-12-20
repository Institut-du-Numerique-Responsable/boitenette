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

import { MESSAGERIES, lienGmailGroupe, rechercheGroupee } from "../site/src/guide.js";

test("la recherche groupée réunit les types par OR et pose les protections une seule fois", () => {
  const recherche = rechercheGroupee([criteresDe("publicites"), criteresDe("reseaux")]);
  assert.equal(
    recherche,
    "{(category:promotions older_than:365d) (category:social older_than:180d)} -is:starred -in:sent -in:drafts -in:chats has:nouserlabels",
  );
  assert.equal(recherche.match(/has:nouserlabels/g).length, 1);
});

test("une recherche groupée d'un seul type vaut la recherche de ce type", () => {
  assert.equal(rechercheGroupee([criteresDe("publicites")]), rechercheGmail(criteresDe("publicites")));
  assert.equal(
    decodeURIComponent(lienGmailGroupe([criteresDe("publicites")]).split("#search/")[1]),
    rechercheGmail(criteresDe("publicites")),
  );
});

test("les messageries ont un identifiant unique et une adresse en https, sauf « autre »", () => {
  const ids = MESSAGERIES.map((messagerie) => messagerie.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids[0], "gmail");
  for (const messagerie of MESSAGERIES) {
    if (messagerie.id === "autre") assert.equal(messagerie.adresse, null);
    else assert.match(messagerie.adresse, /^https:\/\/[a-z.]+\//);
  }
});

test("le bilan déclaré compte la recherche groupée au poids moyen", () => {
  const bilan = bilanDeclare(CATALOGUE, { groupe: 10, publicites: 2 });
  assert.deepEqual(bilan.categories, [
    { id: "publicites", nombre: 2, poids: 2 * POIDS_MOYEN },
    { id: "groupe", nombre: 10, poids: 10 * POIDS_MOYEN },
  ]);
});
