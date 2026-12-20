// Un rendu par écran. Chaque fonction reçoit l'état, la vue locale et les
// actions de l'application, et renvoie un nœud DOM. Les données d'email
// passent toujours par textContent, jamais par innerHTML.

import { TEXTES } from "../textes/fr.js";
import { formaterNombre, formaterPoids } from "../format.js";
import { nombre, poids } from "../moteur.js";

const DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" });

function el(balise, attributs = {}, ...enfants) {
  const noeud = document.createElement(balise);
  for (const [nom, valeur] of Object.entries(attributs)) {
    if (valeur === false || valeur === null || valeur === undefined) continue;
    if (nom === "surClic") noeud.addEventListener("click", valeur);
    else if (nom === "surChangement") noeud.addEventListener("change", valeur);
    else if (valeur === true) noeud.setAttribute(nom, "");
    else noeud.setAttribute(nom, valeur);
  }
  // Infinity : une liste de lignes peut contenir des paires de lignes.
  for (const enfant of enfants.flat(Infinity)) {
    if (enfant === null || enfant === undefined || enfant === false) continue;
    noeud.append(enfant);
  }
  return noeud;
}

function titre(texte) {
  // tabindex -1 : l'application place le focus ici à chaque changement d'écran.
  return el("h1", { id: "titre-ecran", tabindex: "-1" }, texte);
}

function libelleDe(categorieId) {
  return TEXTES.categories[categorieId].libelle;
}

function progression(etat) {
  const p = etat.progression;
  const barre = el("progress", { id: "barre-progression", "aria-labelledby": "titre-ecran" });
  if (p && p.total > 0) {
    barre.max = p.total;
    barre.value = p.fait;
  }
  return barre;
}

function texteProgression(etat) {
  const p = etat.progression;
  if (!p) return "\u00a0";
  return etat.ecran === "analyse"
    ? TEXTES.analyse.etape(p.libelle)
    : TEXTES.nettoyage.avancement(formaterNombre(p.fait), formaterNombre(p.total));
}

// Met à jour la barre et son texte sans redessiner l'écran : le bouton
// « Arrêter » reste le même nœud, donc cliquable et stable pour un lecteur d'écran.
export function mettreAJourProgression(etat) {
  const barre = document.getElementById("barre-progression");
  const texte = document.getElementById("texte-progression");
  if (!barre || !texte || !etat.progression) return;
  barre.max = etat.progression.total;
  barre.value = etat.progression.fait;
  texte.textContent = texteProgression(etat);
}

function totalDes(categories) {
  let emails = 0;
  let octets = 0;
  for (const categorie of categories) {
    emails += nombre(categorie);
    octets += poids(categorie);
  }
  return { emails, octets };
}

export function totalCoche(etat) {
  return totalDes(etat.analyse.categories.filter((categorie) => etat.coches.has(categorie.id)));
}

export function rendreAccueil(etat, vue, actions) {
  const t = TEXTES.accueil;
  return el("div", { class: "ecran" },
    titre(t.titre),
    etat.erreur && el("p", { class: "alerte", role: "alert" }, etat.erreur),
    el("p", {}, t.chapeau),
    el("h2", {}, t.titreInutile),
    el("p", {}, t.inutile),
    el("ul", {}, t.types.map(([nom, regle]) => el("li", {}, el("strong", {}, nom), ` ${regle}`))),
    el("p", {}, t.jamais),
    el("h2", {}, t.titreChoix),
    t.choix.map((texte) => el("p", {}, texte)),
    actions.gmailDisponible
      ? [
        el("p", { id: "aide-connecter", class: "avis" }, t.autorisation),
        el("p", { class: "actions" },
          el("button", {
            id: "connecter", type: "button", class: "principal", "aria-describedby": "aide-connecter", surClic: actions.connecter,
          }, t.connecter),
          el("button", {
            id: "demarrer", type: "button", "aria-describedby": "aide-tutoriel", surClic: actions.demarrerAnalyse,
          }, t.tutoriel)),
        el("p", { id: "aide-tutoriel", class: "aide" }, t.avisTutoriel),
      ]
      : [
        el("p", { class: "avis" }, t.avisDemo),
        el("p", { class: "actions" },
          el("button", { id: "demarrer", type: "button", class: "principal", surClic: actions.demarrerAnalyse }, t.demarrer)),
      ],
  );
}

export function rendreAnalyse(etat, vue, actions) {
  const t = TEXTES.analyse;
  return el("div", { class: "ecran" },
    titre(t.titre),
    el("p", {}, t.explication),
    progression(etat),
    el("p", { id: "texte-progression", class: "etape" }, texteProgression(etat)),
    el("p", { class: "actions" },
      el("button", { id: "arreter", type: "button", surClic: actions.arreter }, t.arreter)),
  );
}

function ligneEmail(categorie, email, actions) {
  const t = TEXTES.choix;
  return el("li", { class: "email" },
    el("div", { class: "email-texte" },
      el("span", { class: "email-objet" }, email.objet),
      el("span", { class: "email-details" },
        `${email.expediteur}, ${DATE.format(new Date(email.date))}, ${formaterPoids(email.taille)}`),
    ),
    el("button", {
      id: `garder-${email.id}`,
      type: "button",
      class: "discret",
      "aria-label": t.retirerDe(email.objet),
      surClic: () => actions.garderEmail(categorie.id, email),
    }, t.retirer),
  );
}

function listeEmails(categorie, vue, actions) {
  const t = TEXTES.choix;
  const charges = (vue.charges.get(categorie.id) ?? []).filter((email) => categorie.poidsParId.has(email.id));
  const reste = nombre(categorie) - charges.length;
  if (nombre(categorie) === 0) return el("p", { class: "liste-vide" }, t.listeVide);
  return el("div", {},
    vue.erreurListe === categorie.id && el("p", { class: "alerte", role: "alert" }, TEXTES.erreurs.liste),
    el("ul", { class: "emails" }, charges.map((email) => ligneEmail(categorie, email, actions))),
    vue.enChargement.has(categorie.id) && el("p", { class: "etape" }, t.chargement),
    reste > 0 && !vue.enChargement.has(categorie.id) && el("button", {
      id: `suite-${categorie.id}`,
      type: "button",
      class: "discret",
      surClic: () => actions.chargerEmails(categorie.id),
    }, t.suite(formaterNombre(Math.min(reste, vue.pas)))),
  );
}

function lignesCategorie(categorie, etat, vue, actions, poidsMax) {
  const t = TEXTES.choix;
  const texte = TEXTES.categories[categorie.id];
  const vide = nombre(categorie) === 0;
  const ouverte = vue.ouvertes.has(categorie.id);
  const idCase = `case-${categorie.id}`;
  const idZone = `zone-${categorie.id}`;

  const barre = el("div", { class: "barre", "aria-hidden": "true" }, el("div", { class: "barre-pleine" }));
  // Largeur posée par le CSSOM : compatible avec une politique CSP sans style en ligne.
  barre.firstChild.style.width = poidsMax > 0 ? `${Math.max(1, (poids(categorie) / poidsMax) * 100)}%` : "0";

  const nombreTexte = categorie.tronque
    ? t.plusDe(formaterNombre(nombre(categorie)))
    : formaterNombre(nombre(categorie));

  const ligne = el("tr", { class: vide ? "categorie vide" : "categorie" },
    el("th", { scope: "row" },
      el("div", { class: "case" },
        el("input", {
          id: idCase,
          type: "checkbox",
          checked: etat.coches.has(categorie.id),
          disabled: vide,
          surChangement: () => actions.basculerCategorie(categorie.id),
        }),
        el("label", { for: idCase },
          el("span", { class: "libelle" }, texte.libelle),
          el("span", { class: "regle" }, texte.regle)),
      ),
      !vide && barre,
      !vide && el("button", {
        id: `voir-${categorie.id}`,
        type: "button",
        class: "discret",
        "aria-expanded": ouverte ? "true" : "false",
        "aria-controls": idZone,
        "aria-label": ouverte ? t.masquer(texte.libelle) : t.voir(texte.libelle),
        surClic: () => actions.basculerListe(categorie.id),
      }, ouverte ? t.masquerCourt : t.voirCourt),
    ),
    el("td", { class: "chiffre" }, nombreTexte),
    el("td", { class: "chiffre" }, vide ? formaterPoids(0) : t.environ(formaterPoids(poids(categorie)))),
  );

  const zone = el("tr", { id: idZone, class: "zone-emails", hidden: !ouverte },
    el("td", { colspan: "3" }, ouverte && listeEmails(categorie, vue, actions)));

  return [ligne, zone];
}

export function rendreChoix(etat, vue, actions) {
  const t = TEXTES.choix;
  const categories = etat.analyse.categories;
  const total = totalDes(categories);

  if (total.emails === 0) {
    return el("div", { class: "ecran" },
      titre(t.titre),
      el("p", { class: "avis" }, t.rienATrier),
      el("p", { class: "actions" },
        el("button", { id: "recommencer", type: "button", surClic: actions.retourAccueil }, t.recommencer)),
    );
  }

  const poidsMax = Math.max(...categories.map(poids));
  const coche = totalCoche(etat);

  return el("div", { class: "ecran" },
    titre(t.titre),
    el("p", {}, t.resume(formaterNombre(total.emails), formaterPoids(total.octets))),
    el("table", { class: "categories" },
      el("caption", { class: "invisible" }, t.legende),
      el("thead", {}, el("tr", {},
        el("th", { scope: "col" }, t.colonneCategorie),
        el("th", { scope: "col", class: "chiffre" }, t.colonneNombre),
        el("th", { scope: "col", class: "chiffre" }, t.colonnePoids))),
      el("tbody", {}, categories.map((categorie) => lignesCategorie(categorie, etat, vue, actions, poidsMax))),
    ),
    el("ul", { class: "notes" },
      el("li", {}, t.etoiles),
      el("li", {}, t.protections),
      el("li", {}, t.methodePoids)),
    el("div", { class: "pied" },
      el("p", { id: "selection", class: "selection" },
        coche.emails > 0 ? t.selection(formaterNombre(coche.emails), formaterPoids(coche.octets)) : t.selectionVide),
      el("p", { class: "actions" },
        el("button", {
          id: "nettoyer",
          type: "button",
          class: "principal",
          // aria-disabled garde le bouton atteignable au clavier, avec son explication.
          "aria-disabled": coche.emails > 0 ? "false" : "true",
          "aria-describedby": "selection",
          surClic: actions.demanderConfirmation,
        }, t.nettoyer),
        el("button", { id: "recommencer", type: "button", surClic: actions.retourAccueil }, t.recommencer)),
    ),
  );
}

export function rendreConfirmation(etat, vue, actions) {
  const t = TEXTES.confirmation;
  const coche = totalCoche(etat);
  const choisies = etat.analyse.categories.filter((categorie) => etat.coches.has(categorie.id) && nombre(categorie) > 0);
  return el("div", { class: "ecran" },
    titre(t.titre),
    el("p", { class: "question" }, t.question(formaterNombre(coche.emails), formaterPoids(coche.octets))),
    el("ul", {}, choisies.map((categorie) =>
      el("li", {}, `${libelleDe(categorie.id)} : ${formaterNombre(nombre(categorie))}`))),
    el("p", {}, t.rappel),
    el("p", { class: "actions" },
      el("button", { id: "confirmer", type: "button", class: "principal", surClic: actions.confirmer }, t.confirmer),
      el("button", { id: "refuser", type: "button", surClic: actions.refuser }, t.refuser)),
  );
}

export function rendreNettoyage(etat, vue, actions) {
  const t = TEXTES.nettoyage;
  return el("div", { class: "ecran" },
    titre(t.titre),
    el("p", {}, t.explication),
    progression(etat),
    el("p", { id: "texte-progression", class: "etape" }, texteProgression(etat)),
    el("p", { class: "actions" },
      el("button", { id: "arreter", type: "button", surClic: actions.arreter }, t.arreter)),
  );
}

export function rendreBilan(etat, vue, actions) {
  const t = TEXTES.bilan;
  const bilan = etat.bilan;
  const totalEmails = bilan.categories.reduce((somme, categorie) => somme + categorie.nombre, 0);
  const totalOctets = bilan.categories.reduce((somme, categorie) => somme + categorie.poids, 0);

  return el("div", { class: "ecran" },
    titre(t.titre),
    etat.erreur && el("p", { class: "alerte", role: "alert" }, etat.erreur),
    etat.annule
      ? el("p", { class: "avis" }, t.annule)
      : el("p", { class: "resultat" },
        el("span", { class: "resultat-nombre" }, t.total(formaterNombre(totalEmails))),
        el("span", { class: "resultat-poids" }, t.poids(formaterPoids(totalOctets)))),
    bilan.interrompu && el("p", { class: "alerte" }, t.interrompu(formaterNombre(bilan.restants.length))),
    bilan.echecs.length > 0 && el("p", { class: "alerte" }, t.echecs(formaterNombre(bilan.echecs.length))),
    !etat.annule && el("table", { class: "categories" },
      el("thead", {}, el("tr", {},
        el("th", { scope: "col" }, t.colonneCategorie),
        el("th", { scope: "col", class: "chiffre" }, t.colonneNombre),
        el("th", { scope: "col", class: "chiffre" }, t.colonnePoids))),
      el("tbody", {}, bilan.categories.map((categorie) => el("tr", {},
        el("th", { scope: "row" }, libelleDe(categorie.id)),
        el("td", { class: "chiffre" }, formaterNombre(categorie.nombre)),
        el("td", { class: "chiffre" }, t.poids(formaterPoids(categorie.poids)))))),
    ),
    !etat.annule && el("p", {}, t.corbeille),
    el("p", { class: "avis" }, etat.mode === "gmail" ? t.acces : t.corbeilleDemo),
    el("p", { class: "actions" },
      !etat.annule && bilan.reussis.length > 0 && el("button", {
        id: "annuler", type: "button", "aria-describedby": "aide-annuler", surClic: actions.annulerNettoyage,
      }, t.annuler),
      el("button", { id: "recommencer", type: "button", surClic: actions.retourAccueil }, t.recommencer)),
    !etat.annule && bilan.reussis.length > 0 && el("p", { id: "aide-annuler", class: "aide" }, t.annulerAide),
    el("p", {}, t.suite, el("a", { href: "https://digital-cleanup-day.fr" }, t.suiteLien), "."),
  );
}

export const ECRANS = {
  accueil: rendreAccueil,
  analyse: rendreAnalyse,
  choix: rendreChoix,
  confirmation: rendreConfirmation,
  nettoyage: rendreNettoyage,
  bilan: rendreBilan,
};
