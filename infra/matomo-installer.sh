#!/usr/bin/env bash
set -euo pipefail
# Déclare boitenette.institutnr.org dans Matomo et installe l'import des journaux.
# À lancer en root, par sudo, après avoir copié matomo-provision.php et matomo-import.sh
# dans le dossier personnel de l'opérateur sous les noms boitenette-matomo-*.
# Le jeton ne s'affiche jamais et reste dans un fichier lisible par root seul.
depot=$(getent passwd "${SUDO_USER:?À lancer par sudo}" | cut -d: -f6)
utilisateur_matomo=www-data4
envfile=/etc/boitenette-matomo-import.env
auth=/etc/boitenette-matomo-auth.ini
cron=/etc/cron.d/boitenette-matomo-import
import=/usr/local/sbin/boitenette-matomo-import.sh
trace=/var/log/boitenette-matomo-import.log
provision=$depot/boitenette-matomo-provision.php
source_import=$depot/boitenette-matomo-import.sh

for fichier in "$provision" "$source_import"; do
 [[ -f "$fichier" && ! -L "$fichier" ]] || { echo "Fichier absent ou lien symbolique : $fichier" >&2; exit 1; }
 [[ "$(stat -c %U "$fichier")" == "$SUDO_USER" ]] || { echo "Fichier d'un autre compte : $fichier" >&2; exit 1; }
done

# Le script lancé par cron appartient à root : l'opérateur ne peut plus le modifier sans sudo.
install -o root -g root -m 755 "$source_import" "$import"

if [[ -s "$envfile" ]]; then
 echo "Jeton déjà présent dans $envfile : site et jeton conservés."
else
 tmp=$(mktemp -d)
 chmod 755 "$tmp"
 install -m 644 "$provision" "$tmp/provision.php"
 sortie="$(cd / && sudo -u "$utilisateur_matomo" -H php "$tmp/provision.php")"
 rm -rf -- "$tmp"
 idsite="$(printf '%s\n' "$sortie" | sed -n 's/^IDSITE=//p')"
 jeton="$(printf '%s\n' "$sortie" | sed -n 's/^MATOMO_TOKEN=//p')"
 [[ "$idsite" =~ ^[0-9]+$ ]] || { echo 'IDSITE invalide' >&2; exit 2; }
 [[ "$jeton" =~ ^[0-9a-f]{32}$ ]] || { echo 'Jeton invalide' >&2; exit 2; }
 (umask 077; printf 'IDSITE=%s\nMATOMO_TOKEN=%s\n' "$idsite" "$jeton" > "$envfile")
 chown root:root "$envfile"
 chmod 600 "$envfile"
 echo "Site Matomo idSite=$idsite ; jeton dans $envfile (600 root)."
 printf '%s\n' "$sortie" | grep '^INFO ' || true
 unset sortie jeton
fi

# Fichier de jeton pour l'import : lisible par root et par le groupe de Matomo, sans plus.
jeton="$(sed -n 's/^MATOMO_TOKEN=//p' "$envfile")"
[[ "$jeton" =~ ^[0-9a-f]{32}$ ]] || { echo "Jeton illisible dans $envfile" >&2; exit 2; }
(umask 077; printf '[auth]\ntoken_auth=%s\n' "$jeton" > "$auth")
chown "root:$(id -gn "$utilisateur_matomo")" "$auth"
chmod 640 "$auth"
unset jeton

cat > "$cron" <<CRON
# Import du journal boitenette.institutnr.org dans Matomo.
*/15 * * * * root $import >> $trace 2>&1
CRON
chmod 644 "$cron"
cat > /etc/logrotate.d/boitenette-matomo-import <<ROTATION
$trace {
  weekly
  rotate 8
  compress
  missingok
  notifempty
  copytruncate
}
ROTATION
chmod 644 /etc/logrotate.d/boitenette-matomo-import
rm -f "$provision" "$source_import"
echo "Import toutes les 15 minutes : $cron"
