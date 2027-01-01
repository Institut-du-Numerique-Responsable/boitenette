#!/usr/bin/env bash
set -euo pipefail
# Envoie le journal d'accès de boitenette.institutnr.org à Matomo, puis le supprime.
# Aucun script dans les pages, aucun cookie chez le visiteur.
# Installé par matomo-installer.sh dans /usr/local/sbin, lancé par cron en root.
# Root déplace le journal et prévient Nginx. Le code de Matomo tourne sous le compte
# de Matomo, jamais en root, et reçoit le journal sur son entrée standard.
# Le jeton reste dans un fichier : il n'apparaît pas dans la liste des processus.
# Un journal refusé par Matomo reste sur place : les passages suivants le reprennent, 14 jours au plus.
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
matomo=/applis/matomo/www
url=https://analytic.institutnr.org:8443
# Un seul import à la fois : deux passages enverraient deux fois les mêmes visites.
exec 9< "$0"
flock -n 9 || exit 0
# Isole les lignes à traiter, puis demande à Nginx de rouvrir son journal.
if [ -s "$journal" ]; then
  mv "$journal" "/var/log/nginx/boitenette-access.$(date +%Y%m%d%H%M%S).log"
  [ -f /run/nginx.pid ] && kill -USR1 "$(cat /run/nginx.pid)"
  sleep 1
fi
# Format « combined » (ncsa_extended). L'import écarte les robots par défaut.
# « -I » : Python n'importe aucun module depuis le dossier du script ni depuis l'environnement.
# Chemin complet de runuser : cron ne cherche pas dans /usr/sbin.
cd /
shopt -s nullglob
echec=0
# Du plus ancien au plus récent. « .log.1 » : reste d'un import en échec, renommé par la rotation.
for travail in /var/log/nginx/boitenette-access.[0-9]*.log*; do
  chmod 640 "$travail"
  if [ -s "$travail" ] && ! /usr/sbin/runuser -u "$utilisateur_matomo" -- python3 -I "$matomo/misc/log-analytics/import_logs.py" \
    --url="$url" --idsite="$IDSITE" --auth-config="$auth" \
    --log-format-name=ncsa_extended --recorders=1 --enable-http-errors \
    - < "$travail"; then
    echo "Import en échec, journal gardé : $travail" >&2
    echec=1
    continue
  fi
  rm -f "$travail"
done
find /var/log/nginx -maxdepth 1 -type f -name 'boitenette-access.[0-9]*.log*' -mtime +13 -delete
exit "$echec"
