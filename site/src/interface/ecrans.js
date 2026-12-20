// Un rendu par écran. Chaque fonction reçoit l'état, la vue locale et les
// actions de l'application, et renvoie un nœud DOM. Les données d'email
// passent toujours par textContent, jamais par innerHTML.

import { TEXTES } from "../textes/fr.js";
import { formaterNombre, formaterPoids } from "../format.js";
import { nombre, poids } from "../moteur.js";
import { CATALOGUE } from "../catalogue.js";
import {
  APPAREILS, parCopie,
  MESSAGERIES, bilanDeclare, lienGmailGroupe, lireNombre, poidsMesure, rechercheGroupee, rechercheTexte,
} from "../guide.js";

const SITE_DCD = "https://digital-cleanup-day.fr";

const DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" });

function el(balise, attributs = {}, ...enfants) {
  const noeud = document.createElement(balise);
  for (const [nom, valeur] of Object.entries(attributs)) {
    if (valeur === false || valeur === null || valeur === undefined) continue;
    if (nom === "surClic") noeud.addEventListener("click", valeur);
    else if (nom === "surChangement") noeud.addEventListener("change", valeur);
    else if (nom === "surSaisie") noeud.addEventListener("input", valeur);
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
    el("p", { class: "chapeau" }, t.chapeau),
    el("p", { class: "actions" },
      el("button", {
        id: "guider", type: "button", class: "principal", "aria-describedby": "aide-guider", surClic: actions.ouvrirGuide,
      }, t.guider),
      actions.gmailDisponible && el("button", {
        id: "connecter", type: "button", "aria-describedby": "aide-connecter", surClic: actions.connecter,
      }, t.connecter)),
    el("p", { id: "aide-guider", class: "aide" }, t.avisGuide),
    actions.gmailDisponible && el("p", { id: "aide-connecter", class: "aide" }, t.autorisation),
    el("div", { class: "colonnes" },
      el("div", {},
        el("h2", {}, t.titreInutile),
        el("p", {}, t.inutile),
        el("ul", {}, t.types.map(([nom, regle]) => el("li", {}, el("strong", {}, nom), ` ${regle}`))),
        el("p", {}, t.jamais)),
      el("div", {},
        el("h2", {}, t.titreChoix),
        t.choix.map((texte) => el("p", {}, texte)))),
  );
}

// Lit les nombres saisis dans le guide. L'écran ne se redessine pas à chaque
// frappe : l'état les reçoit au changement de messagerie et au bilan.
export function lireNombresDeclares() {
  const declare = {};
  for (const categorie of CATALOGUE.categories) {
    const champ = document.getElementById(`nombre-${categorie.id}`);
    if (champ) declare[categorie.id] = lireNombre(champ.value);
  }
  return declare;
}

// Lit l'espace occupé avant et après, tel que saisi.
export function lireMesure() {
  const valeur = (id, repli) => document.getElementById(id)?.value ?? repli;
  return { avant: valeur("mesure-avant", ""), apres: valeur("mesure-apres", ""), unite: valeur("mesure-unite", "Go") };
}

function texteDirect(declare) {
  const t = TEXTES.guide;
  const bilan = bilanDeclare(CATALOGUE, declare);
  return bilan.nombre > 0 ? t.direct(formaterNombre(bilan.nombre), formaterPoids(bilan.poids)) : t.directVide;
}

function texteMesure(mesure) {
  const poids = poidsMesure(mesure);
  return poids === null ? "" : TEXTES.guide.mesureDirecte(formaterPoids(poids));
}

function majMesure() {
  const direct = document.getElementById("mesure-directe");
  if (direct) direct.textContent = texteMesure(lireMesure());
}

function champMesure(id, libelle, valeur) {
  return el("p", { class: "champ" },
    el("label", { for: id }, libelle),
    el("input", {
      id, class: "nombre", type: "text", inputmode: "decimal", autocomplete: "off", size: "6", value: valeur,
      surSaisie: majMesure,
    }));
}

function blocMesure(etat, messagerie) {
  const t = TEXTES.guide;
  const ou = t.ouMesure[messagerie.syntaxe] ?? t.ouMesure.autre;
  return [
    el("h2", { id: "titre-mesure" }, t.titreMesure),
    el("p", { class: "aide" }, `${t.mesure} ${ou}`),
    el("div", { class: "mesure" },
      champMesure("mesure-avant", t.mesureAvant, etat.mesure.avant),
      champMesure("mesure-apres", t.mesureApres, etat.mesure.apres),
      el("p", { class: "champ" },
        el("label", { for: "mesure-unite" }, t.mesureUnite),
        el("select", { id: "mesure-unite", surChangement: majMesure },
          ["Go", "Mo"].map((unite) => el("option", { value: unite, selected: unite === etat.mesure.unite }, unite))))),
    el("p", { id: "mesure-directe", class: "direct", "aria-live": "polite" }, texteMesure(etat.mesure)),
  ];
}

function captureOutlook() {
  const t = TEXTES.guide.outlook;
  return el("figure", { class: "capture" },
    el("img", { src: "images/recherche-outlook.webp", alt: t.figure, width: "520", height: "48" }),
    el("figcaption", {}, t.legendeFigure));
}

function aideOutlook() {
  const t = TEXTES.guide.outlook;
  return [
    el("details", { class: "plus-loin" },
      el("summary", {}, t.titreComposer),
      el("dl", { class: "composer" }, t.composer.map(([code, sens]) => [
        el("dt", {}, el("code", {}, code)),
        el("dd", {}, sens),
      ]))),
    el("p", { class: "aide" }, t.nonVerifie),
  ];
}

function typesCoches(vue) {
  return CATALOGUE.categories.filter((categorie) => vue.groupe.has(categorie.id));
}

function rechercheCochee(vue) {
  const choisies = typesCoches(vue);
  return choisies.length > 0 ? rechercheGroupee(choisies.map((categorie) => categorie.criteres)) : "";
}

// Met à jour le lien vers Gmail sans redessiner l'écran : les nombres déjà
// saisis restent en place.
function majSelection(vue) {
  const t = TEXTES.guide.gmail;
  const choisies = typesCoches(vue);
  const lien = document.getElementById("ouvrir-gmail");
  const copier = document.getElementById("copier-recherche");
  const resume = document.getElementById("resume-selection");
  if (!lien || !copier || !resume) return;
  lien.hidden = choisies.length === 0;
  copier.hidden = choisies.length === 0;
  if (choisies.length > 0) lien.href = lienGmailGroupe(choisies.map((categorie) => categorie.criteres));
  else lien.removeAttribute("href");
  resume.textContent = choisies.length > 0 ? t.selection(choisies.length) : t.aucun;
}

// Textes du parcours « copier puis coller » : Outlook, ou Gmail sur téléphone.
function textesCopie(messagerie) {
  return messagerie.syntaxe === "gmail" ? TEXTES.guide.gmailTelephone : TEXTES.guide.outlook;
}

function celluleRecherche(categorie, messagerie, actions) {
  const t = TEXTES.guide;
  const c = textesCopie(messagerie);
  const recherche = rechercheTexte(messagerie, categorie.criteres, Date.now());
  if (recherche === null) return el("td", { class: "mots" }, t.autre.types[categorie.id]);
  // Un seul geste : le clic copie la recherche et ouvre la messagerie dans un nouvel
  // onglet. Le texte de la recherche reste replié, il n'aide que les curieux.
  const suite = el("p", { id: `copie-${categorie.id}`, class: "copie", role: "status" });
  return el("td", { class: "recherche" },
    el("a", {
      id: `copier-${categorie.id}`, class: "bouton", href: messagerie.adresse,
      target: "_blank", rel: "noopener noreferrer",
      "aria-label": `${c.copierOuvrirDe(libelleDe(categorie.id))} ${t.nouvelOnglet}`,
      surClic: () => actions.copierRecherche(recherche, suite, c),
    }, c.copierOuvrir),
    suite,
    el("details", { class: "texte-recherche" },
      el("summary", {}, t.outlook.voirTexte),
      el("code", {}, recherche)));
}

function ligneType(etat, vue, categorie, messagerie, actions) {
  const t = TEXTES.guide;
  const copie = parCopie(messagerie, etat.appareil);
  // Cases à cocher : seulement quand un lien peut réunir plusieurs types.
  const gmail = messagerie.id === "gmail" && !copie;
  const libelle = libelleDe(categorie.id);
  const nom = [
    el("span", { class: "libelle" }, libelle),
    el("span", { class: "regle" }, TEXTES.categories[categorie.id].regle),
  ];
  return el("tr", {},
    el("th", { scope: "row" }, gmail
      ? el("span", { class: "case" },
        el("input", {
          id: `cocher-${categorie.id}`, type: "checkbox", checked: vue.groupe.has(categorie.id),
          "aria-label": t.cocher(libelle),
          surChangement: (evenement) => {
            if (evenement.currentTarget.checked) vue.groupe.add(categorie.id);
            else vue.groupe.delete(categorie.id);
            majSelection(vue);
          },
        }),
        el("label", { for: `cocher-${categorie.id}` }, nom))
      : nom),
    !gmail && (copie
      ? celluleRecherche(categorie, messagerie, actions)
      : el("td", { class: "mots" }, t.autre.types[categorie.id])),
    el("td", { class: "chiffre" },
      el("input", {
        id: `nombre-${categorie.id}`, class: "nombre", type: "text", inputmode: "numeric", autocomplete: "off", size: "5",
        "aria-label": t.nombreDe(libelle),
        value: etat.declare[categorie.id] ? String(etat.declare[categorie.id]) : "",
        surSaisie: () => {
          const direct = document.getElementById("bilan-direct");
          if (direct) direct.textContent = texteDirect({ ...etat.declare, ...lireNombresDeclares() });
        },
      })),
  );
}

export function rendreGuide(etat, vue, actions) {
  const t = TEXTES.guide;
  const messagerie = MESSAGERIES.find((m) => m.id === etat.messagerie) ?? MESSAGERIES[0];
  const copie = parCopie(messagerie, etat.appareil);
  const gmailTelephone = messagerie.id === "gmail" && copie;
  // « gmail » désigne ici le parcours par lien, sur ordinateur.
  const gmail = messagerie.id === "gmail" && !copie;
  const outlook = messagerie.syntaxe === "outlook";
  const propre = gmail ? t.gmail
    : gmailTelephone ? { ...t.autre, etapes: t.gmailTelephone.etapes }
      : { ...t.autre, ...(outlook ? { etapes: t.outlook.etapes } : {}) };
  const choisies = typesCoches(vue);
  return el("div", { class: "ecran large" },
    titre(t.titre),
    el("p", {}, t.intro, el("a", { href: "questions/" }, t.introLien), "."),
    el("div", { class: "guide" },
      el("div", { class: "guide-principal" },
        el("p", { class: "saisie" },
          el("label", { for: "messagerie" }, t.messagerie),
          el("select", {
            id: "messagerie",
            surChangement: (evenement) => actions.choisirMessagerie(evenement.currentTarget.value),
          }, MESSAGERIES.map((m) => el("option", { value: m.id, selected: m.id === messagerie.id }, m.nom)))),
        // L'appareil ne change les gestes que pour Gmail.
        messagerie.id === "gmail" && el("p", { class: "saisie" },
          el("label", { for: "appareil" }, t.appareil),
          el("select", {
            id: "appareil",
            surChangement: (evenement) => actions.choisirAppareil(evenement.currentTarget.value),
          }, APPAREILS.map((a) => el("option", { value: a, selected: a === etat.appareil }, t.appareils[a])))),
        el("p", {}, gmail
          ? propre.chapeau
          : gmailTelephone ? t.gmailTelephone.chapeau : outlook ? t.outlook.chapeau : (messagerie.adresse ? propre.chapeau(messagerie.nom) : propre.chapeauSansNom)),
        outlook && captureOutlook(),
        el("table", { class: "categories types" },
          el("thead", {}, el("tr", {},
            el("th", { scope: "col" }, t.colonneType),
            !gmail && el("th", { scope: "col" }, copie ? t.colonneRecherche : t.colonneMots),
            el("th", { scope: "col", class: "chiffre" }, t.colonneNombre))),
          el("tbody", {}, CATALOGUE.categories.map((categorie) => ligneType(etat, vue, categorie, messagerie, actions)))),
        gmail
          ? [
            el("p", { id: "resume-selection", class: "selection", "aria-live": "polite" },
              choisies.length > 0 ? propre.selection(choisies.length) : propre.aucun),
            el("p", { class: "actions" },
              el("a", {
                id: "ouvrir-gmail", class: "bouton principal", target: "_blank", rel: "noopener noreferrer",
                hidden: choisies.length === 0,
                href: choisies.length > 0 ? lienGmailGroupe(choisies.map((categorie) => categorie.criteres)) : null,
              }, propre.ouvrir, " ", el("span", { class: "invisible" }, t.nouvelOnglet)),
              el("button", {
                id: "copier-recherche", type: "button", hidden: choisies.length === 0,
                surClic: (evenement) => actions.copier(rechercheCochee(vue), evenement.currentTarget),
              }, propre.copier)),
          ]
          : !copie && messagerie.adresse && el("p", { class: "actions" },
            el("a", {
              id: "ouvrir-messagerie", class: "bouton principal", href: messagerie.adresse,
              target: "_blank", rel: "noopener noreferrer",
            }, propre.ouvrir(messagerie.nom), " ", el("span", { class: "invisible" }, t.nouvelOnglet))),
        el("p", { class: "aide" }, t.aNoter, gmail && ` ${propre.note}`)),
      el("aside", { class: "guide-aide", "aria-labelledby": "titre-etapes" },
        el("h2", { id: "titre-etapes" }, t.titreEtapes),
        el("ol", {}, propre.etapes.map((etape) => el("li", {}, etape))),
        gmail && el("p", { class: "aide" }, propre.comptes),
        outlook && aideOutlook(),
        gmailTelephone && t.gmailTelephone.aides.map((aide) => el("p", { class: "aide" }, aide)),
        blocMesure(etat, messagerie),
        el("h2", { id: "titre-direct" }, t.titreDirect),
        el("p", { id: "bilan-direct", class: "direct", "aria-live": "polite" }, texteDirect(etat.declare)),
        etat.erreur && el("p", { id: "erreur-guide", class: "alerte", role: "alert" }, etat.erreur),
        el("p", { class: "actions" },
          el("button", { id: "voir-bilan", type: "button", surClic: actions.voirBilanGuide }, t.bilan),
          el("button", { id: "recommencer", type: "button", class: "discret", surClic: actions.retourAccueil }, t.recommencer)))),
    el("p", { class: "aide" }, t.logiciel, el("a", { href: `${SITE_DCD}/guides/e-mails/` }, t.logicielLien), "."),
  );
}

export function rendreBilanGuide(etat, vue, actions) {
  const t = TEXTES.bilanGuide;
  const bilan = bilanDeclare(CATALOGUE, etat.declare);
  const mesure = poidsMesure(etat.mesure);
  return el("div", { class: "ecran" },
    titre(t.titre),
    el("p", { class: "resultat" },
      el("span", { class: "resultat-nombre" }, bilan.nombre > 0 ? t.total(formaterNombre(bilan.nombre)) : t.totalInconnu),
      el("span", { class: "resultat-poids" },
        mesure === null ? t.poids(formaterPoids(bilan.poids)) : t.poidsMesure(formaterPoids(mesure)))),
    mesure !== null && el("p", {}, t.origineMesure, bilan.nombre > 0 && ` ${t.estimation(formaterPoids(bilan.poids))}`),
    bilan.nombre > 0 && el("table", { class: "categories" },
      el("thead", {}, el("tr", {},
        el("th", { scope: "col" }, t.colonneCategorie),
        el("th", { scope: "col", class: "chiffre" }, t.colonneNombre),
        el("th", { scope: "col", class: "chiffre" }, t.colonnePoids))),
      el("tbody", {}, bilan.categories.map((categorie) => el("tr", {},
        el("th", { scope: "row" }, libelleDe(categorie.id)),
        el("td", { class: "chiffre" }, formaterNombre(categorie.nombre)),
        el("td", { class: "chiffre" }, t.poids(formaterPoids(categorie.poids))))))),
    bilan.nombre > 0 && el("p", {}, t.methode),
    mesure === null && el("p", {}, t.conseilMesure),
    el("p", {}, t.corbeille),
    el("p", { class: "actions" },
      el("button", { id: "corriger", type: "button", surClic: actions.corrigerGuide }, t.corriger),
      el("button", { id: "recommencer", type: "button", surClic: actions.retourAccueil }, t.recommencer)),
    el("p", {}, TEXTES.bilan.suite, el("a", { href: SITE_DCD }, TEXTES.bilan.suiteLien), "."),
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
    el("p", {}, t.suite, el("a", { href: SITE_DCD }, t.suiteLien), "."),
  );
}

export const ECRANS = {
  accueil: rendreAccueil,
  guide: rendreGuide,
  bilanGuide: rendreBilanGuide,
  analyse: rendreAnalyse,
  choix: rendreChoix,
  confirmation: rendreConfirmation,
  nettoyage: rendreNettoyage,
  bilan: rendreBilan,
};
