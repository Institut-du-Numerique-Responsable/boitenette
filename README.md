# Boîte Nette

Boîte Nette aide chacun à vider sa messagerie des emails devenus inutiles, puis affiche le nombre d'emails supprimés et une estimation du poids libéré.

L'Institut du Numérique Responsable prépare cet outil pour les opérations du Digital Cleanup Day. Il rejoindra la boîte à outils du site de l'événement.

## État du projet

Le dépôt contient un prototype : le parcours complet tourne dans le navigateur sur une boîte fictive d'environ 9 000 emails inventés. Le prototype ne se connecte à aucune messagerie.

Le branchement à Gmail reste à faire. Il dépend de la vérification de l'application par Google (voir « Questions ouvertes »). Le détail figure dans le [document de conception](docs/conception/2026-12-20-conception-v1.md) et dans le [plan du prototype](docs/plans/2026-12-20-prototype-boite-fictive.md).

## Essayer le prototype

Il vous faut Python 3 pour servir la page, et Node.js 20 ou plus pour les tests. Le projet n'installe aucune dépendance.

```bash
python3 -m http.server --directory site 8000
```

Ouvrez ensuite `http://localhost:8000` et cliquez sur « Analyser la boîte fictive ».

Pour lancer les tests du moteur :

```bash
npm test
```

## À qui s'adresse l'outil

Au grand public, sans compétence technique. La personne ouvre une page web, se connecte à sa messagerie et suit les étapes. Elle n'installe rien et ne tape aucune commande.

## Ce que l'outil propose de supprimer

- les invitations d'agenda reçues il y a plus de six mois ;
- les avis d'expédition et de livraison anciens ;
- les publicités et lettres d'information anciennes ;
- les notifications anciennes des réseaux sociaux ;
- les emails volumineux, à cause de leurs pièces jointes.

Les invitations et les avis de livraison sont nombreux mais légers. Les pièces jointes et les vieilles publicités libèrent la majeure partie de la place. Le parcours les présente donc en premier.

## Déroulé prévu

1. La personne clique sur « Se connecter avec Google ». La connexion Microsoft arrive avec la deuxième version.
2. L'outil analyse la boîte et ne supprime rien. Il affiche, pour chaque catégorie, le nombre d'emails et leur poids estimé.
3. La personne coche les catégories à nettoyer et confirme.
4. L'outil déplace les emails choisis vers la corbeille.
5. L'outil affiche le bilan et explique comment vider la corbeille. La messagerie ne libère la place qu'à ce moment-là, ou après 30 jours.

## Garde-fous

- L'analyse seule est le mode par défaut. Chaque suppression demande une confirmation.
- L'outil déplace les emails vers la corbeille. Il n'efface rien de façon définitive.
- L'outil écarte les emails suivis (marqués d'une étoile).
- Chaque catégorie applique un seuil d'ancienneté.
- La règle sur les livraisons écarte les emails avec pièce jointe, pour épargner les factures.

## Vie privée

L'outil tourne dans le navigateur de la personne. Le navigateur parle à la messagerie sans intermédiaire. Le serveur de l'INR sert la page et ne reçoit ni email, ni mot de passe, ni jeton de connexion.

## Messageries couvertes

| Messagerie | Première version |
|---|---|
| Gmail | Analyse, suppression et bilan chiffré |
| Outlook.com, Hotmail | Fiche de recherches, puis analyse, suppression et bilan chiffré dans la deuxième version |
| Orange, Free, Yahoo, iCloud et autres | Fiches de recherches à copier dans la messagerie, sans calcul du poids |

Les messageries de la troisième ligne n'offrent pas d'accès depuis un navigateur. Un script en ligne de commande (IMAP) pourra les couvrir plus tard, pour les animateurs d'ateliers.

## Hébergement

Le serveur de l'INR publie l'outil sous forme de fichiers statiques. Aucun traitement ne s'exécute sur le serveur.

## Questions ouvertes

Nous devons trancher ces points avant d'écrire le code.

1. **Vérification Google.** Google impose une vérification aux applications qui accèdent à Gmail. Sans elle, Google limite l'outil à 100 utilisateurs et affiche un avertissement. Nous supposons qu'une application qui tourne dans le navigateur échappe à l'audit de sécurité payant. Cette hypothèse reste à confirmer dans la documentation de Google, ainsi que le délai de traitement du dossier.
2. **Déclaration Microsoft.** Nous devons confirmer les conditions d'accès à Outlook.com pour une application publique.
3. **Calendrier.** La vérification Google dure plusieurs semaines. Nous devons déposer le dossier assez tôt pour l'édition 2027.
4. **Compteur collectif.** Le site du Digital Cleanup Day pourrait additionner les bilans que les participants déclarent. Nous devons vérifier s'il collecte déjà ce type de chiffres.
5. **Syntaxe des recherches.** Nous devons tester chaque fiche de recherches sur un vrai compte de la messagerie concernée.

## Choix écartés

- **Un service qui se connecte aux boîtes depuis le serveur, avec le mot de passe de la personne.** Un site qui demande le mot de passe d'une messagerie ressemble à une tentative d'hameçonnage. L'INR porterait aussi la responsabilité d'un accès complet aux boîtes du public.
- **Un exécutable à télécharger.** macOS et Windows bloquent les programmes non signés, et la signature coûte chaque année.
- **Un équivalent CO₂ dans le bilan.** Les chiffres d'émissions par email stocké sont contestés. Le bilan affiche le nombre et le poids.

## Licence et réutilisation

L'INR publie Boîte Nette sous la [Licence publique de l'Union européenne, version 1.2](LICENSE) (EUPL-1.2). La Commission européenne rédige cette licence libre et la publie dans 23 langues de l'Union, dont le français. Chaque version linguistique a la même valeur juridique.

Vous pouvez utiliser, copier, modifier et redistribuer l'outil, y compris pour d'autres événements ou d'autres organisations. La licence pose deux conditions :

- **Citer la source.** Vous conservez les mentions de droit d'auteur et de licence, et vous signalez vos modifications.
- **Partager à l'identique.** Vous publiez votre version modifiée sous EUPL-1.2 ou sous l'une des licences compatibles que l'annexe de la licence énumère. Cette condition vaut aussi si vous proposez votre version comme service en ligne.

Pour citer le projet, reprenez les informations du fichier [`CITATION.cff`](CITATION.cff) :

> Institut du Numérique Responsable, *Boîte Nette*, logiciel sous licence EUPL-1.2.

### Éléments tiers, hors licence EUPL

- **Logos.** Les logos du Digital Cleanup Day et de l'Institut du Numérique Responsable (`site/images/`) sont des marques. La licence EUPL ne les couvre pas. Si vous réutilisez l'outil pour un autre événement, remplacez-les par les vôtres.
- **Police Poppins.** Indian Type Foundry publie Poppins sous licence SIL Open Font License 1.1. Le texte de la licence accompagne le fichier dans `site/polices/`.
- **Charte graphique.** L'interface suit la charte web du Digital Cleanup Day : couleurs, typographie, forme des boutons et des cartes.

## Nommage

- Nom affiché : **Boîte Nette**
- Nom du dossier et du dépôt : `boitenette`

Le nom ne cite aucune marque de messagerie. Google refuse à la vérification les applications qui portent le nom de ses produits.
