import test from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE } from "../site/src/catalogue.js";
import { TEXTES } from "../site/src/textes/fr.js";

// Document minimal : les écrans ne se servent que de ces méthodes.
class Noeud {
  constructor(balise) { this.balise = balise; this.attributs = {}; this.enfants = []; }
  setAttribute(nom, valeur) { this.attributs[nom] = String(valeur); }
  addEventListener() {}
  append(enfant) { this.enfants.push(enfant); }
  replaceChildren(...enfants) { this.enfants = enfants; this.dessins = (this.dessins ?? 0) + 1; }
  tous(balise) { return this.enfants.filter((e) => e instanceof Noeud).flatMap((e) => [...(e.balise === balise ? [e] : []), ...e.tous(balise)]); }
  get texte() { return this.enfants.map((e) => (e instanceof Noeud ? e.texte : String(e))).join(""); }
}
globalThis.document = { createElement: (balise) => new Noeud(balise), getElementById: () => null };
const { rendreBilanGuide, rendreGuide } = await import("../site/src/interface/ecrans.js");

const ID = CATALOGUE.categories[0].id;
const etat = (messagerie = "gmail") => ({ messagerie, declare: { [ID]: 12 }, mesure: {} });
const guide = (messagerie) => rendreGuide(etat(messagerie), { groupe: new Set() }, {});

test("RGAA 11.2 : l'étiquette visible nomme chaque case, sans aria-label", () => {
  const cases = guide().tous("input").filter((e) => e.attributs.type === "checkbox");
  assert.equal(cases.length, CATALOGUE.categories.length);
  for (const e of cases) assert.equal(e.attributs["aria-label"], undefined, e.attributs.id);
});

test("RGAA 11.1 : chaque champ de nombre a un title identique à son nom", () => {
  const champs = guide().tous("input").filter((e) => e.attributs.id?.startsWith("nombre-"));
  assert.equal(champs.length, CATALOGUE.categories.length);
  for (const e of champs) assert.equal(e.attributs.title, e.attributs["aria-label"], e.attributs.id);
});

test("RGAA 5.4 : chaque tableau a un titre", () => {
  const ecrans = [guide("gmail"), guide("outlook"), rendreBilanGuide(etat(), {}, {})];
  for (const ecran of ecrans) {
    const tableaux = ecran.tous("table");
    assert.equal(tableaux.length, 1);
    assert.equal(tableaux[0].enfants[0].balise, "caption");
    assert.ok(tableaux[0].enfants[0].texte.length > 0);
  }
});

test("le lien d'évitement ne redessine pas l'écran : les nombres saisis restent", async () => {
  const principal = new Noeud("main");
  const ecoutes = {};
  document.querySelector = () => principal;
  globalThis.window = { addEventListener: (type, f) => { ecoutes[type] = f; }, scrollTo() {} };
  await import("../site/src/interface/app.js");
  assert.equal(principal.dessins, 1);
  ecoutes.popstate?.();
  ecoutes.hashchange?.();
  assert.equal(principal.dessins, 1);
});
