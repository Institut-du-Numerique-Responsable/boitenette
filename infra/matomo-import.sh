#!/usr/bin/env bash
set -euo pipefail
# Envoie le journal d'accès de boitenette.institutnr.org à Matomo, puis le supprime.
# Aucun script dans les pages, aucun cookie chez le visiteur.
# Installé par matomo-installer.sh dans /usr/local/sbin, lancé par cron en root.
# Root déplace le journal et prévient Nginx. Le code de Matomo tourne sous le compte
# de Matomo, jamais en root, et reçoit le journal sur son entrée standard.
# Le jeton reste dans un fichier : il n'apparaît pas dans la liste des processus.
# Lecture stricte clé=valeur : le fichier d'environnement n'est jamais exécuté.
envfile=/etc/boitenette-matomo-import.env
auth=/etc/boitenette-matomo-auth.ini
utilisateur_matomo=www-data4
IDSITE=''
while IFS='=' read -r cle valeur; do
  case "$cle" in
    IDSITE) IDSITE=$valeur ;;
  esac
done < "$envfile"
[[ "$IDSITE" =~ ^[0-9]+$ ]] || { echo 'IDSITE manquant' >&2; exit 2; }
[[ -f "$auth" ]] || { echo "Fichier de jeton absent : $auth" >&2; exit 2; }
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
# « -I » : Python n'importe aucun module depuis le dossier du script ni depuis l'environnement.
cd /
runuser -u "$utilisateur_matomo" -- python3 -I "$matomo/misc/log-analytics/import_logs.py" \
  --url="$url" --idsite="$IDSITE" --auth-config="$auth" \
  --log-format-name=ncsa_extended --recorders=1 --enable-http-errors \
  - < "$travail"
rm -f "$travail"
