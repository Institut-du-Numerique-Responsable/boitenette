import { test } from "node:test";
import assert from "node:assert/strict";
import { creerFile, ErreurApi } from "../site/src/fournisseurs/file-appels.js";

function reponse(status, corps = {}, entetes = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (nom) => entetes[nom.toLowerCase()] ?? null },
    json: async () => corps,
  };
}

// Horloge simulée : attendre() avance le temps sans attendre vraiment.
function banc(reponses) {
  let temps = 0;
  const attentes = [];
  const appels = [];
  const file = creerFile({
    fetch: async (url, options) => {
      appels.push({ url, options, temps });
      const suivante = reponses.shift();
      if (suivante instanceof Error) throw suivante;
      return suivante;
    },
    attendre: async (ms) => { attentes.push(ms); temps += ms; },
    horloge: () => temps,
    jeton: () => "JETON",
  });
  return { file, appels, attentes };
}

test("un appel réussi renvoie le JSON et porte le jeton", async () => {
  const { file, appels } = banc([reponse(200, { a: 1 })]);
  assert.deepEqual(await file.appeler("https://x/y", { cout: 5 }), { a: 1 });
  assert.equal(appels[0].options.headers.Authorization, "Bearer JETON");
});

test("une réponse 204 renvoie null", async () => {
  const { file } = banc([reponse(204)]);
  assert.equal(await file.appeler("https://x/y", { cout: 50, method: "POST", body: { ids: [] } }), null);
});

test("un 429 est rejoué après le délai Retry-After", async () => {
  const { file, attentes, appels } = banc([reponse(429, {}, { "retry-after": "7" }), reponse(200, { ok: true })]);
  assert.deepEqual(await file.appeler("https://x/y", { cout: 5 }), { ok: true });
  assert.equal(appels.length, 2);
  assert.ok(attentes.includes(7000));
});

test("un 403 de quota est rejoué, un 403 d'autorisation ne l'est pas", async () => {
  const quota = { error: { errors: [{ reason: "userRateLimitExceeded" }] } };
  const a = banc([reponse(403, quota), reponse(200, { ok: 1 })]);
  assert.deepEqual(await a.file.appeler("https://x/y", { cout: 5 }), { ok: 1 });
  const b = banc([reponse(403, { error: { errors: [{ reason: "insufficientPermissions" }] } })]);
  await assert.rejects(b.file.appeler("https://x/y", { cout: 5 }), (e) => e instanceof ErreurApi && e.code === "refus");
  assert.equal(b.appels.length, 1);
});

test("une coupure réseau et un 503 sont rejoués avec une attente croissante", async () => {
  const { file, attentes } = banc([new TypeError("réseau"), reponse(503), reponse(200, { ok: 1 })]);
  await file.appeler("https://x/y", { cout: 5 });
  const reprises = attentes.filter((ms) => ms >= 1000);
  assert.deepEqual(reprises, [1000, 2000]);
});

test("après cinq échecs la file abandonne avec le code indisponible", async () => {
  const { file, appels } = banc([reponse(500), reponse(500), reponse(500), reponse(500), reponse(500)]);
  await assert.rejects(file.appeler("https://x/y", { cout: 5 }), (e) => e.code === "indisponible");
  assert.equal(appels.length, 5);
});

test("401 et 404 portent un code propre et ne sont pas rejoués", async () => {
  const a = banc([reponse(401)]);
  await assert.rejects(a.file.appeler("https://x/y", { cout: 5 }), (e) => e.code === "jeton-expire");
  const b = banc([reponse(404)]);
  await assert.rejects(b.file.appeler("https://x/y", { cout: 5 }), (e) => e.code === "introuvable");
  assert.equal(a.appels.length + b.appels.length, 2);
});

test("la file étale les appels sous 80 unités par seconde", async () => {
  const { file, appels } = banc([reponse(200), reponse(200), reponse(200)]);
  await Promise.all([1, 2, 3].map(() => file.appeler("https://x/y", { cout: 80 })));
  assert.deepEqual(appels.map((a) => a.temps), [0, 1000, 2000]);
});

test("un signal annulé arrête l'appel avant le réseau", async () => {
  const { file, appels } = banc([reponse(200)]);
  const controleur = new AbortController();
  controleur.abort();
  await assert.rejects(file.appeler("https://x/y", { cout: 5, signal: controleur.signal }), { name: "AbortError" });
  assert.equal(appels.length, 0);
});
