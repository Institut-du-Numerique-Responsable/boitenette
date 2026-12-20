// Fournisseur Gmail : même contrat que le fournisseur de démonstration.
//   listerIds(criteres, { plafond, signal })  → { ids, tronque }
//   lireEmails(ids, { signal })               → [{ id, expediteur, objet, date, taille }]
//   mettreALaCorbeille(ids, { signal })       → { reussis, echecs }
//   sortirDeLaCorbeille(ids, { signal })      → { reussis, echecs }
// « appeler » vient de la file d'appels, qui porte le jeton et le débit.
// Le fournisseur demande les seuls champs utiles et ne lit jamais le corps
// d'un email.
//
// Coûts en unités de quota : liste 5, lecture 20, lot 50, corbeille 20, sortie 5.

import { construireRequete } from "./requete-gmail.js";

const BASE = "https://gmail.googleapis.com/gmail/v1/users/me";
const TAILLE_PAGE = 500;

function entete(message, nom) {
  const trouve = (message.payload?.headers ?? []).find((h) => h.name.toLowerCase() === nom);
  return trouve?.value ?? "";
}

export function creerFournisseurGmail({ appeler }) {
  // La documentation de batchModify ne cite pas le libellé TRASH. Si Gmail
  // refuse le lot, le fournisseur passe email par email jusqu'à la fin.
  let parLots = true;

  async function unParUn(ids, action, cout, signal) {
    const reussis = [];
    const echecs = [];
    await Promise.all(ids.map(async (id) => {
      try {
        await appeler(`${BASE}/messages/${encodeURIComponent(id)}/${action}?fields=id`, { method: "POST", cout, signal });
        reussis.push(id);
      } catch (erreur) {
        if (erreur?.code !== "introuvable" && erreur?.code !== "refus") throw erreur;
        echecs.push(id);
      }
    }));
    // Promise.all rend la main dans l'ordre d'arrivée : on rétablit celui de la demande.
    const rang = new Map(ids.map((id, i) => [id, i]));
    const trier = (liste) => liste.sort((a, b) => rang.get(a) - rang.get(b));
    return { reussis: trier(reussis), echecs: trier(echecs) };
  }

  async function basculer(ids, { libelles, action, cout, signal }) {
    if (ids.length === 0) return { reussis: [], echecs: [] };
    if (parLots) {
      try {
        await appeler(`${BASE}/messages/batchModify`, { method: "POST", cout: 50, body: { ids, ...libelles }, signal });
        return { reussis: [...ids], echecs: [] };
      } catch (erreur) {
        if (erreur?.code !== "refus") throw erreur;
        parLots = false;
      }
    }
    return unParUn(ids, action, cout, signal);
  }

  return {
    async listerIds(criteres, { plafond = Infinity, signal } = {}) {
      const q = construireRequete(criteres);
      const ids = [];
      let page;
      do {
        const url = new URL(`${BASE}/messages`);
        url.searchParams.set("q", q);
        url.searchParams.set("maxResults", String(TAILLE_PAGE));
        url.searchParams.set("fields", "messages/id,nextPageToken");
        if (page) url.searchParams.set("pageToken", page);
        const reponse = await appeler(url.href, { cout: 5, signal });
        const recus = (reponse?.messages ?? []).map((message) => message.id);
        page = reponse?.nextPageToken;
        for (const id of recus) {
          if (ids.length >= plafond) return { ids, tronque: true };
          ids.push(id);
        }
        if (ids.length >= plafond && page) return { ids, tronque: true };
      } while (page);
      return { ids, tronque: false };
    },

    async lireEmails(ids, { signal } = {}) {
      const lus = await Promise.all(ids.map(async (id) => {
        const url = new URL(`${BASE}/messages/${encodeURIComponent(id)}`);
        url.searchParams.set("format", "metadata");
        url.searchParams.append("metadataHeaders", "From");
        url.searchParams.append("metadataHeaders", "Subject");
        url.searchParams.set("fields", "id,sizeEstimate,internalDate,payload/headers");
        try {
          const message = await appeler(url.href, { cout: 20, signal });
          return {
            id,
            expediteur: entete(message, "from"),
            objet: entete(message, "subject"),
            date: Number(message.internalDate),
            taille: message.sizeEstimate ?? 0,
          };
        } catch (erreur) {
          // L'email a disparu entre l'analyse et la lecture : on l'ignore.
          if (erreur?.code === "introuvable") return null;
          throw erreur;
        }
      }));
      return lus.filter(Boolean);
    },

    mettreALaCorbeille(ids, { signal } = {}) {
      return basculer(ids, { libelles: { addLabelIds: ["TRASH"] }, action: "trash", cout: 20, signal });
    },

    sortirDeLaCorbeille(ids, { signal } = {}) {
      return basculer(ids, { libelles: { removeLabelIds: ["TRASH"] }, action: "untrash", cout: 5, signal });
    },
  };
}
