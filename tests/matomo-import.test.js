import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const source = readFileSync(new URL("../infra/matomo-import.sh", import.meta.url), "utf8");

// Le script tourne dans un dossier temporaire, avec le PATH réduit que cron donne aux tâches.
function serveur(t, { echecSur = "" } = {}) {
  const racine = mkdtempSync(join(tmpdir(), "boitenette-"));
  t.after(() => rmSync(racine, { recursive: true, force: true }));
  for (const dossier of ["etc", "run", "usr/sbin", "var/log/nginx"]) mkdirSync(join(racine, dossier), { recursive: true });
  writeFileSync(join(racine, "etc/boitenette-matomo-import.env"), "IDSITE=12\n");
  writeFileSync(join(racine, "etc/boitenette-matomo-auth.ini"), "[auth]\n");
  // Faux runuser : garde ce qu'il reçoit, échoue si le journal contient « echecSur ».
  writeFileSync(join(racine, "usr/sbin/runuser"), `#!/bin/bash
contenu=$(cat)
[[ -n "${echecSur}" && "$contenu" == *"${echecSur}"* ]] && exit 1
echo "$contenu" >> "${racine}/recu"
`, { mode: 0o755 });
  const script = join(racine, "import.sh");
  writeFileSync(script, source.replaceAll(/(?<![\w}])\/(etc|run|usr\/sbin|var\/log\/nginx)\//g, `${racine}/$1/`)
    .replaceAll("/var/log/nginx ", `${racine}/var/log/nginx `));
  const journaux = join(racine, "var/log/nginx");
  return {
    ecrire(nom, contenu, jours = 0) {
      const fichier = join(journaux, nom);
      writeFileSync(fichier, contenu, { mode: 0o644 });
      const date = new Date(Date.now() - jours * 86400000);
      utimesSync(fichier, date, date);
    },
    lancer: () => spawnSync("/bin/bash", [script], { env: { PATH: "/usr/bin:/bin" }, encoding: "utf8" }),
    recu: () => existsSync(join(racine, "recu")) ? readFileSync(join(racine, "recu"), "utf8") : "",
    restes: () => readdirSync(journaux).sort(),
    droits: nom => statSync(join(journaux, nom)).mode & 0o777,
  };
}

test("importe le journal avec le PATH de cron, puis le supprime", t => {
  const s = serveur(t);
  s.ecrire("boitenette-access.log", "visite\n");
  const { status, stderr } = s.lancer();
  assert.equal(status, 0, stderr);
  assert.equal(s.recu(), "visite\n");
  assert.deepEqual(s.restes(), []);
});

test("reprend les journaux restés d'un import en échec, même sans nouvelle visite", t => {
  const s = serveur(t);
  s.ecrire("boitenette-access.20261220014501.log", "");
  s.ecrire("boitenette-access.20261220014501.log.1", "ancienne\n");
  s.ecrire("boitenette-access.20261231160001.log", "recente\n");
  s.ecrire("boitenette-access.log.1", "rotation ordinaire\n");
  const { status, stderr } = s.lancer();
  assert.equal(status, 0, stderr);
  assert.equal(s.recu(), "ancienne\nrecente\n");
  assert.deepEqual(s.restes(), ["boitenette-access.log.1"]);
});

test("garde un journal en échec, ferme sa lecture et traite les autres", t => {
  const s = serveur(t, { echecSur: "panne" });
  s.ecrire("boitenette-access.20261230160001.log", "panne\n");
  s.ecrire("boitenette-access.20261231160001.log", "recente\n");
  assert.notEqual(s.lancer().status, 0);
  assert.equal(s.recu(), "recente\n");
  assert.deepEqual(s.restes(), ["boitenette-access.20261230160001.log"]);
  assert.equal(s.droits("boitenette-access.20261230160001.log"), 0o640);
});

test("supprime après 14 jours un journal que Matomo refuse toujours", t => {
  const s = serveur(t, { echecSur: "panne" });
  s.ecrire("boitenette-access.20261201160001.log.1", "panne\n", 15);
  s.ecrire("boitenette-access.20261212160001.log.1", "panne\n", 12);
  s.lancer();
  assert.deepEqual(s.restes(), ["boitenette-access.20261212160001.log.1"]);
});
