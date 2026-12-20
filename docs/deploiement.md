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
- **Aucun journal des visites.** Le site désactive `access_log`. Nginx écrit les seules erreurs critiques dans `/var/log/nginx/boitenette.error.log`.
- **Politique de sécurité stricte.** La page charge ses scripts, ses styles, sa police et ses images depuis son propre domaine. Elle ne contacte aucun autre serveur. Le branchement à Gmail ajoutera les domaines de Google.
- **Hors des moteurs de recherche.** L'en-tête `X-Robots-Tag: noindex` reste en place tant que l'outil est un prototype. Retirez-le à l'ouverture au public.
- **Cache.** Le navigateur revalide la page, les scripts et les styles à chaque visite. Il garde la police et les logos 30 jours.
