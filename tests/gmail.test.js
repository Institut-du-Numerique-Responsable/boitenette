import { test } from "node:test";
import assert from "node:assert/strict";
import { creerFournisseurGmail } from "../site/src/fournisseurs/gmail.js";
import { ErreurApi } from "../site/src/fournisseurs/file-appels.js";

const BASE = "https://gmail.googleapis.com/gmail/v1/users/me";

// Faux « appeler » : chaque appel passe par repondre(url, options).
function banc(repondre) {
  const appels = [];
  const appeler = async (url, options = {}) => {
    appels.push({ url: new URL(url), options });
    return repondre(new URL(url), options);
  };
  return { gmail: creerFournisseurGmail({ appeler }), appels };
}

test("listerIds pagine jusqu'au bout et demande les seuls identifiants", async () => {
  const { gmail, appels } = banc((url) => (url.searchParams.get("pageToken")
    ? { messages: [{ id: "c" }] }
    : { messages: [{ id: "a" }, { id: "b" }], nextPageToken: "p2" }));
  const resultat = await gmail.listerIds({ categorieGmail: "social", ageMinJours: 180 });
  assert.deepEqual(resultat, { ids: ["a", "b", "c"], tronque: false });
  assert.equal(appels[0].url.origin + appels[0].url.pathname, `${BASE}/messages`);
  assert.equal(appels[0].url.searchParams.get("maxResults"), "500");
  assert.equal(appels[0].url.searchParams.get("fields"), "messages/id,nextPageToken");
  assert.ok(appels[0].url.searchParams.get("q").startsWith("category:social older_than:180d"));
  assert.equal(appels[0].options.cout, 5);
});

test("listerIds s'arrête au plafond et le signale", async () => {
  const { gmail, appels } = banc(() => ({ messages: [{ id: "a" }, { id: "b" }], nextPageToken: "encore" }));
  assert.deepEqual(await gmail.listerIds({ ageMinJours: 1 }, { plafond: 3 }), { ids: ["a", "b", "a"], tronque: true });
  assert.equal(appels.length, 2);
});

test("listerIds accepte une boîte sans résultat", async () => {
  const { gmail } = banc(() => ({}));
  assert.deepEqual(await gmail.listerIds({ ageMinJours: 1 }), { ids: [], tronque: false });
});

test("lireEmails renvoie expéditeur, objet, date et taille, et saute les emails disparus", async () => {
  const { gmail, appels } = banc((url) => {
    if (url.pathname.endsWith("/absent")) throw new ErreurApi("introuvable", 404);
    return {
      id: "m1", sizeEstimate: 2_500_000, internalDate: "1700000000000",
      payload: { headers: [{ name: "Subject", value: "Bonjour" }, { name: "from", value: "Ada <ada@example.org>" }] },
    };
  });
  assert.deepEqual(await gmail.lireEmails(["m1", "absent"]), [
    { id: "m1", expediteur: "Ada <ada@example.org>", objet: "Bonjour", date: 1_700_000_000_000, taille: 2_500_000 },
  ]);
  assert.equal(appels[0].url.searchParams.get("format"), "metadata");
  assert.deepEqual(appels[0].url.searchParams.getAll("metadataHeaders"), ["From", "Subject"]);
  assert.equal(appels[0].options.cout, 20);
});

test("mettreALaCorbeille pose le libellé TRASH par lot", async () => {
  const { gmail, appels } = banc(() => null);
  assert.deepEqual(await gmail.mettreALaCorbeille(["a", "b"]), { reussis: ["a", "b"], echecs: [] });
  assert.equal(appels.length, 1);
  assert.equal(appels[0].url.pathname, "/gmail/v1/users/me/messages/batchModify");
  assert.deepEqual(appels[0].options.body, { ids: ["a", "b"], addLabelIds: ["TRASH"] });
  assert.equal(appels[0].options.cout, 50);
});

test("si Gmail refuse le lot, la corbeille passe email par email et s'en souvient", async () => {
  const { gmail, appels } = banc((url) => {
    if (url.pathname.endsWith("/batchModify")) throw new ErreurApi("refus", 400);
    if (url.pathname.endsWith("/b/trash")) throw new ErreurApi("introuvable", 404);
    return { id: "x" };
  });
  assert.deepEqual(await gmail.mettreALaCorbeille(["a", "b"]), { reussis: ["a"], echecs: ["b"] });
  await gmail.mettreALaCorbeille(["c"]);
  assert.equal(appels.filter((a) => a.url.pathname.endsWith("/batchModify")).length, 1);
  assert.equal(appels.at(-1).url.pathname, "/gmail/v1/users/me/messages/c/trash");
  assert.equal(appels.at(-1).options.cout, 20);
});

test("sortirDeLaCorbeille retire le libellé TRASH par lot", async () => {
  const { gmail, appels } = banc(() => null);
  assert.deepEqual(await gmail.sortirDeLaCorbeille(["a"]), { reussis: ["a"], echecs: [] });
  assert.deepEqual(appels[0].options.body, { ids: ["a"], removeLabelIds: ["TRASH"] });
});

test("un jeton expiré remonte à l'appelant", async () => {
  const { gmail } = banc(() => { throw new ErreurApi("jeton-expire", 401); });
  await assert.rejects(gmail.mettreALaCorbeille(["a"]), (e) => e.code === "jeton-expire");
  await assert.rejects(gmail.lireEmails(["a"]), (e) => e.code === "jeton-expire");
});

test("une liste vide ne déclenche aucun appel", async () => {
  const { gmail, appels } = banc(() => null);
  assert.deepEqual(await gmail.mettreALaCorbeille([]), { reussis: [], echecs: [] });
  assert.equal(appels.length, 0);
});
