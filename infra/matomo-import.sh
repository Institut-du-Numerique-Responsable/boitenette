#!/usr/bin/env bash
set -euo pipefail
# Envoie le journal d'accès de boitenette.institutnr.org à Matomo, puis le supprime.
# Aucun script dans les pages, aucun cookie chez le visiteur.
# Installé par matomo-installer.sh dans /usr/local/sbin, lancé par cron en root.
# Le fichier d'environnement (600 root) fournit IDSITE et MATOMO_TOKEN.
# Lecture stricte clé=valeur : le fichier n'est jamais exécuté.
envfile=/etc/boitenette-matomo-import.env
IDSITE='' MATOMO_TOKEN=''
while IFS='=' read -r cle valeur; do
  case "$cle" in
    IDSITE) IDSITE=$valeur ;;
    MATOMO_TOKEN) MATOMO_TOKEN=$valeur ;;
  esac
done < "$envfile"
[[ "$IDSITE" =~ ^[0-9]+$ ]] || { echo 'IDSITE manquant' >&2; exit 2; }
[[ "$MATOMO_TOKEN" =~ ^[0-9a-f]{32}$ ]] || { echo 'MATOMO_TOKEN manquant' >&2; exit 2; }
journal=/var/log/nginx/boitenette-access.log
travail="/var/log/nginx/boitenette-access.$(date +%Y%m%d%H%M%S).log"
matomo=/applis/matomo/www
url=https://analytic.institutnr.org:8443
# Rien à importer : on sort sans bruit.
[ -s "$journal" ] || exit 0
# Isole les lignes à traiter, puis demande à Nginx de rouvrir son journal.
mv "$journal" "$travail"
[ -f /run/nginx.pid ] && kill -USR1 "$(cat /run/nginx.pid)"
sleep 1
# Format « combined » (ncsa_extended). L'import écarte les robots par défaut.
python3 "$matomo/misc/log-analytics/import_logs.py" \
  --url="$url" --idsite="$IDSITE" --token-auth="$MATOMO_TOKEN" \
  --log-format-name=ncsa_extended --recorders=1 --enable-http-errors \
  "$travail"
rm -f "$travail"
