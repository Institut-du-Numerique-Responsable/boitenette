<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Institut-du-Numerique-Responsable/.github/main/profile/assets/inr-logo-horizontal-blanc.svg">
    <img src="https://raw.githubusercontent.com/Institut-du-Numerique-Responsable/.github/main/profile/assets/inr-logo-horizontal-couleur.svg" alt="Institut du Numérique Responsable" width="300">
  </picture>
</p>

🇬🇧 [English version](README.en.md)

# Boîte Nette

Boîte Nette aide chacun à vider sa messagerie des emails devenus inutiles. L'outil montre ce qu'il a trouvé, met à la corbeille ce que vous choisissez, puis affiche le nombre d'emails et une estimation du poids libéré.

L'Institut du Numérique Responsable (INR) développe cet outil pour le Digital Cleanup Day. Il rejoindra la boîte à outils du site de l'événement.

## Où en est le projet

| Étape | État |
|---|---|
| Parcours automatique sur une boîte fictive | Code conservé et testé, retiré de l'interface |
| Parcours sans connexion : recherches ouvertes dans Gmail (une par type ou groupées), recherches à copier pour Outlook.com et Microsoft 365, mots à chercher pour huit autres messageries, suppression par la personne, bilan mesuré (espace occupé avant et après) ou estimé | Fait, en ligne. Sans limite d'utilisateurs ni vérification de Google |
| Fournisseur Gmail et connexion Google | Code écrit et testé sur une fausse API. Inactif tant qu'aucun identifiant Google n'est configuré |
| Essai sur de vrais comptes Gmail de test | À faire |
| Dossier de vérification auprès de Google | À faire |
| Ouverture au public | Après la réponse de Google |
| Outlook connecté | Deuxième version |

Le prototype déroule le parcours complet dans le navigateur, sur environ 9 000 emails inventés. Il ne se connecte à aucune messagerie.

Vous pouvez l'essayer en ligne : <https://boitenette.institutnr.org/>.

## Essayer le prototype

Il vous faut Python 3 pour servir la page. Le projet n'installe aucune dépendance.

```bash
git clone https://github.com/Institut-du-Numerique-Responsable/boitenette.git
cd boitenette
python3 -m http.server --directory site 8000
```

Ouvrez `http://localhost:8000` : l'outil s'ouvre sur l'écran de nettoyage.

Pour lancer les 107 tests, avec Node.js 20 ou plus :

```bash
npm test
```

## Le parcours

1. **Analyse.** L'outil parcourt la boîte et ne modifie rien. Vous pouvez l'arrêter.
2. **Choix.** Un tableau présente chaque catégorie avec son nombre d'emails et son poids estimé. Aucune case n'est cochée d'avance. « Voir » liste les emails d'une catégorie, et « Garder cet email » en retire un de la sélection.
3. **Confirmation.** L'outil rappelle le nombre et le poids, puis attend votre accord.
4. **Nettoyage.** L'outil déplace les emails vers la corbeille, par paquets.
5. **Bilan.** L'outil affiche ce qu'il a déplacé. « Annuler » remet les emails à leur place.

## Ce que l'outil propose de mettre à la corbeille

| Catégorie | Règle |
|---|---|
| Emails de plus de 10 Mo | reçus il y a plus d'un an |
| Publicités | reçues il y a plus d'un an |
| Notifications de réseaux sociaux | reçues il y a plus de six mois |
| Avis de livraison | reçus il y a plus de six mois, sans pièce jointe |
| Invitations d'agenda | reçues il y a plus de six mois |
| Codes de vérification et confirmations d'adresse | reçus il y a plus de six mois, sans pièce jointe |
| Enquêtes de satisfaction et sondages | reçus il y a plus de six mois, sans pièce jointe |
| Alertes d'emploi et d'annonces | reçues il y a plus de six mois |
| Emails de 1 à 10 Mo | reçus il y a plus d'un an |

Les pièces jointes et les vieilles publicités libèrent la majeure partie de la place. Les invitations et les avis de livraison sont nombreux mais légers.

## Mesurer le résultat

Le bilan donne un nombre d'emails et un poids. Deux mesures existent.

- **Poids mesuré.** La personne relève l'espace occupé affiché par sa messagerie avant le nettoyage, puis après avoir vidé la corbeille. L'écart est le poids libéré.
- **Poids estimé.** La personne note le nombre d'emails supprimés par type. Le poids vaut la somme des nombres multipliés par un poids par email : 75 Ko (hypothèse du calculateur du Digital Cleanup Day), 3 Mo pour un email de 1 à 10 Mo, 16 Mo pour un email de plus de 10 Mo. Ces deux chiffres sont la moyenne géométrique des bornes de la tranche, arrondie : √(1 × 10) ≈ 3 et √(10 × 25) ≈ 16, avec 25 Mo pour limite courante d'un email.

La moyenne géométrique convient à une grandeur très étalée comme la taille des emails, où les petits sont bien plus nombreux que les gros. C'est une hypothèse de l'outil, sans mesure sur de vraies boîtes.

Un email qui répond à deux règles compte une seule fois, dans la première catégorie du tableau. Le fichier [`site/src/catalogue.js`](site/src/catalogue.js) contient toutes les règles.

## Garde-fous

- L'outil ne coche rien à votre place et ne déplace rien sans confirmation.
- L'outil met les emails à la corbeille. Il n'efface rien pour de bon et ne vide pas la corbeille.
- L'outil laisse de côté les emails marqués d'une étoile, les emails envoyés, les brouillons et ceux que vous avez rangés sous un libellé.
- La règle des avis de livraison écarte les emails avec pièce jointe, pour épargner les factures.
- Le bilan compte les seuls emails que la messagerie confirme avoir déplacés. Après une interruption, il dit ce qui est fait et ce qui reste.

## Comment l'outil mesure le poids

Le nombre d'emails est exact. Le poids est une estimation :

- l'outil lit la taille exacte des emails de 1 Mo et plus, qui portent l'essentiel du poids ;
- il range les autres dans six tranches de taille et compte chaque tranche à sa valeur médiane.

Gmail limite la lecture à environ 300 emails par minute et par personne. Lire la taille de chaque email prendrait près d'une demi-heure pour 8 000 emails.

La messagerie libère la place quand vous videz la corbeille, ou au bout de 30 jours.

## Vie privée

L'outil tourne dans votre navigateur, qui parle à la messagerie sans intermédiaire. Le serveur de l'INR sert des fichiers statiques. Il ne reçoit ni email, ni mot de passe, ni jeton de connexion. L'outil n'écrit rien dans le navigateur.

L'INR mesure la fréquentation avec Matomo, installé sur son serveur, à partir du journal de Nginx : aucun script dans les pages, aucun cookie, adresse IP tronquée. La page [Données personnelles](https://boitenette.institutnr.org/confidentialite/) détaille ce traitement.

## Messageries

| Messagerie | Ce que l'outil prévoit |
|---|---|
| Gmail | Analyse, mise à la corbeille et bilan, dans la première version |
| Outlook.com, Hotmail, Microsoft 365 | Recherches écrites par l'outil, à coller dans la barre de recherche. Vérifiées le 20 décembre 2026 sur Microsoft 365, pas sur Outlook.com. Outlook n'ouvre aucune recherche depuis un lien |
| Orange, Free, Yahoo, iCloud et autres | Fiches de recherches à copier dans la messagerie, sans calcul du poids |

Les messageries de la troisième ligne n'offrent pas d'accès depuis un navigateur.

## Organisation du code

Le code n'utilise ni framework ni étape de compilation. Le dossier `site/` se publie tel quel.

| Fichier | Rôle |
|---|---|
| `site/src/catalogue.js` | Les catégories, leurs règles et les tranches de taille. Données seules. |
| `site/src/moteur.js` | Analyse, nettoyage, bilan et annulation. Il ignore tout de la messagerie. |
| `site/src/guide.js` | Le parcours sans connexion : lien de recherche Gmail, recherche à copier, lecture des nombres saisis, mesure avant et après, bilan. |
| `site/src/fournisseurs/demo.js` | La boîte fictive en mémoire, pour le tutoriel et les tests. |
| `site/src/fournisseurs/gmail.js` | Le fournisseur Gmail : même contrat, par l'API de Gmail. |
| `site/src/fournisseurs/requete-gmail.js` | La traduction des critères du catalogue en recherche Gmail. |
| `site/src/fournisseurs/requete-outlook.js` | La traduction des mêmes critères en recherche Outlook, à coller dans sa barre de recherche. |
| `site/src/fournisseurs/file-appels.js` | La file des appels : débit sous le quota, nouvelles tentatives. |
| `site/src/connexion-google.js` | La connexion Google, chargée au clic. |
| `site/src/config.js` | L'identifiant client Google. Vide : tutoriel seul. |
| `site/src/etat.js` | L'état unique de l'interface et ses transitions. |
| `site/src/interface/` | Les six écrans et leur enchaînement. |
| `site/src/textes/fr.js` | Tous les textes affichés. |
| `site/questions/`, `site/mentions-legales/`, `site/confidentialite/`, `site/accessibilite/` | La foire aux questions et les pages d'information, en HTML sans script. |
| `infra/` | Configurations Nginx, scripts d'installation et d'import Matomo. |
| `tests/` | Les tests du moteur, du fournisseur et de l'état. |

Pour brancher une autre messagerie, écrivez un fournisseur qui expose les quatre opérations décrites en tête de `demo.js`.

Deux documents détaillent les choix : la [conception de la première version](docs/conception/2026-12-20-conception-v1.md) et le [plan du prototype](docs/plans/2026-12-20-prototype-boite-fictive.md).

La [procédure de livraison](docs/deploiement.md) décrit l'installation sur le serveur de l'INR.

## Limites connues du prototype

- Nous avons vérifié le parcours dans Chrome. Firefox, Safari et Edge restent à essayer.
- Le parcours au clavier seul, avec un lecteur d'écran et à 200 % de zoom reste à vérifier.
- L'interface n'a pas de tests automatiques.
- L'interface existe en français seulement.

## Questions ouvertes

1. **Réponse de Google.** L'accès à Gmail demande une autorisation que Google classe « restreinte » et vérifie avant toute ouverture au public. Deux points dépendent de sa réponse :
   - La documentation lie l'audit de sécurité payant au passage des données par un serveur. Boîte Nette n'en a pas, mais aucune page n'écrit qu'un outil de ce type en est dispensé.
   - La liste des usages approuvés par Google ne cite pas le nettoyage de boîte.
2. **Solution de repli.** Si Google refuse, le même catalogue alimentera un script Google Sheets que chaque personne copie dans son propre compte.
3. **Mise à la corbeille par paquets.** La documentation de Gmail ne confirme pas qu'un appel groupé peut poser le libellé de corbeille. Le branchement à Gmail vérifiera ce point en premier.
4. **Décisions de l'INR.** Le nom de domaine de l'outil, le compte Google Cloud qui portera le dossier et la date d'ouverture.
5. **Compteur collectif.** Le site du Digital Cleanup Day pourrait additionner les bilans que les participants déclarent.

## Choix écartés

- **Un service qui se connecte aux boîtes depuis le serveur, avec le mot de passe de la personne.** Un site qui demande le mot de passe d'une messagerie ressemble à une tentative d'hameçonnage. L'INR porterait aussi la responsabilité d'un accès complet aux boîtes du public.
- **Un exécutable à télécharger.** macOS et Windows bloquent les programmes non signés, et la signature coûte chaque année.
- **Un équivalent CO₂ dans le bilan.** Les chiffres d'émissions par email stocké sont contestés. Le bilan affiche le nombre et le poids.
- **La lecture de la date des événements dans les invitations.** Elle consomme trop de quota Gmail. La première version se fie à l'ancienneté de l'email.

## Contribuer

Ouvrez une *issue* pour signaler un défaut ou proposer une règle, ou une *pull request* avec vos changements. Lancez `npm test` avant d'envoyer.

## Licence et réutilisation

L'INR publie Boîte Nette sous la [Licence publique de l'Union européenne, version 1.2](LICENSE) (EUPL-1.2). La Commission européenne rédige cette licence libre et la publie dans 23 langues de l'Union, dont le français. Chaque version linguistique a la même valeur juridique.

Vous pouvez utiliser, copier, modifier et redistribuer l'outil, y compris pour d'autres événements ou d'autres organisations. La licence pose deux conditions :

- **Citer la source.** Vous conservez les mentions de droit d'auteur et de licence, et vous signalez vos modifications.
- **Partager à l'identique.** Vous publiez votre version modifiée sous EUPL-1.2 ou sous l'une des licences compatibles que l'annexe de la licence énumère. Cette condition vaut aussi si vous proposez votre version comme service en ligne.

Pour citer le projet, reprenez les informations du fichier [`CITATION.cff`](CITATION.cff) :

> Institut du Numérique Responsable, *Boîte Nette*, logiciel sous licence EUPL-1.2.

### Éléments hors licence EUPL

- **Logos.** Les logos du Digital Cleanup Day et de l'Institut du Numérique Responsable (`site/images/`) sont des marques. Si vous réutilisez l'outil pour un autre événement, remplacez-les par les vôtres.
- **Police Poppins.** Indian Type Foundry publie Poppins sous licence SIL Open Font License 1.1. Le texte de la licence accompagne le fichier dans `site/polices/`.
- **Charte graphique.** L'interface suit la charte web du Digital Cleanup Day : couleurs, typographie, forme des boutons et des cartes.
