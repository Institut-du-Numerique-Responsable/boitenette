import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const SRC = new URL("../site/src/", import.meta.url);
const accueil = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");

test("chaque module du site sert à l'interface en ligne", () => {
  const utiles = new Set();
  const suivre = (url) => {
    if (utiles.has(url.href)) return;
    utiles.add(url.href);
    for (const [, chemin] of readFileSync(url, "utf8").matchAll(/from "(\.[^"]+)"/g)) suivre(new URL(chemin, url));
  };
  suivre(new URL("interface/app.js", SRC));
  const tous = readdirSync(SRC, { recursive: true }).filter((f) => f.endsWith(".js")).map((f) => new URL(f, SRC).href);
  assert.deepEqual(tous.filter((f) => !utiles.has(f)), []);
});

test("la description de l'accueil dit que la personne supprime elle-même", () => {
  const description = accueil.match(/name="description" content="([^"]+)"/)[1];
  assert.match(description, /vous-même/);
  assert.doesNotMatch(description, /met(s)? à la corbeille|les met /);
});
