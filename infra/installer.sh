#!/usr/bin/env bash
set -euo pipefail
# Installe Boîte Nette sur le serveur. À lancer en root, par sudo.
# Étape : premier argument, sinon première ligne de ~/boitenette-etape.
#   publier  : copie ~/boitenette-release dans une nouvelle release et bascule « current ».
#   preparer : active le site en HTTP pour les défis du certificat. Il ne sert rien d'autre.
#   activer  : demande le certificat, puis sert le site en HTTPS. Le DNS doit pointer ici.
depot=$(getent passwd "${SUDO_USER:?À lancer par sudo}" | cut -d: -f6)
[[ -d "$depot" ]] || { echo "Dossier personnel introuvable" >&2; exit 1; }
etape_fichier=$depot/boitenette-etape
etape="${1:-}"
if [[ -z "$etape" && -f "$etape_fichier" ]]; then etape=$(head -n 1 "$etape_fichier"); rm -f "$etape_fichier"; fi

domaine=boitenette.institutnr.org
ip=213.32.46.157
racine_acme=/var/www/letsencrypt
base=/applis/boitenette
config=/etc/nginx/sites-available/boitenette
lien=/etc/nginx/sites-enabled/boitenette
# Releases gardées : l'active et la précédente, pour revenir en arrière d'un pas.
garde=2

installer_config() {
 local sauvegarde=''
 # Un fichier ordinaire, déposé par l'opérateur lui-même : ni lien, ni fichier d'un autre compte.
 [[ -f "$1" && ! -L "$1" ]] || { echo "Configuration absente ou lien symbolique : $1" >&2; exit 1; }
 [[ "$(stat -c %U "$1")" == "$SUDO_USER" ]] || { echo "Configuration d'un autre compte : $1" >&2; exit 1; }
 mkdir -p "$base"
 if [[ -f "$config" ]]; then sauvegarde=$base/config-avant.conf; cp "$config" "$sauvegarde"; fi
 cp "$1" "$config"
 ln -sfn "$config" "$lien"
 if ! /usr/sbin/nginx -t; then
  if [[ -n "$sauvegarde" ]]; then cp "$sauvegarde" "$config"; else rm -f "$lien" "$config"; fi
  echo 'Configuration refusée par Nginx, ancienne configuration remise en place' >&2
  exit 1
 fi
 systemctl reload nginx
 rm -f "$1"
}

publier() {
 local id_fichier=$depot/boitenette-release-id source=$depot/boitenette-release release precedente
 [[ -f "$id_fichier" ]] || { echo "Identifiant de release absent : $id_fichier" >&2; exit 2; }
 release=$(head -n 1 "$id_fichier")
 [[ "$release" =~ ^[a-zA-Z0-9-]+$ ]] || { echo 'Identifiant de release invalide' >&2; exit 2; }
 [[ -d "$source" && ! -L "$source" && -f "$source/index.html" ]] || { echo "Fichiers absents : $source" >&2; exit 2; }
 # Le site ne contient que des dossiers et des fichiers ordinaires : un lien pourrait exposer un fichier du serveur.
 [[ -z "$(find "$source" ! -type f ! -type d -print -quit)" ]] || { echo 'La release contient un lien ou un fichier spécial' >&2; exit 2; }
 [[ ! -e "$base/releases/$release" ]] || { echo "La release $release existe déjà" >&2; exit 2; }
 mkdir -p "$base/releases/$release"
 cp -a "$source/." "$base/releases/$release/"
 chown -R root:root "$base/releases/$release"
 find "$base/releases/$release" -type d -exec chmod 755 {} +
 find "$base/releases/$release" -type f -exec chmod 644 {} +
 precedente=$(readlink "$base/current" || true)
 ln -s "$base/releases/$release" "$base/current-suivant"
 mv -Tf "$base/current-suivant" "$base/current"
 rm -f "$id_fichier"
 rm -rf -- "$source"
 local ancienne
 while IFS= read -r ancienne; do
  ancienne=${ancienne%/}
  [[ "$ancienne" == "$base/releases/"?* ]] || continue
  [[ "$ancienne" == "$base/releases/$release" || "$ancienne" == "${precedente%/}" ]] && continue
  rm -rf -- "$ancienne"
 done < <(ls -1dt "$base"/releases/*/ | tail -n +$((garde + 1)))
 printf 'Release %s publiée ; précédente : %s\n' "$release" "${precedente:-aucune}"
}

case "$etape" in
 publier) publier ;;
 preparer)
  mkdir -p "$racine_acme/.well-known/acme-challenge"
  installer_config "$depot/boitenette-http.nginx.conf"
  echo "$domaine prêt pour la validation du certificat" ;;
 activer)
  [[ -f "$base/current/index.html" ]] || { echo 'Aucune release publiée' >&2; exit 3; }
  resolu=$(getent ahostsv4 "$domaine" | awk 'NR==1 {print $1}')
  [[ "$resolu" == "$ip" ]] || { echo "$domaine pointe vers ${resolu:-rien}, pas $ip" >&2; exit 3; }
  certbot certonly --webroot -w "$racine_acme" --cert-name "$domaine" -d "$domaine" \
   --non-interactive --keep-until-expiring --deploy-hook 'systemctl reload nginx'
  installer_config "$depot/boitenette.nginx.conf"
  echo "HTTPS actif sur $domaine" ;;
 *) echo 'Usage : installer.sh publier|preparer|activer' >&2; exit 2 ;;
esac
