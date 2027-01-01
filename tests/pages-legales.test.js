import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = (chemin) => readFileSync(new URL(`../site/${chemin}`, import.meta.url), "utf8");

test("chaque page mène aux cookies et aux informations légales", () => {
  for (const [chemin, racine] of [["index.html", ""], ...["questions", "mentions-legales", "confidentialite", "accessibilite"].map((d) => [`${d}/index.html`, "../"])]) {
    const pied = page(chemin).split("<footer")[1];
    for (const lien of ["mentions-legales/", "confidentialite/", "confidentialite/#cookies", "accessibilite/"]) {
      assert.ok(pied.includes(`href="${racine}${lien}"`), `${chemin} : ${lien}`);
    }
  }
  assert.match(page("confidentialite/index.html"), /<h2 id="cookies">/);
});
