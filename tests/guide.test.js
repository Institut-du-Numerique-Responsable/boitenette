import test from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE } from "../site/src/catalogue.js";
import { MESSAGERIES, POIDS_MOYEN, bilanDeclare, lienGmail, lireNombre, lireTaille, poidsMesure, rechercheGmail, rechercheTexte } from "../site/src/guide.js";
import { rechercheOutlook } from "../site/src/fournisseurs/requete-outlook.js";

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
    { id: "volumineux", nombre: 3, poids: 48_000_000 },
    { id: "publicites", nombre: 1000, poids: 1000 * POIDS_MOYEN },
  ]);
  assert.equal(bilan.nombre, 1003);
  assert.equal(bilan.poids, 48_000_000 + 75_000_000);
});

import { lienGmailGroupe, rechercheGroupee } from "../site/src/guide.js";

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

// 20 décembre 2026 : 180 jours plus tôt tombe le 23 juin 2026.
const MAINTENANT = Date.UTC(2026, 11, 20, 9);

test("la recherche Outlook donne la taille en octets et une date limite", () => {
  assert.equal(rechercheOutlook(criteresDe("volumineux"), MAINTENANT), "size>10000000 received<2025-12-20");
});

test("la recherche Outlook remplace les catégories de Gmail par des mots et des expéditeurs", () => {
  assert.equal(rechercheOutlook(criteresDe("publicites"), MAINTENANT),
    "(désabonner OR unsubscribe OR newsletter) received<2025-12-20");
  assert.equal(rechercheOutlook(criteresDe("reseaux"), MAINTENANT),
    "from:(linkedin OR facebook OR instagram OR twitter OR tiktok OR snapchat OR pinterest) received<2026-06-23");
});

test("la recherche Outlook des livraisons réunit expéditeurs, objet et absence de pièce jointe", () => {
  assert.equal(rechercheOutlook(criteresDe("livraisons"), MAINTENANT),
    "from:(colissimo OR chronopost OR mondialrelay OR dpd OR dhl OR ups OR fedex OR gls OR relaiscolis OR amazon OR cdiscount OR vinted OR zalando) "
    + "subject:(colis OR livraison OR livre OR expedie OR expedition OR suivi) hasattachments:no received<2026-06-23");
});

test("la recherche Outlook des invitations vise le fichier joint", () => {
  assert.equal(rechercheOutlook(criteresDe("invitations"), MAINTENANT), "attachmentnames:.ics received<2026-06-23");
});

test("la recherche Outlook refuse un critère inconnu", () => {
  assert.throws(() => rechercheOutlook({ couleur: "bleu" }, MAINTENANT), /Critère inconnu/);
});

test("Outlook.com et Microsoft 365 sont deux messageries distinctes, avec la même syntaxe", () => {
  const outlook = MESSAGERIES.find((m) => m.id === "outlook");
  const o365 = MESSAGERIES.find((m) => m.id === "o365");
  assert.equal(outlook.adresse, "https://outlook.live.com/mail/");
  assert.equal(o365.adresse, "https://outlook.office.com/mail/");
  assert.equal(outlook.syntaxe, "outlook");
  assert.equal(o365.syntaxe, "outlook");
});

test("une recherche à copier existe pour Outlook, pas pour les messageries sans syntaxe connue", () => {
  const o365 = MESSAGERIES.find((m) => m.id === "o365");
  const orange = MESSAGERIES.find((m) => m.id === "orange");
  assert.equal(rechercheTexte(o365, criteresDe("invitations"), MAINTENANT), "attachmentnames:.ics received<2026-06-23");
  assert.equal(rechercheTexte(orange, criteresDe("invitations"), MAINTENANT), null);
});

test("chaque type du catalogue se traduit en recherche Gmail et en recherche Outlook", () => {
  for (const categorie of CATALOGUE.categories) {
    assert.ok(rechercheGmail(categorie.criteres).length > 0);
    assert.match(rechercheOutlook(categorie.criteres, MAINTENANT), /received<\d{4}-\d{2}-\d{2}$/);
  }
});

test("la recherche Outlook borne la taille des deux côtés", () => {
  assert.equal(rechercheOutlook(criteresDe("lourds"), MAINTENANT), "size:1000000..10000000 received<2025-12-20");
});

test("le bilan compte 3 Mo par email de 1 à 10 Mo", () => {
  assert.deepEqual(bilanDeclare(CATALOGUE, { lourds: 10 }).categories, [{ id: "lourds", nombre: 10, poids: 30_000_000 }]);
});

test("une taille saisie se lit en octets, virgule ou point admis", () => {
  assert.equal(lireTaille("12,4", "Go"), 12_400_000_000);
  assert.equal(lireTaille("850", "Mo"), 850_000_000);
  assert.equal(lireTaille(" 3.25 ", "Go"), 3_250_000_000);
  assert.equal(lireTaille("", "Go"), null);
  assert.equal(lireTaille("abc", "Mo"), null);
  assert.equal(lireTaille("-2", "Go"), null);
});

test("le poids mesuré est l'écart entre l'espace occupé avant et après", () => {
  assert.equal(poidsMesure({ avant: "12,4", apres: "11,9", unite: "Go" }), 500_000_000);
  assert.equal(poidsMesure({ avant: "12,4", apres: "", unite: "Go" }), null);
  assert.equal(poidsMesure({ avant: "11", apres: "12", unite: "Go" }), null);
  assert.equal(poidsMesure({ avant: "12", apres: "12", unite: "Go" }), null);
  assert.equal(poidsMesure(undefined), null);
});

import { APPAREILS, parCopie } from "../site/src/guide.js";

test("sur téléphone, Gmail passe par la recherche à copier ; sur ordinateur, par le lien", () => {
  const de = (id) => MESSAGERIES.find((m) => m.id === id);
  assert.deepEqual(APPAREILS, ["ordinateur", "telephone"]);
  assert.equal(parCopie(de("gmail"), "ordinateur"), false);
  assert.equal(parCopie(de("gmail"), "telephone"), true);
  assert.equal(parCopie(de("o365"), "ordinateur"), true);
  assert.equal(parCopie(de("outlook"), "telephone"), true);
  assert.equal(parCopie(de("orange"), "telephone"), false);
});
