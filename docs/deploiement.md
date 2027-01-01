# Livraison sur le serveur de l'INR

Nginx sert Boîte Nette en fichiers statiques depuis le serveur OVH Rise de l'INR. La livraison est manuelle : aucun automate ne publie sur le serveur.

## Repères

| Élément | Valeur |
|---|---|
| Adresse | `https://boitenette.institutnr.org/`, en service depuis le 20 décembre 2026 |
| Accès opérateur | alias SSH `ovh-rise` |
| Dossier sur le serveur | `/applis/boitenette` |
| Version servie | `/applis/boitenette/current`, lien vers `releases/<identifiant>` |
| Configuration Nginx | `/etc/nginx/sites-available/boitenette` |
| Script d'installation | `infra/installer.sh`, copié dans `~/scripts/boitenette-installer.sh` |

Le serveur autorise `sudo` sans mot de passe pour `/bin/bash ~/scripts/*.sh`, sans argument. L'étape à exécuter passe donc par le fichier `~/boitenette-etape`.

## Publier une version

Depuis une copie propre du dépôt, tests au vert :

```sh
npm test
id="$(date +%Y%m%d)-$(git rev-parse --short HEAD)"
tmp="$(mktemp -d)"
git archive HEAD site | tar -x -C "$tmp"
rsync -az --delete "$tmp/site/" ovh-rise:boitenette-release/
scp infra/installer.sh ovh-rise:scripts/boitenette-installer.sh
ssh ovh-rise "echo $id > boitenette-release-id && echo publier > boitenette-etape"
ssh ovh-rise 'sudo /bin/bash ~/scripts/boitenette-installer.sh'
```

`git archive` livre les fichiers du commit, sans les modifications en cours. Le script refuse un identifiant déjà publié, bascule le lien `current` d'un seul geste, puis garde la version active et la précédente.

## Mettre le site en service, une seule fois

1. **Certificat, première moitié.** Le site répond en HTTP aux seuls défis du certificat.

   ```sh
   scp infra/boitenette-http.nginx.conf infra/boitenette.nginx.conf ovh-rise:
   ssh ovh-rise 'echo preparer > boitenette-etape && sudo /bin/bash ~/scripts/boitenette-installer.sh'
   ```

2. **DNS.** Dans la zone `institutnr.org`, chez OVH, créez l'enregistrement `boitenette` de type A vers `213.32.46.157`. Sans lui, le nom suit l'enregistrement générique de la zone et pointe vers un autre serveur.

3. **Certificat, seconde moitié.** Le script vérifie que le nom pointe vers le serveur, demande le certificat à Let's Encrypt, puis installe la configuration HTTPS.

   ```sh
   ssh ovh-rise 'echo activer > boitenette-etape && sudo /bin/bash ~/scripts/boitenette-installer.sh'
   ```

Si Nginx refuse une configuration, le script remet la précédente en place et s'arrête.

## Activer la connexion à Gmail

Le site en ligne propose le seul tutoriel tant que `googleClientId` est vide dans `site/src/config.js`. L'activation demande quatre étapes, dans cet ordre.

1. **Projet Google Cloud.** Créez le projet sous le compte Google de l'INR, activez l'API Gmail, configurez l'écran de consentement (nom « Boîte Nette », domaine `institutnr.org`, liens vers les pages Données personnelles et Mentions légales) avec la seule autorisation `https://www.googleapis.com/auth/gmail.modify`. Créez un identifiant client OAuth de type « Application Web », avec `https://boitenette.institutnr.org` pour seule origine JavaScript autorisée.
2. **Comptes de test.** Tant que Google n'a pas vérifié l'application, elle reste en mode « Test » : 100 comptes au plus, inscrits un par un dans l'écran de consentement, et un avertissement de Google à la connexion.
3. **Configuration du site.** Renseignez `googleClientId`, puis élargissez la politique de sécurité dans `infra/boitenette.nginx.conf` :
   - `script-src 'self' https://accounts.google.com` ;
   - `connect-src https://gmail.googleapis.com` ;
   - `frame-src https://accounts.google.com` ;
   - `Cross-Origin-Opener-Policy: same-origin-allow-popups`, pour que la fenêtre de Google rende la main à la page.

   Cette liste vient de la documentation de Google Identity Services. Vérifiez-la dans la console du navigateur au premier essai.
4. **Pages du site.** Mettez à jour Données personnelles, la foire aux questions et l'accueil avant l'ouverture : autorisation demandée, données lues (expéditeur, objet, date, taille), engagement de Google sur l'usage limité des données.

Points à vérifier sur un vrai compte, avant toute ouverture :

- `messages.batchModify` accepte le libellé `TRASH`. Sinon le fournisseur passe email par email, à 300 emails par minute.
- Retirer le libellé `TRASH` remet l'email à sa place d'origine, boîte de réception comprise.
- `larger:`, `smaller:`, `older_than:` et `has:nouserlabels` se comportent comme le fournisseur le suppose.
- La fenêtre de Google s'ouvre au premier clic sur Safari et Firefox, sur ordinateur et sur téléphone.

## Mesure de fréquentation

Matomo, installé sur le même serveur, reçoit le journal de Nginx. Les pages ne chargent aucun script de mesure et ne déposent aucun cookie.

| Élément | Valeur |
|---|---|
| Site dans Matomo | « Boîte Nette », identifiant 20 |
| Compte d'import | `boitenette-importer`, droit d'écriture sur ce seul site |
| Jeton | `/etc/boitenette-matomo-import.env` (root seul) et `/etc/boitenette-matomo-auth.ini` (compte de Matomo seul, lecture seule) |
| Script d'import | `/usr/local/sbin/boitenette-matomo-import.sh`, propriété de root |
| Planification | `/etc/cron.d/boitenette-matomo-import`, toutes les 15 minutes |
| Trace des imports | `/var/log/boitenette-matomo-import.log`, huit semaines |

Installation, une seule fois :

```sh
scp infra/matomo-provision.php ovh-rise:boitenette-matomo-provision.php
scp infra/matomo-import.sh ovh-rise:boitenette-matomo-import.sh
scp infra/matomo-installer.sh ovh-rise:scripts/boitenette-matomo-installer.sh
ssh ovh-rise 'sudo /bin/bash ~/scripts/boitenette-matomo-installer.sh'
```

Le script garde le site et le jeton s'ils existent déjà. L'import exécute le code de Matomo sous le compte de Matomo, jamais en root, et lit le jeton dans un fichier : il n'apparaît pas dans la liste des processus. N'affichez jamais le contenu du fichier de jeton dans un diagnostic.

Réglages de l'instance Matomo relevés le 20 décembre 2026 : adresse IP tronquée de deux octets, rapports détaillés supprimés après 24 mois (totaux mensuels et annuels gardés), détail des visites supprimé après 395 jours. Ces deux réglages, fixés le 20 décembre 2026, valent pour tous les sites de l'instance. Matomo applique la purge par tâche planifiée, au plus tous les 30 jours. La page « Données personnelles » du site reprend ces valeurs : mettez-la à jour si elles changent.

## Vérifier après une livraison

```sh
ssh ovh-rise 'readlink /applis/boitenette/current'
curl -sI https://boitenette.institutnr.org/ | head -n 1
curl -sI https://boitenette.institutnr.org/chemin-inexistant | head -n 1
curl -sI https://boitenette.institutnr.org/ | grep -i -E 'content-security|robots|strict-transport'
```

Attendez 200 sur l'accueil et 404 sur le chemin inexistant. Ouvrez ensuite la page et déroulez le parcours jusqu'au bilan, console du navigateur ouverte : la politique de sécurité ne doit rien bloquer.

## Revenir en arrière

Le script garde la version précédente dans `/applis/boitenette/releases/`. Un opérateur root repointe le lien :

```sh
ln -s /applis/boitenette/releases/<identifiant> /applis/boitenette/current-suivant
mv -Tf /applis/boitenette/current-suivant /applis/boitenette/current
```

## Ce que la configuration garantit

- **HTTPS imposé.** Le site redirige toute requête HTTP vers HTTPS et envoie l'en-tête HSTS pour un an. Il accepte TLS 1.2 et 1.3. Certbot renouvelle le certificat Let's Encrypt sans intervention.
- **Isolation.** Aucun autre site ne peut afficher la page dans un cadre ni charger ses fichiers.
- **Journal des visites réservé à la mesure de fréquentation.** Nginx écrit `/var/log/nginx/boitenette-access.log`. Le script d'import l'envoie à Matomo toutes les 15 minutes, puis le supprime. Si Matomo refuse un journal, le script le garde, le renvoie au passage suivant et le supprime au bout de 14 jours. Nginx écrit aussi les erreurs critiques dans `/var/log/nginx/boitenette.error.log`.
- **Politique de sécurité stricte.** La page charge ses scripts, ses styles, sa police et ses images depuis son propre domaine. Elle ne contacte aucun autre serveur. Le branchement à Gmail ajoutera les domaines de Google.
- **Hors des moteurs de recherche.** L'en-tête `X-Robots-Tag: noindex` reste en place tant que l'outil est un prototype. Retirez-le à l'ouverture au public.
- **Cache.** Le navigateur revalide la page, les scripts et les styles à chaque visite. Il garde la police et les logos 30 jours.
