# Boîte Nette : conception de la première version

- Date : 20 décembre 2026
- Statut : validée par Guillaume Gallon le 20 décembre 2026, puis révisée le même jour pour la robustesse (sections 7 à 9)
- Porteur : Institut du Numérique Responsable (INR)

## 1. Intention

Pendant le Digital Cleanup Day, les participants veulent vider leur messagerie et savoir ce qu'ils ont gagné. Aujourd'hui, ils lancent des recherches à la main et ne voient ni le nombre exact d'emails supprimés ni le poids libéré.

Boîte Nette leur donne un parcours en quatre gestes : se connecter, lire l'analyse, choisir, lire le bilan. L'INR publie l'outil dans la boîte à outils du site du Digital Cleanup Day.

## 2. Public

Le grand public, sans compétence technique, sur ordinateur ou sur téléphone. Les animateurs d'ateliers s'en servent aussi pour une démonstration collective.

## 3. Objectifs, hors périmètre, échecs à éviter

**Objectifs de la première version**

1. Analyser une boîte Gmail et afficher, par catégorie, le nombre exact d'emails et leur poids estimé.
2. Déplacer vers la corbeille les catégories que la personne choisit.
3. Afficher un bilan : nombre d'emails, poids, marche à suivre pour vider la corbeille.
4. Proposer un mode démonstration sur une boîte fictive, sans connexion.
5. Publier des fiches de recherches pour les messageries que l'outil ne connecte pas.

**Hors périmètre de la première version**

- La suppression définitive. L'outil ne vide pas la corbeille.
- Le désabonnement des lettres d'information.
- Un équivalent CO₂ du poids libéré.
- Un compte utilisateur, un historique, un stockage côté serveur.
- Outlook.com, prévu en deuxième version.
- La lecture de la date de l'événement dans les invitations. La première version se fie à l'ancienneté de l'email (voir la section 7).

**Échecs à éviter**

- L'outil supprime un email dont la personne avait besoin.
- L'outil habitue le public à un geste dangereux : taper le mot de passe de sa messagerie dans un site, ou passer outre un avertissement de sécurité.
- Un email, un identifiant ou un jeton de connexion atteint le serveur de l'INR.

## 4. Contraintes

- **Aucun traitement côté serveur.** Le serveur de l'INR (OVH Rise, Nginx) sert des fichiers statiques. Le navigateur parle à la messagerie sans intermédiaire.
- **Vérification Google.** L'autorisation `gmail.modify` appartient aux autorisations « restreintes ». Google impose une vérification de l'application, annoncée à « plusieurs semaines ». La documentation lie l'audit de sécurité payant (CASA) au stockage ou au transit des données par un serveur. Aucune page ne dispense par écrit un outil qui tourne dans le navigateur, et l'équipe de vérification de Google tranche. La liste des usages approuvés ne cite pas le nettoyage de boîte. Google peut donc refuser.
- **Calendrier.** La vidéo du dossier doit montrer le véritable écran d'autorisation de Google et l'usage réel de l'autorisation. L'INR dépose donc le dossier à la fin de l'étape « Gmail en mode test », pas avant.
- **Écoconception et accessibilité.** L'outil applique le RGESN 2024 et vise les critères du RGAA 4.1.2. Ce document ne déclare aucune conformité.
- **Licence.** EUPL-1.2.

## 5. Approches étudiées

| Approche | Avantage | Inconvénient | Décision |
|---|---|---|---|
| A. Application web dans le navigateur, connexion Google ou Microsoft | Rien à installer, aucun mot de passe saisi, le serveur ne voit rien | Vérification Google incertaine, Gmail et Outlook.com seulement | **Retenue** |
| B. Service en ligne qui se connecte aux boîtes en IMAP depuis le serveur | Toutes les messageries | Le site demande le mot de passe de la messagerie, l'INR porte un accès complet aux boîtes | Écartée |
| C. Script Python en ligne de commande (IMAP) | Toutes les messageries, poids exact | Terminal, installation de Python, mot de passe d'application | Reportée, pour les animateurs |
| D. Google Sheets avec script, copié par chaque personne | Aucune vérification Google | Avertissement « application non validée », Gmail seulement | **Solution de repli** si Google refuse A |
| E. Extension Thunderbird | Toutes les messageries, trois systèmes | Installer et configurer Thunderbird | Écartée pour le grand public |
| F. Fiches de recherches seules | Aucun code | Ni comptage ni poids | Complément de A |

Guillaume Gallon a choisi l'approche A le 20 décembre 2026, avec D en repli et F en complément.

## 6. Parcours

1. **Accueil.** La page explique en trois phrases ce que fait l'outil et ce qu'il ne fait pas. Deux boutons : « Essayer avec une boîte fictive » et « Se connecter avec Google ». Un lien mène aux fiches des autres messageries.
2. **Connexion.** Google affiche son écran d'autorisation. L'outil demande la seule autorisation `gmail.modify`.
3. **Analyse.** L'outil parcourt la boîte et ne modifie rien. Une barre de progression indique l'avancement. La personne peut interrompre.
4. **Choix.** Un tableau présente chaque catégorie : nombre d'emails, poids, règle appliquée en clair, et un lien « Voir les emails » qui liste expéditeur, objet, date et poids. Aucune case n'est cochée d'avance. Dans la liste d'une catégorie, la personne peut retirer des emails un par un. Le nombre et le poids de la catégorie suivent ses retraits.
5. **Confirmation.** L'outil récapitule le nombre et le poids, puis demande une confirmation explicite.
6. **Nettoyage.** L'outil déplace les emails vers la corbeille.
7. **Bilan.** L'outil affiche le nombre et le poids par catégorie, explique comment vider la corbeille dans Gmail et propose un bouton « Annuler » qui sort les emails de la corbeille tant que la page reste ouverte.
8. **Déconnexion.** L'outil révoque le jeton et le signale.

Esquisse de l'écran de choix :

```
Analyse terminée : 8 042 emails proposés, environ 2,3 Go

[ ] Emails de plus de 10 Mo, reçus il y a plus d'un an     47 emails   1,3 Go   Voir
[ ] Publicités reçues il y a plus d'un an               5 210 emails   840 Mo   Voir
[ ] Notifications de réseaux sociaux de plus de 6 mois   1 480 emails    95 Mo   Voir
[ ] Avis de livraison de plus de 6 mois                   893 emails    61 Mo   Voir
[ ] Invitations d'agenda reçues il y a plus de 6 mois     412 emails    38 Mo   Voir

Les emails marqués d'une étoile ne figurent dans aucune catégorie.
                                              [ Mettre à la corbeille ]
```

## 7. Catégories et règles

Un fichier de données, le catalogue, décrit chaque catégorie : identifiant, libellés, recherche par messagerie, seuil d'ancienneté, exclusions. Le même catalogue alimente l'outil et les fiches de recherches.

| Catégorie | Règle Gmail de départ | Garde-fou propre |
|---|---|---|
| Emails volumineux | `larger:10M older_than:1y` | Liste détaillée conseillée avant de cocher |
| Publicités anciennes | `category:promotions older_than:1y` | |
| Notifications de réseaux sociaux | `category:social older_than:6m` | |
| Avis de livraison | Expéditeurs et mots-clés du catalogue, `older_than:6m`, `-has:attachment` | Écarte les emails avec pièce jointe (factures) |
| Invitations anciennes | `filename:ics older_than:6m` | Voir ci-dessous |

Garde-fous communs à toutes les catégories :

- L'outil écarte les emails marqués d'une étoile (`-is:starred`).
- L'outil écarte les emails envoyés, les brouillons et les conversations de messagerie instantanée (`-in:sent -in:drafts -in:chats`).
- L'outil écarte les emails que la personne a rangés sous un libellé personnel (`-has:userlabels`). Ce rangement signale un email qu'elle veut garder.
- L'outil garde dans son périmètre les emails archivés et ceux que Gmail marque « important », car Gmail pose cette marque seul.
- L'outil écarte les emails de la corbeille et des indésirables.
- L'outil traite des messages et non des conversations. Une réponse importante dans le même fil reste en place.
- Un email qui répond à deux catégories compte une seule fois, dans la première du tableau.

**Invitations anciennes.** La première version propose les invitations reçues il y a plus de six mois. Une invitation envoyée plus de six mois avant l'événement est rare, et la liste « Voir » permet de la retirer. Lire la date de l'événement dans le fichier `.ics` coûte 60 à 80 unités de quota par invitation, soit moins de 100 invitations par minute. Une version ultérieure pourra ajouter cette lecture pour les invitations récentes.

Les seuils et les listes d'expéditeurs sont des valeurs de départ. Le constructeur les ajuste après essai sur de vraies boîtes.

## 8. Architecture

Trois parties, séparées pour que la deuxième version (Outlook.com) réutilise le moteur et que le repli (approche D) réutilise le catalogue :

1. **Le catalogue** : données seules, sans code.
2. **Le moteur** : il reçoit le catalogue et un fournisseur, produit l'analyse, exécute le nettoyage, calcule le bilan. Il ignore tout de Gmail.
3. **Les fournisseurs** : chacun expose les mêmes opérations (compter et lister les identifiants d'une recherche, lire les métadonnées d'un email, mettre à la corbeille, sortir de la corbeille).
   - `gmail` : API Gmail.
   - `demo` : boîte fictive embarquée, pour le mode démonstration et les tests.
   - `outlook` : Microsoft Graph, en deuxième version.

### 8.1 Choix techniques

Claude a pris ces choix. Ils restent ouverts à la correction.

- HTML, CSS et JavaScript natifs en modules, sans framework ni étape de compilation (ECO-ARCH-07, ECO-FRONT-04). L'interface compte quatre écrans.
- Une seule dépendance externe : le script Google Identity Services, chargé au clic sur « Se connecter avec Google » (ECO-UX-04). Google déconseille la connexion par simple redirection, qu'il maintient « only for legacy support ». Sans serveur, sa bibliothèque reste la voie recommandée.
- Le jeton d'accès reste en mémoire. L'outil n'écrit rien dans `localStorage` ni dans un cookie.
- Aucune mesure d'audience dans la première version.
- En-tête `Content-Security-Policy` stricte : scripts de l'outil et de `accounts.google.com`, connexions vers `gmail.googleapis.com` et `oauth2.googleapis.com` seulement.

### 8.2 Le quota Gmail dicte la méthode

Google accorde 6 000 unités de quota par minute et par utilisateur, et 1 200 000 par minute pour l'outil entier.

| Appel | Coût | Débit maximal par utilisateur |
|---|---|---|
| `messages.list` (jusqu'à 500 identifiants) | 5 unités | 600 000 identifiants par minute |
| `messages.get` (métadonnées) | 20 unités | 300 emails par minute |
| `messages.trash` (un email) | 20 unités | 300 emails par minute |
| `messages.batchModify` (jusqu'à 1 000 emails) | 50 unités | 120 000 emails par minute |
| `messages.untrash` (un email) | 5 unités | 1 200 emails par minute |

Lire la taille de chaque email prendrait 27 minutes pour 8 000 emails. L'outil suit donc trois règles :

1. **Compter avec `messages.list`.** L'outil pagine chaque recherche jusqu'au bout et garde les identifiants. Le nombre affiché est exact. L'outil n'utilise pas `resultSizeEstimate`, que Google donne comme une estimation.
2. **Estimer le poids par tranches de taille** (section 9), sans lire les emails un par un.
3. **Mettre à la corbeille par paquets de 1 000** avec `messages.batchModify` et le libellé `TRASH`. La documentation de cette méthode ne cite pas le libellé `TRASH`. Le prototype vérifie ce point en premier. S'il échoue, l'outil appelle `messages.trash` email par email, affiche le temps restant et plafonne un nettoyage à 3 000 emails.

Avec cette méthode, une analyse complète consomme quelques centaines d'unités. Le plafond de l'outil entier supporte alors plusieurs milliers d'analyses simultanées un jour d'événement.

### 8.3 Robustesse des appels

- **Une seule file d'appels.** Tous les appels à l'API passent par une file qui limite le débit à 80 % du quota par utilisateur et le nombre d'appels simultanés à quatre.
- **Nouvelle tentative avec attente croissante** sur les réponses 429, 403 de dépassement de quota et 5xx, et sur les coupures réseau. La file respecte l'en-tête `Retry-After`. Après cinq échecs, l'outil met l'opération en pause et affiche un bouton « Reprendre ».
- **Jeton expiré.** Le jeton dure environ une heure. Sur une réponse 401, l'outil met en pause, demande une nouvelle connexion, puis reprend au même endroit. L'état de l'analyse reste en mémoire.
- **Email disparu.** Une réponse 404 sur un email signifie que la personne l'a déplacé entre-temps. L'outil l'ignore et le retire des comptes.
- **Opérations sans danger à répéter.** Mettre deux fois un email à la corbeille ne change rien. L'outil peut donc rejouer un paquet après une coupure.
- **Le bilan compte les succès confirmés.** L'outil additionne les emails dont l'API a confirmé le déplacement, jamais ceux qu'il avait prévu de déplacer. Après une interruption, il affiche ce qui est fait et ce qui reste.
- **Interruption.** Un bouton « Arrêter » annule les appels en attente (`AbortController`). Fermer l'onglet ne perd rien d'autre que le bouton « Annuler » : les emails restent 30 jours dans la corbeille de Gmail.

### 8.4 Robustesse dans les navigateurs

- **Navigateurs visés** : Firefox, Chrome, Edge et Safari, versions des quatre dernières années, sur ordinateur et sur téléphone. L'outil se limite aux fonctions natives que ces versions partagent (modules, `fetch`, `AbortController`), sans transpilation.
- **Fenêtre de connexion bloquée.** L'outil ouvre la fenêtre de Google dans le geste même du clic, condition posée par Google. Si le navigateur la bloque ou si la personne la ferme, l'outil l'explique et propose de recommencer.
- **Script Google bloqué.** Un bloqueur de contenu peut empêcher le chargement du script de connexion. L'outil détecte l'échec, l'explique et renvoie vers le mode démonstration et les fiches.
- **Navigateur intégré à une application.** Google refuse la connexion depuis le navigateur interne d'une application (réseau social, messagerie). L'outil affiche alors comment ouvrir la page dans le navigateur du téléphone. Ce refus est connu de Claude, le prototype le vérifie.
- **JavaScript désactivé.** L'accueil, les fiches de recherches et les pages annexes restent lisibles. Un message explique que l'analyse automatique demande JavaScript.
- **Écran étroit, zoom à 200 %, clavier seul, lecteur d'écran.** Le tableau des catégories reste utilisable. L'outil annonce l'avancement dans une zone `aria-live`, sans animation imposée.
- **Un seul état en mémoire** : accueil, analyse, choix, nettoyage, bilan. Chaque écran se déduit de cet état. Le bouton « Précédent » du navigateur ramène à l'accueil sans relancer d'opération.

### 8.5 Sobriété des appels réseau

- L'outil demande les seuls champs utiles (`fields`).
- La liste « Voir les emails » charge 25 emails à la fois, à la demande (expéditeur, objet, date, poids).
- L'analyse plafonne à 20 000 emails par catégorie et l'affiche (« plus de 20 000 emails »).

### 8.6 Points que le prototype vérifie en premier

1. `messages.batchModify` accepte le libellé `TRASH` avec l'autorisation `gmail.modify`.
2. Le paramètre `q` de `messages.list` accepte `larger:` et `smaller:` avec des tailles en octets, et les tranches ne se recouvrent pas.
3. La connexion Google fonctionne sur Safari iOS et Firefox Android.
4. Le comportement dans le navigateur interne d'une application.

## 9. Poids affiché

L'outil ne lit pas la taille de chaque email (section 8.2). Il procède en deux temps :

1. **Les emails de 1 Mo et plus : poids exact.** Ils sont peu nombreux et portent l'essentiel du poids. L'outil lit leur taille (`sizeEstimate`, en octets) un par un, dans la limite du quota, et affiche l'avancement.
2. **Les emails de moins de 1 Mo : poids estimé par tranches.** Pour chaque catégorie, l'outil compte les emails dans des tranches de taille (moins de 20 Ko, 20 à 50 Ko, 50 à 100 Ko, 100 à 250 Ko, 250 à 500 Ko, 500 Ko à 1 Mo) en ajoutant `larger:` et `smaller:` à la recherche. Il multiplie chaque compte par la taille médiane de la tranche.

L'interface écrit « environ » devant chaque poids et explique la méthode en une phrase. Le bilan rappelle que la messagerie libère la place au vidage de la corbeille ou après 30 jours.

Si le point 2 de la section 8.6 échoue, l'outil estime le poids des petits emails sur un échantillon de 200 emails par catégorie.

## 10. Pages annexes

Google exige ces pages pour la vérification, sur le même domaine que l'outil :

- une politique de confidentialité, qui décrit l'accès aux données Google et l'absence de stockage ;
- la déclaration d'usage limité (Limited Use) ;
- une page d'aide, qui explique comment retirer l'accès de l'outil depuis le compte Google ;
- les fiches de recherches pour Outlook.com, Orange, Free, Yahoo et iCloud. Une fiche décrit un tri manuel (par taille, par expéditeur) quand la messagerie n'offre pas d'opérateurs de recherche. L'INR publie une fiche après l'avoir essayée sur un vrai compte de la messagerie.

## 11. Langues

Français dans la première version. Le constructeur sépare les textes du code pour ajouter l'anglais sans réécriture.

## 12. Étapes

1. **Prototype** : catalogue, moteur, fournisseur `demo`, interface. Aucune connexion réelle.
2. **Gmail en mode test** : fournisseur `gmail`, limité aux comptes de test que l'INR déclare dans la console Google.
3. **Dossier Google** : domaine vérifié, pages annexes, vidéo, dépôt de la demande.
4. **Ouverture au public**, après la réponse de Google. En cas de refus, l'INR bascule sur l'approche D. Le script Google Sheets reprend le catalogue et réécrit le moteur, car Apps Script n'exécute pas les modules du navigateur. L'INR construit ce repli seulement après un refus.
5. **Deuxième version** : Outlook.com.

## 13. Vérification

- Tests automatiques du moteur sur la boîte fictive : chaque catégorie, chaque garde-fou, le calcul du poids par tranches.
- Tests automatiques de la file d'appels avec un faux serveur : réponses 429, 401, 404, coupure réseau, reprise après pause.
- Essai du parcours sur Firefox, Chrome, Edge et Safari, sur ordinateur et sur téléphone.
- Essai manuel sur un compte Gmail de test que l'INR remplit d'emails connus, avec comparaison du bilan et de l'état réel de la boîte.
- Parcours complet au clavier et avec un lecteur d'écran.
- Mesure du poids de la page et du nombre de requêtes à chaque étape.

## 14. Décisions qui restent à prendre

| Sujet | Proposition | Qui décide |
|---|---|---|
| Nom de domaine de l'outil | `boitenette.institutnr.org` | INR |
| Compte Google Cloud qui porte le projet et le dossier de vérification | Un compte de l'INR, pas un compte personnel | INR |
| Compteur collectif des bilans | Hors première version | INR et équipe du Digital Cleanup Day |
| Contact affiché pour l'assistance | `contact@institutnr.org` | INR |
| Date d'ouverture au public | Avant l'édition 2027 du Digital Cleanup Day | INR |
| Comptes de test pour les fiches (Outlook.com, Orange, Free, Yahoo, iCloud) | Des bénévoles de l'INR essaient chaque fiche | INR |
| Déploiement et configuration Nginx (dont l'en-tête CSP) | Guillaume Gallon, administrateur du serveur | INR |

## 15. Ce que le constructeur décide

- Le découpage des fichiers et le nom des modules.
- Les bornes exactes des tranches de taille et les délais d'attente entre deux tentatives.
- La mise en forme visuelle, dans le respect de la charte de l'INR.
- La liste initiale des expéditeurs d'avis de livraison.

## 16. Sources

- [Restricted scope verification, Google](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification)
- [Gmail API scopes, Google](https://developers.google.com/workspace/gmail/api/auth/scopes)
- [Gmail API usage limits, Google](https://developers.google.com/workspace/gmail/api/reference/quota)
- [OAuth 2.0 for Client-side Web Applications, Google](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow)
- [Google Identity Services, token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model)
- [Google Workspace user data and developer policy](https://developers.google.com/workspace/gmail/api/policy)
- [Publisher verification overview, Microsoft](https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview)
