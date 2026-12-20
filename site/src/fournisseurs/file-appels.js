// File unique des appels à l'API Gmail.
// - Débit : 80 unités de quota par seconde, soit 80 % des 6 000 unités par
//   minute que Google accorde à chaque personne.
// - Quatre appels simultanés au plus.
// - Nouvelle tentative, avec attente croissante, sur 429, 5xx, 403 de quota et
//   coupure réseau. La file respecte l'en-tête Retry-After.
// - Cinq tentatives, puis l'erreur « indisponible » remonte à l'appelant.

export class ErreurApi extends Error {
  constructor(code, status) {
    super(`Appel refusé : ${code}`);
    this.name = "ErreurApi";
    this.code = code;
    this.status = status;
  }
}

const QUOTA_DEPASSE = new Set(["rateLimitExceeded", "userRateLimitExceeded", "RESOURCE_EXHAUSTED"]);

function attendreVraiment(ms, signal) {
  return new Promise((resoudre, rejeter) => {
    signal?.throwIfAborted();
    const surAnnulation = () => {
      clearTimeout(minuteur);
      rejeter(signal.reason);
    };
    const minuteur = setTimeout(() => {
      signal?.removeEventListener("abort", surAnnulation);
      resoudre();
    }, ms);
    signal?.addEventListener("abort", surAnnulation, { once: true });
  });
}

async function lireJson(reponse) {
  try {
    return await reponse.json();
  } catch {
    return null;
  }
}

function estQuota(corps) {
  const erreur = corps?.error;
  if (!erreur) return false;
  if (QUOTA_DEPASSE.has(erreur.status)) return true;
  return (erreur.errors ?? []).some((detail) => QUOTA_DEPASSE.has(detail.reason));
}

export function creerFile({
  jeton,
  fetch: requeter = (...args) => globalThis.fetch(...args),
  attendre = attendreVraiment,
  horloge = () => Date.now(),
  unitesParSeconde = 80,
  simultanes = 4,
  tentativesMax = 5,
}) {
  let prochainCreneau = 0;
  let cadence = Promise.resolve();
  let enCours = 0;
  const enAttente = [];

  // Réserve un créneau pour « cout » unités. Les réservations se suivent, pour
  // que deux appels lancés ensemble ne partent pas ensemble.
  function reserver(cout, signal) {
    const tour = cadence.then(async () => {
      const maintenant = horloge();
      const debut = Math.max(maintenant, prochainCreneau);
      prochainCreneau = debut + (cout / unitesParSeconde) * 1000;
      if (debut > maintenant) await attendre(debut - maintenant, signal);
    });
    cadence = tour.catch(() => {});
    return tour;
  }

  async function prendrePlace() {
    if (enCours < simultanes) {
      enCours += 1;
      return;
    }
    await new Promise((resoudre) => enAttente.push(resoudre));
  }

  function rendrePlace() {
    const suivant = enAttente.shift();
    if (suivant) suivant();
    else enCours -= 1;
  }

  async function tenter(url, { method, body, signal }) {
    const options = { method, signal, headers: { Authorization: `Bearer ${jeton()}` } };
    if (body !== undefined) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
    let reponse;
    try {
      reponse = await requeter(url, options);
    } catch (erreur) {
      if (erreur?.name === "AbortError") throw erreur;
      return { rejouer: true };
    }
    if (reponse.status === 204) return { valeur: null };
    if (reponse.ok) return { valeur: await lireJson(reponse) };
    if (reponse.status === 401) throw new ErreurApi("jeton-expire", 401);
    if (reponse.status === 404) throw new ErreurApi("introuvable", 404);
    const delai = Number(reponse.headers.get("Retry-After"));
    const pause = Number.isFinite(delai) && delai > 0 ? delai * 1000 : null;
    if (reponse.status === 429 || reponse.status >= 500) return { rejouer: true, pause };
    if (reponse.status === 403 && estQuota(await lireJson(reponse))) return { rejouer: true, pause };
    throw new ErreurApi("refus", reponse.status);
  }

  async function appeler(url, { cout, method = "GET", body, signal } = {}) {
    signal?.throwIfAborted();
    await prendrePlace();
    try {
      for (let tentative = 1; tentative <= tentativesMax; tentative += 1) {
        signal?.throwIfAborted();
        await reserver(cout, signal);
        const resultat = await tenter(url, { method, body, signal });
        if (!resultat.rejouer) return resultat.valeur;
        if (tentative === tentativesMax) break;
        await attendre(resultat.pause ?? 1000 * 2 ** (tentative - 1), signal);
      }
      throw new ErreurApi("indisponible", 0);
    } finally {
      rendrePlace();
    }
  }

  return { appeler };
}
