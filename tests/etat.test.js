import { test } from "node:test";
import assert from "node:assert/strict";
import { etatDepart, transition } from "../site/src/etat.js";

test("le parcours va du guide au bilan déclaré, puis revient au guide", () => {
  const guide = etatDepart();
  const bilan = transition(guide, { type: "BILAN_DECLARE", declare: { publicites: 12 } });
  assert.equal(bilan.ecran, "bilanGuide");
  assert.deepEqual(bilan.declare, { publicites: 12 });
  const retour = transition(bilan, { type: "RETOUR_GUIDE" });
  assert.equal(retour.ecran, "guide");
  assert.deepEqual(retour.declare, { publicites: 12 });
  // Recommencer vide les nombres et reste sur le guide.
  const neuf = transition(retour, { type: "RECOMMENCER" });
  assert.equal(neuf.ecran, "guide");
  assert.deepEqual(neuf.declare, {});
});

test("l'outil s'ouvre sur le guide, sans écran d'accueil à franchir", () => {
  const depart = etatDepart();
  assert.equal(depart.ecran, "guide");
  assert.equal(depart.messagerie, "gmail");
  assert.deepEqual(depart.declare, {});
});

test("un bilan déclaré sans aucun nombre reste sur le guide avec un message", () => {
  const guide = etatDepart();
  const etat = transition(guide, { type: "BILAN_DECLARE", declare: { publicites: 0 }, messageVide: "aucun nombre" });
  assert.equal(etat.ecran, "guide");
  assert.equal(etat.erreur, "aucun nombre");
});

test("le guide retient la messagerie choisie et les nombres déjà notés", () => {
  const guide = etatDepart();
  assert.equal(guide.messagerie, "gmail");
  const etat = transition(guide, { type: "MESSAGERIE_CHOISIE", id: "outlook", declare: { publicites: 3 } });
  assert.equal(etat.ecran, "guide");
  assert.equal(etat.messagerie, "outlook");
  assert.deepEqual(etat.declare, { publicites: 3 });
  assert.equal(transition({ ...guide, ecran: "bilanGuide" }, { type: "MESSAGERIE_CHOISIE", id: "outlook", declare: {} }).messagerie, "gmail");
});

test("le guide garde la mesure avant et après, et ouvre le bilan sur une mesure seule", () => {
  const guide = etatDepart();
  assert.deepEqual(guide.mesure, { avant: "", apres: "", unite: "Go" });
  const mesure = { avant: "12,4", apres: "11,9", unite: "Go" };
  const change = transition(guide, { type: "MESSAGERIE_CHOISIE", id: "o365", declare: {}, mesure });
  assert.deepEqual(change.mesure, mesure);
  const bilan = transition(change, { type: "BILAN_DECLARE", declare: {}, mesure, poidsMesure: 500_000_000, messageVide: "rien" });
  assert.equal(bilan.ecran, "bilanGuide");
  assert.deepEqual(bilan.mesure, mesure);
});

test("sans nombre ni mesure valable, le guide reste affiché avec un message", () => {
  const guide = etatDepart();
  const etat = transition(guide, { type: "BILAN_DECLARE", declare: {}, mesure: { avant: "1", apres: "", unite: "Go" }, poidsMesure: null, messageVide: "rien" });
  assert.equal(etat.ecran, "guide");
  assert.equal(etat.erreur, "rien");
  assert.equal(etat.mesure.avant, "1");
});

test("une transition illégale laisse l'état intact", () => {
  const depart = etatDepart();
  assert.equal(transition(depart, { type: "RETOUR_GUIDE" }), depart);
  assert.equal(transition(depart, { type: "INCONNUE" }), depart);
});
