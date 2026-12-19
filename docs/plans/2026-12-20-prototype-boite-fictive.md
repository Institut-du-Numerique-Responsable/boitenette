# Prototype sur boîte fictive : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**But :** livrer l'étape 1 de la conception, un parcours complet (analyse, choix, nettoyage, bilan, annulation) qui tourne dans le navigateur sur une boîte fictive, sans aucune connexion.

**Architecture :** un catalogue de règles (données), un moteur qui ignore la messagerie, et un fournisseur `demo` qui simule une boîte en mémoire. L'interface est une page statique qui se déduit d'un état unique. Le fournisseur `gmail` arrive dans un plan suivant et branche la même interface de fournisseur.

**Pile technique :** HTML, CSS et JavaScript natifs en modules ES, sans dépendance ni compilation. Tests avec `node --test` (Node 20 ou plus). Aperçu local avec `python3 -m http.server`.

**Conception :** [`docs/conception/2026-12-20-conception-v1.md`](../conception/2026-12-20-conception-v1.md). L'exécutant lit les deux documents.

**Hors de ce plan :** le fournisseur `gmail` et la file d'appels (étape 2), les pages annexes et les fiches (étape 3), Outlook.com.

## Contraintes globales

- Aucune dépendance : ni paquet npm, ni script tiers, ni police distante.
- Aucune étape de compilation. Le dossier `site/` se sert tel quel.
- Fonctions natives communes aux navigateurs des quatre dernières années : modules ES, `fetch`, `AbortController`. Pas d'attributs d'import JSON, pas de `Array.prototype.toSorted`.
- Rien dans `localStorage`, `sessionStorage` ni dans un cookie.
- Les textes affichés vivent dans `site/src/textes/fr.js`, jamais dans le code de l'interface.
- Aucune case cochée d'avance. Aucune suppression sans confirmation explicite.
- Le bilan compte les seuls déplacements que le fournisseur confirme.
- L'interface écrit « environ » devant chaque poids.
- Tailles en octets, unités décimales : 1 Ko = 1 000 octets, 1 Mo = 1 000 000 octets.
- Accessibilité : parcours complet au clavier, focus visible, progression annoncée dans une zone `aria-live="polite"`, tableau avec `<th scope>`, contraste AA, aucune animation imposée.
- Noms de fichiers, de fonctions et de variables en français, sans accent.
- Commits au nom de Guillaume G. `<guillaume.gallon@gmail.com>`, sans mention d'un outil d'IA. Vérifier `git config user.name`, `git config user.email` et `gh auth status` (compte `gridboy`) avant chaque commit.

## Structure des fichiers

```
package.json                         "type": "module", script "test"
site/
  index.html                         page unique
  styles.css
  src/
    catalogue.js                     données seules
    format.js                        nombres et poids en français
    moteur.js                        analyser, retirer, nettoyer, annuler
    etat.js                          état unique et transitions
    textes/fr.js                     tous les textes affichés
    fournisseurs/
      boite-fictive.js               génère la boîte de démonstration
      demo.js                        fournisseur en mémoire
    interface/
      ecrans.js                      un rendu par écran
      app.js                         relie état, moteur et écrans
tests/
  format.test.js  catalogue.test.js  demo.test.js
  moteur-analyse.test.js  moteur-nettoyage.test.js  etat.test.js
```

## Points de vigilance

Cas que la conception implique sans les nommer. Chaque ligne a son test dans la tâche indiquée.

1. **Boîte sans rien à nettoyer.** L'analyse renvoie zéro email partout. L'écran de choix l'annonce et ne propose aucun bouton de nettoyage (tâches 4 et 6).
2. **Panne au milieu du nettoyage.** Le fournisseur échoue au deuxième paquet. Le bilan compte le premier paquet, signale l'interruption et garde la liste des emails restants (tâche 5).
3. **Email à la frontière d'une tranche.** Un email de 1 000 000 octets exactement reçoit son poids exact, pas une estimation (tâche 4).
4. **Email qui répond à deux catégories.** Il compte une seule fois, dans la première catégorie du catalogue (tâche 4).
5. **Catégorie vidée à la main puis cochée.** La personne retire tous les emails d'une catégorie. Le nettoyage ne lance aucun appel pour elle et le bilan affiche zéro (tâches 5 et 6).

---

### Tâche 1 : socle et formatage

**Fichiers :**
- Créer : `package.json`, `site/src/format.js`
- Test : `tests/format.test.js`

**Interfaces :**
- Produit : `formaterNombre(n: number): string`, `formaterPoids(octets: number): string`

- [ ] **Étape 1 : créer `package.json`**

```json
{
  "name": "boitenette",
  "private": true,
  "type": "module",
  "license": "EUPL-1.2",
  "scripts": { "test": "node --test tests/" }
}
```

- [ ] **Étape 2 : écrire les tests qui échouent**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { formaterNombre, formaterPoids } from "../site/src/format.js";

const ESPACE = "\u202f"; // espace fine insécable de Intl en fr-FR

test("formaterNombre sépare les milliers", () => {
  assert.equal(formaterNombre(5210), `5${ESPACE}210`);
  assert.equal(formaterNombre(0), "0");
});

test("formaterPoids choisit l'unité décimale", () => {
  assert.equal(formaterPoids(0), "0 octet");
  assert.equal(formaterPoids(999), "999 octets");
  assert.equal(formaterPoids(38_000), "38 Ko");
  assert.equal(formaterPoids(840_000_000), "840 Mo");
  assert.equal(formaterPoids(1_300_000_000), "1,3 Go");
  assert.equal(formaterPoids(2_000_000_000), "2 Go");
});
```

- [ ] **Étape 3 : lancer `npm test`.** Attendu : échec, module introuvable.
- [ ] **Étape 4 : écrire `format.js`.** `Intl.NumberFormat("fr-FR")`. Ko et Mo arrondis à l'entier, Go à une décimale au plus. Une espace simple sépare le nombre de l'unité.
- [ ] **Étape 5 : lancer `npm test`.** Attendu : 2 tests réussis.
- [ ] **Étape 6 : commit** `Ajoute le socle du prototype et le formatage des nombres et des poids`

---

### Tâche 2 : catalogue de règles

**Fichiers :**
- Créer : `site/src/catalogue.js`
- Test : `tests/catalogue.test.js`

**Interfaces :**
- Produit : `CATALOGUE`, de cette forme :

```js
export const CATALOGUE = {
  version: 1,
  seuilPoidsExact: 1_000_000,
  plafondParCategorie: 20_000,
  tranches: [
    { min: 0,       max: 20_000,    poidsEstime: 10_000 },
    { min: 20_000,  max: 50_000,    poidsEstime: 35_000 },
    { min: 50_000,  max: 100_000,   poidsEstime: 75_000 },
    { min: 100_000, max: 250_000,   poidsEstime: 175_000 },
    { min: 250_000, max: 500_000,   poidsEstime: 375_000 },
    { min: 500_000, max: 1_000_000, poidsEstime: 750_000 },
  ],
  categories: [
    { id: "volumineux",  criteres: { tailleMin: 10_000_000, ageMinJours: 365 } },
    { id: "publicites",  criteres: { categorieGmail: "promotions", ageMinJours: 365 } },
    { id: "reseaux",     criteres: { categorieGmail: "social", ageMinJours: 180 } },
    { id: "livraisons",  criteres: { expediteurs: [/* liste */], motsObjet: [/* liste */],
                                     ageMinJours: 180, sansPieceJointe: true } },
    { id: "invitations", criteres: { fichierJoint: "ics", ageMinJours: 180 } },
  ],
};
```

Sens des critères, communs à tous les fournisseurs :

| Critère | Un email correspond si |
|---|---|
| `tailleMin` | `taille >= tailleMin` |
| `tailleMax` | `taille < tailleMax` |
| `ageMinJours` | `date <= maintenant - ageMinJours × 86 400 000` |
| `categorieGmail` | sa catégorie Gmail est celle-ci |
| `expediteurs` et `motsObjet` | l'expéditeur contient l'un des `expediteurs` **et** l'objet contient l'un des `motsObjet`, sans tenir compte de la casse ni des accents |
| `sansPieceJointe` | il n'a aucune pièce jointe |
| `fichierJoint` | l'un de ses fichiers joints porte cette extension |

Listes de départ pour `livraisons` : expéditeurs `colissimo`, `chronopost`, `laposte`, `mondialrelay`, `dpd`, `dhl`, `ups`, `fedex`, `gls`, `relaiscolis`, `amazon`, `cdiscount`, `vinted`, `zalando` ; mots `colis`, `livraison`, `livre`, `expedie`, `expedition`, `suivi`.

Les libellés et les règles en clair de chaque catégorie vivent dans `textes/fr.js` (tâche 6), sous la clé de l'identifiant.

- [ ] **Étape 1 : écrire les tests qui échouent**

```js
test("les catégories suivent l'ordre de priorité de la conception", () => {
  assert.deepEqual(CATALOGUE.categories.map(c => c.id),
    ["volumineux", "publicites", "reseaux", "livraisons", "invitations"]);
});

test("les tranches couvrent 0 à 1 Mo sans trou ni recouvrement", () => {
  let attendu = 0;
  for (const t of CATALOGUE.tranches) {
    assert.equal(t.min, attendu);
    assert.ok(t.poidsEstime > t.min && t.poidsEstime < t.max);
    attendu = t.max;
  }
  assert.equal(attendu, CATALOGUE.seuilPoidsExact);
});

test("chaque catégorie impose une ancienneté d'au moins 180 jours", () => {
  for (const c of CATALOGUE.categories) assert.ok(c.criteres.ageMinJours >= 180);
});

test("les livraisons écartent les emails avec pièce jointe", () => {
  const l = CATALOGUE.categories.find(c => c.id === "livraisons");
  assert.equal(l.criteres.sansPieceJointe, true);
});
```

- [ ] **Étape 2 : `npm test`.** Attendu : échec, module introuvable.
- [ ] **Étape 3 : écrire `catalogue.js`** avec les valeurs ci-dessus. Données seules, aucune fonction.
- [ ] **Étape 4 : `npm test`.** Attendu : réussite.
- [ ] **Étape 5 : commit** `Ajoute le catalogue des cinq catégories et des tranches de taille`

---

### Tâche 3 : boîte fictive et fournisseur de démonstration

**Fichiers :**
- Créer : `site/src/fournisseurs/boite-fictive.js`, `site/src/fournisseurs/demo.js`
- Test : `tests/demo.test.js`

**Interfaces :**
- Consomme : le sens des critères de la tâche 2.
- Produit le contrat de fournisseur, que le fournisseur `gmail` respectera aussi :

```js
// Email : { id, expediteur, objet, date /* ms */, taille /* octets */ }
// Toutes les méthodes acceptent { signal } et rejettent avec une AbortError si le signal est annulé.
fournisseur.listerIds(criteres, { plafond, signal })   // → Promise<{ ids: string[], tronque: boolean }>
fournisseur.lireEmails(ids, { signal })                 // → Promise<Email[]>, les ids inconnus sont omis
fournisseur.mettreALaCorbeille(ids, { signal })         // → Promise<{ reussis: string[], echecs: string[] }>
fournisseur.sortirDeLaCorbeille(ids, { signal })        // → Promise<{ reussis: string[], echecs: string[] }>
```

- Règle du contrat : `listerIds` écarte toujours les emails étoilés, envoyés, brouillons, rangés sous un libellé personnel, en corbeille ou indésirables.
- `creerFournisseurDemo({ emails, maintenant, delaiMs = 0 })` : `emails` est un tableau d'objets `{ id, expediteur, objet, date, taille, categorieGmail, etoile, envoye, brouillon, libellePerso, indesirable, corbeille, fichiersJoints: string[] }`.
- `genererBoiteFictive({ maintenant, graine = 1 })` : renvoie environ 9 000 emails, toujours les mêmes pour une même graine, avec un générateur pseudo-aléatoire écrit dans le fichier (pas de `Math.random`). La boîte contient au moins un cas de chaque garde-fou et des emails dans chaque catégorie. Expéditeurs et objets inventés, sans nom de personne réelle.

- [ ] **Étape 1 : écrire les tests qui échouent.** Chaque test construit une petite boîte à la main (`MAINTENANT = Date.UTC(2027, 2, 20)`), sauf le dernier.

```js
test("listerIds applique la taille, l'ancienneté et la catégorie", ...);
// email de 12 Mo vieux de 400 jours → trouvé par { tailleMin: 10_000_000, ageMinJours: 365 }
// email de 12 Mo vieux de 100 jours → absent

test("listerIds écarte les emails protégés", ...);
// six emails identiques et éligibles, chacun avec un seul drapeau :
// etoile, envoye, brouillon, libellePerso, indesirable, corbeille → ids vide

test("tailleMin est inclusive et tailleMax exclusive", ...);
// tailles 19_999, 20_000, 49_999, 50_000 avec { tailleMin: 20_000, tailleMax: 50_000 } → 2 ids

test("les livraisons exigent expéditeur ET mot de l'objet, sans casse ni accent", ...);
// "Colissimo" + "Votre colis est LIVRÉ" → trouvé ; "Colissimo" + "Votre facture" → absent

test("sansPieceJointe et fichierJoint", ...);
// email avec fichiersJoints ["facture.pdf"] → absent si sansPieceJointe
// email avec fichiersJoints ["invite.ics"] → trouvé par { fichierJoint: "ics" }

test("le plafond tronque et le signale", ...);
// 5 emails éligibles, plafond 3 → ids.length === 3, tronque === true

test("mettreALaCorbeille puis sortirDeLaCorbeille", ...);
// après mise à la corbeille : listerIds ne renvoie plus l'email, reussis contient son id
// id inconnu → dans echecs
// après sortie de corbeille : listerIds le renvoie de nouveau

test("un signal annulé rejette avec AbortError", ...);

test("la boîte fictive est stable et couvre chaque catégorie", ...);
// deux appels avec la même graine → mêmes ids et mêmes tailles
// pour chaque catégorie du CATALOGUE, listerIds renvoie au moins 10 ids
```

- [ ] **Étape 2 : `npm test`.** Attendu : échec.
- [ ] **Étape 3 : écrire `demo.js`.** Une fonction interne `correspond(email, criteres, maintenant)` porte la table de la tâche 2. `delaiMs` ajoute une attente par appel, pour montrer la progression dans l'interface.
- [ ] **Étape 4 : écrire `boite-fictive.js`.**
- [ ] **Étape 5 : `npm test`.** Attendu : réussite.
- [ ] **Étape 6 : commit** `Ajoute le fournisseur de démonstration et sa boîte fictive`

---

### Tâche 4 : moteur, analyse

**Fichiers :**
- Créer : `site/src/moteur.js`
- Test : `tests/moteur-analyse.test.js`

**Interfaces :**
- Consomme : `CATALOGUE` (tâche 2), le contrat de fournisseur (tâche 3).
- Produit :

```js
// Analyse : { categories: CategorieAnalysee[] }
// CategorieAnalysee : { id: string, poidsParId: Map<string, number>, tronque: boolean }
analyser(catalogue, fournisseur, { signal, surProgression })  // → Promise<Analyse>
nombre(categorie)   // → poidsParId.size
poids(categorie)    // → somme des valeurs de poidsParId
// surProgression({ categorieId, fait, total }) : fait et total comptent les recherches de la catégorie
```

Algorithme d'`analyser`, pour chaque catégorie dans l'ordre du catalogue :

1. Pour chaque tranche du catalogue, appeler `listerIds({ ...criteres, tailleMin: max(criteres.tailleMin ?? 0, tranche.min), tailleMax: tranche.max })`. Sauter la tranche si `tailleMin >= tailleMax`. Chaque id reçoit `tranche.poidsEstime`.
2. Appeler `listerIds({ ...criteres, tailleMin: max(criteres.tailleMin ?? 0, seuilPoidsExact) })`, puis `lireEmails` sur ces ids. Chaque id reçoit sa `taille` exacte. Un id que `lireEmails` omet sort de l'analyse.
3. Retirer les ids déjà présents dans une catégorie précédente.
4. Le plafond `plafondParCategorie` vaut pour la catégorie entière : passer à chaque recherche le reste disponible, arrêter la catégorie quand il atteint zéro, et poser `tronque: true`.

- [ ] **Étape 1 : écrire les tests qui échouent**

```js
test("le nombre est exact et le poids additionne estimations et tailles exactes", ...);
// catégorie { ageMinJours: 180 } ; emails de 10_000, 30_000 et 2_500_000 octets
// → nombre 3, poids 10_000 + 35_000 + 2_500_000

test("un email de 1 000 000 octets reçoit son poids exact", ...);       // vigilance 3
// → poidsParId.get(id) === 1_000_000

test("un email qui répond à deux catégories compte dans la première", ...); // vigilance 4
// email de 12 Mo, promotions, vieux de 400 jours → dans "volumineux", absent de "publicites"

test("une boîte sans email éligible donne cinq catégories vides", ...);  // vigilance 1
// → chaque nombre vaut 0, chaque poids vaut 0, aucun tronque

test("le plafond vaut pour la catégorie entière", ...);
// catalogue de test avec plafondParCategorie 3 et 5 emails répartis sur deux tranches
// → nombre 3, tronque true

test("la catégorie volumineux ne lance aucune recherche sous 10 Mo", ...);
// fournisseur espion : aucun appel listerIds avec tailleMax <= 10_000_000 pour "volumineux"

test("l'annulation interrompt l'analyse", ...);
// signal annulé pendant la deuxième catégorie → rejet AbortError

test("surProgression reçoit fait === total à la fin de chaque catégorie", ...);
```

- [ ] **Étape 2 : `npm test`.** Attendu : échec.
- [ ] **Étape 3 : écrire `analyser`, `nombre`, `poids`.** Appels séquentiels : la file d'appels du plan suivant gérera le débit.
- [ ] **Étape 4 : `npm test`.** Attendu : réussite.
- [ ] **Étape 5 : commit** `Ajoute l'analyse : comptage exact et poids par tranches`

---

### Tâche 5 : moteur, retrait, nettoyage, annulation

**Fichiers :**
- Modifier : `site/src/moteur.js`
- Test : `tests/moteur-nettoyage.test.js`

**Interfaces :**
- Consomme : `Analyse` (tâche 4), le contrat de fournisseur (tâche 3).
- Produit :

```js
retirer(analyse, categorieId, emailId)   // → nouvelle Analyse, l'originale reste intacte
// Bilan : { categories: [{ id, nombre, poids }], reussis: string[], echecs: string[],
//           restants: string[], interrompu: boolean }
nettoyer(analyse, categorieIds, fournisseur, { signal, surProgression })  // → Promise<Bilan>
annuler(bilan, fournisseur, { signal })  // → Promise<{ reussis: string[], echecs: string[] }>
export const TAILLE_PAQUET = 1000;
// surProgression({ fait, total }) : en nombre d'emails
```

`nettoyer` envoie les ids par paquets de `TAILLE_PAQUET`. `nombre` et `poids` du bilan comptent les seuls ids de `reussis`. Si le fournisseur rejette (panne ou annulation), `nettoyer` ne rejette pas : il renvoie le bilan des paquets déjà confirmés, `interrompu: true` et `restants` avec les ids non traités. `annuler` appelle `sortirDeLaCorbeille(bilan.reussis)`.

- [ ] **Étape 1 : écrire les tests qui échouent**

```js
test("retirer diminue le nombre et le poids sans toucher à l'analyse d'origine", ...);

test("nettoyer ne traite que les catégories demandées", ...);
// deux catégories pleines, une seule demandée → les emails de l'autre restent en place

test("le bilan compte les seuls déplacements confirmés", ...);
// fournisseur espion qui renvoie un id en echecs → nombre et poids l'excluent, echecs le contient

test("une panne au deuxième paquet donne un bilan partiel", ...);       // vigilance 2
// 2 500 ids, le fournisseur rejette au deuxième appel
// → reussis.length === 1000, interrompu === true, restants.length === 1500

test("une catégorie vidée à la main ne lance aucun appel", ...);        // vigilance 5
// retirer tous les emails puis nettoyer → zéro appel à mettreALaCorbeille, nombre 0

test("l'annulation par le signal renvoie un bilan interrompu", ...);

test("annuler remet en place les emails du bilan", ...);
// après annuler, analyser redonne les mêmes nombres qu'avant le nettoyage
```

- [ ] **Étape 2 : `npm test`.** Attendu : échec.
- [ ] **Étape 3 : écrire `retirer`, `nettoyer`, `annuler`.**
- [ ] **Étape 4 : `npm test`.** Attendu : réussite.
- [ ] **Étape 5 : commit** `Ajoute le nettoyage par paquets, le bilan confirmé et l'annulation`

---

### Tâche 6 : état et interface

**Fichiers :**
- Créer : `site/src/etat.js`, `site/src/textes/fr.js`, `site/src/interface/ecrans.js`, `site/src/interface/app.js`, `site/index.html`, `site/styles.css`
- Modifier : `README.md` (section « Essayer le prototype »)
- Test : `tests/etat.test.js`

**Interfaces :**
- Consomme : `analyser`, `retirer`, `nettoyer`, `annuler`, `nombre`, `poids` ; `creerFournisseurDemo`, `genererBoiteFictive` ; `formaterNombre`, `formaterPoids`.
- Produit :

```js
// Etat : { ecran: "accueil" | "analyse" | "choix" | "confirmation" | "nettoyage" | "bilan",
//          progression: { fait, total, libelle } | null, analyse: Analyse | null,
//          coches: Set<string>, bilan: Bilan | null, annule: boolean, erreur: string | null }
etatInitial()                    // → Etat, écran "accueil"
transition(etat, action)         // → nouvel Etat ; fonction pure
// Actions : { type: "ANALYSE_DEMARREE" } | { type: "PROGRESSION", fait, total, libelle }
// | { type: "ANALYSE_TERMINEE", analyse } | { type: "CATEGORIE_BASCULEE", id }
// | { type: "EMAIL_RETIRE", categorieId, emailId } | { type: "CONFIRMATION_DEMANDEE" }
// | { type: "CONFIRMATION_REFUSEE" } | { type: "NETTOYAGE_DEMARRE" }
// | { type: "NETTOYAGE_TERMINE", bilan } | { type: "ANNULATION_TERMINEE" }
// | { type: "ERREUR", message } | { type: "RETOUR_ACCUEIL" }
```

- [ ] **Étape 1 : écrire les tests d'état qui échouent**

```js
test("aucune catégorie n'est cochée après l'analyse", ...);
// ANALYSE_TERMINEE → ecran "choix", coches.size === 0

test("la confirmation est refusée sans catégorie cochée", ...);
// CONFIRMATION_DEMANDEE avec coches vide → l'état ne change pas

test("la confirmation est refusée si les catégories cochées sont vides", ...); // vigilance 5
// catégorie cochée dont le nombre vaut 0 → l'état ne change pas

test("refuser la confirmation ramène au choix avec les mêmes cases", ...);

test("retirer un email met à jour l'analyse de l'état", ...);

test("une transition illégale laisse l'état intact", ...);
// NETTOYAGE_DEMARRE depuis "accueil" → même état

test("RETOUR_ACCUEIL efface l'analyse et le bilan", ...);
```

- [ ] **Étape 2 : `npm test`.** Attendu : échec.
- [ ] **Étape 3 : écrire `etat.js`.**
- [ ] **Étape 4 : `npm test`.** Attendu : réussite sur tous les fichiers de test.
- [ ] **Étape 5 : écrire `textes/fr.js`.** Clés par écran. Libellés des catégories et règles en clair, copiés de la section 6 de la conception :

| id | Libellé | Règle en clair |
|---|---|---|
| `volumineux` | Emails de plus de 10 Mo | reçus il y a plus d'un an |
| `publicites` | Publicités | reçues il y a plus d'un an |
| `reseaux` | Notifications de réseaux sociaux | reçues il y a plus de 6 mois |
| `livraisons` | Avis de livraison | reçus il y a plus de 6 mois, sans pièce jointe |
| `invitations` | Invitations d'agenda | reçues il y a plus de 6 mois |

Textes imposés : « Les emails marqués d'une étoile ne figurent dans aucune catégorie. », « Mettre à la corbeille », « Annuler », « Arrêter », et sur le bilan : « Gmail libère la place quand vous videz la corbeille, ou au bout de 30 jours. » L'accueil annonce que le prototype travaille sur une boîte fictive et ne touche aucune messagerie.

- [ ] **Étape 6 : écrire `index.html`, `styles.css`, `ecrans.js`, `app.js`.**
  - `index.html` : structure sémantique (`<header>`, `<main>`, lien d'évitement), contenu d'accueil lisible sans JavaScript, `<noscript>` qui explique que l'analyse demande JavaScript, `<script type="module" src="src/interface/app.js">`.
  - `ecrans.js` : une fonction par écran, `rendreAccueil(etat)`, `rendreAnalyse(etat)`, `rendreChoix(etat)`, `rendreConfirmation(etat)`, `rendreNettoyage(etat)`, `rendreBilan(etat)`. Chacune renvoie un nœud DOM construit avec `document.createElement` et `textContent`. Jamais `innerHTML` avec des données d'email.
  - Écran de choix : un `<table>` avec une case par catégorie, le nombre, « environ » et le poids, et un bouton « Voir » qui déplie la liste de la catégorie, 25 emails à la fois (expéditeur, objet, date, poids, lus avec `fournisseur.lireEmails`), chacun avec un bouton « Retirer de la liste ». Une catégorie tronquée affiche « plus de 20 000 emails ». Si toutes les catégories sont vides, l'écran l'annonce et n'affiche pas le bouton de nettoyage (vigilance 1).
  - `app.js` : tient l'état, appelle `transition`, redessine `<main>`, place le focus sur le titre du nouvel écran, crée un `AbortController` par opération et le relie au bouton « Arrêter ». Fournisseur : `creerFournisseurDemo({ emails: genererBoiteFictive({ maintenant: Date.now() }), maintenant: Date.now(), delaiMs: 150 })`.
  - `styles.css` : mise en page sur une colonne, lisible à 320 px de large et à 200 % de zoom, `prefers-reduced-motion` respecté, polices du système.
- [ ] **Étape 7 : vérifier le parcours dans un navigateur.**

Lancer : `python3 -m http.server --directory site 8000`, ouvrir `http://localhost:8000`.

Attendu, dans l'ordre : l'analyse affiche une progression puis cinq lignes aux nombres non nuls ; aucune case cochée ; « Voir » liste 25 emails ; « Retirer de la liste » baisse le nombre de la ligne ; le bouton de nettoyage reste inactif sans case cochée ; la confirmation rappelle le nombre et le poids ; le bilan affiche les mêmes chiffres ; « Annuler » puis une nouvelle analyse redonne les nombres de départ ; la console du navigateur ne montre aucune erreur. Refaire le parcours au clavier seul.

- [ ] **Étape 8 : ajouter au README** la section « Essayer le prototype » : les deux commandes (`npm test`, serveur local) et la mention que le prototype ne se connecte à aucune messagerie. Corriger la phrase « Ce dépôt ne contient pas encore de code ».
- [ ] **Étape 9 : commit** `Ajoute l'interface du prototype sur boîte fictive`
