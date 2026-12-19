// Formatage des nombres et des poids pour l'affichage en français.
// Unités décimales : 1 Ko = 1 000 octets, 1 Mo = 1 000 000 octets.

const NOMBRE = new Intl.NumberFormat("fr-FR");
const UNE_DECIMALE = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

export function formaterNombre(n) {
  return NOMBRE.format(n);
}

export function formaterPoids(octets) {
  if (octets < 1000) return `${NOMBRE.format(octets)} ${octets > 1 ? "octets" : "octet"}`;
  const ko = Math.round(octets / 1000);
  if (ko < 1000) return `${NOMBRE.format(ko)} Ko`;
  const mo = Math.round(octets / 1_000_000);
  if (mo < 1000) return `${NOMBRE.format(mo)} Mo`;
  return `${UNE_DECIMALE.format(octets / 1_000_000_000)} Go`;
}
