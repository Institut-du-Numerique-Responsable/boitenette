import { test } from "node:test";
import assert from "node:assert/strict";
import { etatDepart, etatInitial, transition } from "../site/src/etat.js";
import { nombre } from "../site/src/moteur.js";

function analyseDeTest() {
  return {
    categories: [
      { id: "publicites", poidsParId: new Map([["a", 35_000], ["b", 10_000]]), tronque: false },
      { id: "reseaux", poidsParId: new Map(), tronque: false },
    ],
  };
}

function enchainer(...actions) {
  return actions.reduce(transition, etatInitial());
}

function auChoix(...actions) {
  return enchainer(
    { type: "ANALYSE_DEMARREE" },
    { type: "ANALYSE_TERMINEE", analyse: analyseDeTest() },
    ...actions,
  );
}

test("l'état initial est l'accueil, sans analyse ni bilan", () => {
  const etat = etatInitial();
  assert.equal(etat.ecran, "accueil");
  assert.equal(etat.analyse, null);
  assert.equal(etat.bilan, null);
  assert.equal(etat.coches.size, 0);
});

test("aucune catégorie n'est cochée après l'analyse", () => {
  const etat = auChoix();
  assert.equal(etat.ecran, "choix");
  assert.equal(etat.coches.size, 0);
});

test("basculer une catégorie la coche puis la décoche", () => {
  const coche = auChoix({ type: "CATEGORIE_BASCULEE", id: "publicites" });
  assert.deepEqual([...coche.coches], ["publicites"]);
  const decoche = transition(coche, { type: "CATEGORIE_BASCULEE", id: "publicites" });
  assert.equal(decoche.coches.size, 0);
});

test("la confirmation est refusée sans catégorie cochée", () => {
  const avant = auChoix();
  const apres = transition(avant, { type: "CONFIRMATION_DEMANDEE" });
  assert.equal(apres, avant);
});

test("la confirmation est refusée si les catégories cochées sont vides", () => {
  const avant = auChoix({ type: "CATEGORIE_BASCULEE", id: "reseaux" });
  const apres = transition(avant, { type: "CONFIRMATION_DEMANDEE" });
  assert.equal(apres, avant);
});

test("la confirmation s'ouvre avec une catégorie cochée non vide", () => {
  const etat = auChoix({ type: "CATEGORIE_BASCULEE", id: "publicites" }, { type: "CONFIRMATION_DEMANDEE" });
  assert.equal(etat.ecran, "confirmation");
});

test("refuser la confirmation ramène au choix avec les mêmes cases", () => {
  const etat = auChoix(
    { type: "CATEGORIE_BASCULEE", id: "publicites" },
    { type: "CONFIRMATION_DEMANDEE" },
    { type: "CONFIRMATION_REFUSEE" },
  );
  assert.equal(etat.ecran, "choix");
  assert.deepEqual([...etat.coches], ["publicites"]);
});

test("retirer un email met à jour l'analyse de l'état", () => {
  const etat = auChoix({ type: "EMAIL_RETIRE", categorieId: "publicites", emailId: "a" });
  assert.equal(nombre(etat.analyse.categories[0]), 1);
});

test("une transition illégale laisse l'état intact", () => {
  const avant = etatInitial();
  assert.equal(transition(avant, { type: "NETTOYAGE_DEMARRE" }), avant);
  assert.equal(transition(avant, { type: "CATEGORIE_BASCULEE", id: "publicites" }), avant);
  assert.equal(transition(avant, { type: "INCONNUE" }), avant);
});

test("le nettoyage mène au bilan, puis l'annulation est notée", () => {
  const bilan = { categories: [], reussis: ["a"], echecs: [], restants: [], interrompu: false };
  const etat = auChoix(
    { type: "CATEGORIE_BASCULEE", id: "publicites" },
    { type: "CONFIRMATION_DEMANDEE" },
    { type: "NETTOYAGE_DEMARRE" },
    { type: "PROGRESSION", fait: 1, total: 2, libelle: "x" },
    { type: "NETTOYAGE_TERMINE", bilan },
  );
  assert.equal(etat.ecran, "bilan");
  assert.equal(etat.bilan, bilan);
  assert.equal(etat.annule, false);
  assert.equal(etat.progression, null);
  assert.equal(transition(etat, { type: "ANNULATION_TERMINEE" }).annule, true);
});

test("une erreur pendant l'analyse ramène à l'accueil avec le message", () => {
  const etat = enchainer({ type: "ANALYSE_DEMARREE" }, { type: "ERREUR", message: "panne" });
  assert.equal(etat.ecran, "accueil");
  assert.equal(etat.erreur, "panne");
});

test("RETOUR_ACCUEIL efface l'analyse et le bilan", () => {
  const etat = auChoix({ type: "RETOUR_ACCUEIL" });
  assert.deepEqual(etat, etatInitial());
});

test("RETOUR_ACCUEIL est refusé pendant le nettoyage : le bilan doit s'afficher", () => {
  const pendant = auChoix(
    { type: "CATEGORIE_BASCULEE", id: "publicites" },
    { type: "CONFIRMATION_DEMANDEE" },
    { type: "NETTOYAGE_DEMARRE" },
  );
  assert.equal(pendant.ecran, "nettoyage");
  assert.equal(transition(pendant, { type: "RETOUR_ACCUEIL" }), pendant);
});

test("une annulation incomplète garde le bilan et signale l'erreur", () => {
  const bilan = { categories: [], reussis: ["a", "b"], echecs: [], restants: [], interrompu: false };
  const auBilan = auChoix(
    { type: "CATEGORIE_BASCULEE", id: "publicites" },
    { type: "CONFIRMATION_DEMANDEE" },
    { type: "NETTOYAGE_DEMARRE" },
    { type: "NETTOYAGE_TERMINE", bilan },
  );
  const partiel = transition(auBilan, { type: "ANNULATION_TERMINEE", echecs: 1, message: "échec partiel" });
  assert.equal(partiel.annule, false);
  assert.equal(partiel.erreur, "échec partiel");
  const complet = transition(partiel, { type: "ANNULATION_TERMINEE", echecs: 0 });
  assert.equal(complet.annule, true);
  assert.equal(complet.erreur, null);
});

test("l'analyse retient son mode, tutoriel par défaut, jusqu'au bilan", () => {
  assert.equal(transition(etatInitial(), { type: "ANALYSE_DEMARREE" }).mode, "demo");
  const gmail = transition(etatInitial(), { type: "ANALYSE_DEMARREE", mode: "gmail" });
  assert.equal(gmail.mode, "gmail");
  const choix = transition(gmail, { type: "ANALYSE_TERMINEE", analyse: { categories: [] } });
  assert.equal(choix.mode, "gmail");
  assert.equal(transition(choix, { type: "RETOUR_ACCUEIL" }).mode, null);
});

test("une erreur de connexion s'affiche sur l'accueil sans changer d'écran", () => {
  const etat = transition(etatInitial(), { type: "ERREUR", message: "fenêtre bloquée" });
  assert.equal(etat.ecran, "accueil");
  assert.equal(etat.erreur, "fenêtre bloquée");
});

test("le parcours sans connexion va de l'accueil au guide, puis au bilan déclaré", () => {
  const guide = transition(etatInitial(), { type: "GUIDE_OUVERT" });
  assert.equal(guide.ecran, "guide");
  assert.equal(guide.mode, "guide");
  const bilan = transition(guide, { type: "BILAN_DECLARE", declare: { publicites: 12 } });
  assert.equal(bilan.ecran, "bilanGuide");
  assert.deepEqual(bilan.declare, { publicites: 12 });
  const retour = transition(bilan, { type: "RETOUR_GUIDE" });
  assert.equal(retour.ecran, "guide");
  assert.deepEqual(retour.declare, { publicites: 12 });
  // Recommencer depuis le guide vide les nombres et reste sur le guide.
  const neuf = transition(retour, { type: "RETOUR_ACCUEIL" });
  assert.equal(neuf.ecran, "guide");
  assert.deepEqual(neuf.declare, {});
});

test("l'outil s'ouvre sur le guide, sans écran d'accueil à franchir", () => {
  const depart = etatDepart();
  assert.equal(depart.ecran, "guide");
  assert.equal(depart.mode, "guide");
  assert.equal(depart.messagerie, "gmail");
  assert.deepEqual(depart.declare, {});
});

test("un bilan déclaré sans aucun nombre reste sur le guide avec un message", () => {
  const guide = transition(etatInitial(), { type: "GUIDE_OUVERT" });
  const etat = transition(guide, { type: "BILAN_DECLARE", declare: { publicites: 0 }, messageVide: "aucun nombre" });
  assert.equal(etat.ecran, "guide");
  assert.equal(etat.erreur, "aucun nombre");
});

test("le guide retient la messagerie choisie et les nombres déjà notés", () => {
  const guide = transition(etatInitial(), { type: "GUIDE_OUVERT" });
  assert.equal(guide.messagerie, "gmail");
  const etat = transition(guide, { type: "MESSAGERIE_CHOISIE", id: "outlook", declare: { publicites: 3 } });
  assert.equal(etat.ecran, "guide");
  assert.equal(etat.messagerie, "outlook");
  assert.deepEqual(etat.declare, { publicites: 3 });
  assert.equal(transition(etatInitial(), { type: "MESSAGERIE_CHOISIE", id: "outlook", declare: {} }).messagerie, "gmail");
});

test("le guide garde la mesure avant et après, et ouvre le bilan sur une mesure seule", () => {
  const guide = transition(etatInitial(), { type: "GUIDE_OUVERT" });
  assert.deepEqual(guide.mesure, { avant: "", apres: "", unite: "Go" });
  const mesure = { avant: "12,4", apres: "11,9", unite: "Go" };
  const change = transition(guide, { type: "MESSAGERIE_CHOISIE", id: "o365", declare: {}, mesure });
  assert.deepEqual(change.mesure, mesure);
  const bilan = transition(change, { type: "BILAN_DECLARE", declare: {}, mesure, poidsMesure: 500_000_000, messageVide: "rien" });
  assert.equal(bilan.ecran, "bilanGuide");
  assert.deepEqual(bilan.mesure, mesure);
});

test("sans nombre ni mesure valable, le guide reste affiché avec un message", () => {
  const guide = transition(etatInitial(), { type: "GUIDE_OUVERT" });
  const etat = transition(guide, { type: "BILAN_DECLARE", declare: {}, mesure: { avant: "1", apres: "", unite: "Go" }, poidsMesure: null, messageVide: "rien" });
  assert.equal(etat.ecran, "guide");
  assert.equal(etat.erreur, "rien");
  assert.equal(etat.mesure.avant, "1");
});

test("sur téléphone, l'outil s'ouvre sur le guide en mode téléphone", () => {
  assert.equal(etatDepart().appareil, "ordinateur");
  assert.equal(etatDepart("telephone").appareil, "telephone");
});

test("changer d'appareil garde la messagerie, les nombres et la mesure", () => {
  const guide = transition(etatDepart(), { type: "MESSAGERIE_CHOISIE", id: "o365", declare: {} });
  const mesure = { avant: "12", apres: "11", unite: "Go" };
  const etat = transition(guide, { type: "APPAREIL_CHOISI", id: "telephone", declare: { publicites: 7 }, mesure });
  assert.equal(etat.appareil, "telephone");
  assert.equal(etat.messagerie, "o365");
  assert.deepEqual(etat.declare, { publicites: 7 });
  assert.deepEqual(etat.mesure, mesure);
  assert.equal(transition(etat, { type: "APPAREIL_CHOISI", id: "montre", declare: {} }), etat);
});

test("recommencer le guide garde l'appareil", () => {
  const etat = transition(etatDepart("telephone"), { type: "RETOUR_ACCUEIL" });
  assert.equal(etat.appareil, "telephone");
  assert.equal(etat.ecran, "guide");
});
