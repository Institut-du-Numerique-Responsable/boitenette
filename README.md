<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Institut-du-Numerique-Responsable/.github/main/profile/assets/inr-logo-horizontal-blanc.svg">
    <img src="https://raw.githubusercontent.com/Institut-du-Numerique-Responsable/.github/main/profile/assets/inr-logo-horizontal-couleur.svg" alt="Institut du Numérique Responsable" width="300">
  </picture>
</p>

🇬🇧 [English version](README.en.md)

# Boîte Nette

Boîte Nette aide chacun à vider sa messagerie des emails devenus inutiles. L'outil prépare les recherches, vous supprimez les emails dans votre messagerie, puis il affiche le nombre d'emails que vous avez noté et le poids libéré. Il ne se connecte à aucune boîte.

L'Institut du Numérique Responsable (INR) développe cet outil pour le Digital Cleanup Day. Le site de l'événement [le présente](https://digital-cleanup-day.fr/outils/boite-nette/).

## Où en est le projet

L'outil est en ligne : <https://boitenette.institutnr.org/>. Il propose :

- pour Gmail, une recherche par type ou groupée, ouverte dans un nouvel onglet ;
- pour Outlook.com et Microsoft 365, des recherches à copier ;
- pour huit autres messageries, des mots à chercher.

Il n'y a ni limite d'utilisateurs, ni autorisation à donner à Google.

## Essayer l'outil en local

Il vous faut Python 3 pour servir la page. Le projet n'installe aucune dépendance.

```bash
git clone https://github.com/Institut-du-Numerique-Responsable/boitenette.git
cd boitenette
python3 -m http.server --directory site 8000
```

Ouvrez `http://localhost:8000` : l'outil s'ouvre sur l'écran de nettoyage.

Pour lancer les tests, avec Node.js 20 ou plus :

```bash
npm test
```

## Le parcours

1. **Messagerie.** Vous choisissez la vôtre. Les recherches s'adaptent.
2. **Nettoyage.** Pour chaque type d'emails, vous ouvrez ou copiez la recherche, puis vous supprimez ce que vous voulez dans votre messagerie. L'outil ne coche rien d'avance.
3. **Bilan.** Vous notez les nombres d'emails supprimés, ou l'espace occupé avant et après. L'outil affiche le total et le poids libéré.

## Ce que l'outil propose de supprimer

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

Un email qui répond à deux règles apparaît dans les deux recherches tant que vous ne l'avez pas supprimé. Le fichier [`site/src/catalogue.js`](site/src/catalogue.js) contient toutes les règles.

## Garde-fous

- L'outil ne supprime rien : vous agissez dans votre messagerie, et les emails supprimés vont dans sa corbeille.
- Les recherches Gmail écartent les emails marqués d'une étoile, les emails envoyés, les brouillons et ceux que vous avez rangés sous un libellé.
- La règle des avis de livraison écarte les emails avec pièce jointe, pour épargner les factures.

La messagerie libère la place quand vous videz la corbeille. Gmail la vide au bout de 30 jours.

## Vie privée

L'outil tourne dans votre navigateur et n'accède pas à votre messagerie : il l'ouvre dans un nouvel onglet. Le serveur de l'INR sert des fichiers statiques. Il ne reçoit ni email, ni mot de passe, ni les nombres que vous saisissez. L'outil n'écrit rien dans le navigateur.

L'INR mesure la fréquentation avec Matomo, installé sur son serveur, à partir du journal de Nginx : aucun script dans les pages, aucun cookie, adresse IP tronquée. La page [Données personnelles](https://boitenette.institutnr.org/confidentialite/) détaille ce traitement.

## Messageries

| Messagerie | Ce que l'outil propose |
|---|---|
| Gmail | Recherches par type ou groupées, ouvertes par un lien |
| Outlook.com, Hotmail, Microsoft 365 | Recherches écrites par l'outil, à coller dans la barre de recherche. Vérifiées le 20 décembre 2026 sur Microsoft 365, pas sur Outlook.com. Outlook n'ouvre aucune recherche depuis un lien |
| Orange, Free, Yahoo, iCloud et autres | Mots à chercher, type par type |

## Organisation du code

Le code n'utilise ni framework ni étape de compilation. Le dossier `site/` se publie tel quel.

| Fichier | Rôle |
|---|---|
| `site/src/catalogue.js` | Les catégories et leurs règles. Données seules. |
| `site/src/guide.js` | Le parcours : lien de recherche Gmail, recherche à copier, lecture des nombres saisis, mesure avant et après, bilan. |
| `site/src/fournisseurs/requete-gmail.js` | La traduction des critères du catalogue en recherche Gmail. |
| `site/src/fournisseurs/requete-outlook.js` | La traduction des mêmes critères en recherche Outlook, à coller dans sa barre de recherche. |
| `site/src/etat.js` | L'état unique de l'interface et ses transitions. |
| `site/src/interface/` | Les deux écrans, guide et bilan, et leur enchaînement. |
| `site/src/textes/fr.js` | Tous les textes affichés. |
| `site/questions/`, `site/mentions-legales/`, `site/confidentialite/`, `site/accessibilite/` | La foire aux questions et les pages d'information, en HTML sans script. |
| `infra/` | Configurations Nginx, scripts d'installation et d'import Matomo. |
| `tests/` | Les tests des recherches, du bilan, de l'état et de l'accessibilité. |

Pour ajouter une messagerie, complétez la liste `MESSAGERIES` de `site/src/guide.js`.

Deux documents détaillent les choix : la [conception de la première version](docs/conception/2026-12-20-conception-v1.md) et le [plan du prototype](docs/plans/2026-12-20-prototype-boite-fictive.md). Ils portent sur le parcours connecté à Gmail, retiré le 1er janvier 2027 parce qu'aucun écran n'y menait. Son code reste dans l'historique Git, au commit `151f8bd`.

La [procédure de livraison](docs/deploiement.md) décrit l'installation sur le serveur de l'INR.

## Limites connues

- Nous avons vérifié le parcours dans Chrome. Firefox, Safari et Edge restent à essayer.
- Le parcours au clavier seul, avec un lecteur d'écran et à 200 % de zoom reste à vérifier.
- Les tests automatiques de l'interface portent sur l'accessibilité du guide et du bilan, pas sur un parcours dans un navigateur.
- L'interface existe en français seulement.

## Question ouverte

**Compteur collectif.** Le site du Digital Cleanup Day pourrait additionner les bilans que les participants déclarent.

## Choix écartés

- **Un service qui se connecte aux boîtes depuis le serveur, avec le mot de passe de la personne.** Un site qui demande le mot de passe d'une messagerie ressemble à une tentative d'hameçonnage. L'INR porterait aussi la responsabilité d'un accès complet aux boîtes du public.
- **Un exécutable à télécharger.** macOS et Windows bloquent les programmes non signés, et la signature coûte chaque année.
- **Un équivalent CO₂ dans le bilan.** Les chiffres d'émissions par email stocké sont contestés. Le bilan affiche le nombre et le poids.
- **La lecture de la date des événements dans les invitations.** Une recherche de messagerie ne la connaît pas. L'outil se fie à l'ancienneté de l'email.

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
