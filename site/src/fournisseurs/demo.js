// Fournisseur de démonstration : une boîte en mémoire, sans aucun réseau.
// Il respecte le même contrat que le fournisseur Gmail :
//   listerIds(criteres, { plafond, signal })  → { ids, tronque }
//   lireEmails(ids, { signal })               → [{ id, expediteur, objet, date, taille }]
//   mettreALaCorbeille(ids, { signal })       → { reussis, echecs }
//   sortirDeLaCorbeille(ids, { signal })      → { reussis, echecs }
// listerIds écarte toujours les emails étoilés, envoyés, brouillons, rangés
// sous un libellé personnel, indésirables ou déjà dans la corbeille.

const JOUR = 86_400_000;

function normaliser(texte) {
  return texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function contientUnDes(texte, fragments) {
  const propre = normaliser(texte);
  return fragments.some((fragment) => propre.includes(normaliser(fragment)));
}

function estProtege(email) {
  return email.etoile || email.envoye || email.brouillon || email.libellePerso
    || email.indesirable || email.corbeille;
}

function correspond(email, criteres, maintenant) {
  const c = criteres;
  if (c.tailleMin !== undefined && email.taille < c.tailleMin) return false;
  if (c.tailleMax !== undefined && email.taille >= c.tailleMax) return false;
  if (c.ageMinJours !== undefined && email.date > maintenant - c.ageMinJours * JOUR) return false;
  if (c.categorieGmail !== undefined && email.categorieGmail !== c.categorieGmail) return false;
  if (c.expediteurs !== undefined && !contientUnDes(email.expediteur, c.expediteurs)) return false;
  if (c.motsObjet !== undefined && !contientUnDes(email.objet, c.motsObjet)) return false;
  if (c.sansPieceJointe && email.fichiersJoints.length > 0) return false;
  if (c.fichierJoint !== undefined) {
    const extension = `.${c.fichierJoint.toLowerCase()}`;
    if (!email.fichiersJoints.some((nom) => nom.toLowerCase().endsWith(extension))) return false;
  }
  return true;
}

export function creerFournisseurDemo({ emails, maintenant, delaiMs = 0 }) {
  const parId = new Map(emails.map((email) => [email.id, { ...email }]));

  async function attendre(signal) {
    signal?.throwIfAborted();
    if (delaiMs === 0) return;
    await new Promise((resoudre, rejeter) => {
      const surAnnulation = () => {
        clearTimeout(minuteur);
        rejeter(signal.reason);
      };
      const minuteur = setTimeout(() => {
        // L'écouteur part avec l'attente : le signal sert à de nombreux appels.
        signal?.removeEventListener("abort", surAnnulation);
        resoudre();
      }, delaiMs);
      signal?.addEventListener("abort", surAnnulation, { once: true });
    });
  }

  function basculerCorbeille(ids, versCorbeille) {
    const reussis = [];
    const echecs = [];
    for (const id of ids) {
      const email = parId.get(id);
      if (email) {
        email.corbeille = versCorbeille;
        reussis.push(id);
      } else {
        echecs.push(id);
      }
    }
    return { reussis, echecs };
  }

  return {
    async listerIds(criteres, { plafond = Infinity, signal } = {}) {
      await attendre(signal);
      const ids = [];
      let tronque = false;
      for (const email of parId.values()) {
        if (estProtege(email) || !correspond(email, criteres, maintenant)) continue;
        if (ids.length >= plafond) {
          tronque = true;
          break;
        }
        ids.push(email.id);
      }
      return { ids, tronque };
    },

    async lireEmails(ids, { signal } = {}) {
      await attendre(signal);
      const lus = [];
      for (const id of ids) {
        const email = parId.get(id);
        if (!email) continue;
        const { expediteur, objet, date, taille } = email;
        lus.push({ id, expediteur, objet, date, taille });
      }
      return lus;
    },

    async mettreALaCorbeille(ids, { signal } = {}) {
      await attendre(signal);
      return basculerCorbeille(ids, true);
    },

    async sortirDeLaCorbeille(ids, { signal } = {}) {
      await attendre(signal);
      return basculerCorbeille(ids, false);
    },
  };
}
