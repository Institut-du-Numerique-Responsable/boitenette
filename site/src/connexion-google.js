// Connexion à Google par sa bibliothèque Google Identity Services.
// Le script de Google ne se charge qu'au clic sur « Se connecter avec Google ».
// Le jeton reçu reste en mémoire : ni cookie, ni stockage local. Il dure
// environ une heure.

const SCRIPT = "https://accounts.google.com/gsi/client";

// Lire les métadonnées des emails et les déplacer vers la corbeille. Cette
// autorisation ne permet pas d'effacer un email pour de bon.
export const PORTEE = "https://www.googleapis.com/auth/gmail.modify";

export class ErreurConnexion extends Error {
  constructor(code) {
    super(`Connexion impossible : ${code}`);
    this.name = "ErreurConnexion";
    this.code = code;
  }
}

let chargement = null;

function chargerScript() {
  if (!chargement) {
    chargement = new Promise((resoudre, rejeter) => {
      const script = document.createElement("script");
      script.src = SCRIPT;
      script.async = true;
      script.onload = () => {
        if (window.google?.accounts?.oauth2) resoudre();
        else rejeter(new ErreurConnexion("script-bloque"));
      };
      script.onerror = () => {
        // Un nouvel essai reste possible : un bloqueur peut être désactivé entre-temps.
        chargement = null;
        script.remove();
        rejeter(new ErreurConnexion("script-bloque"));
      };
      document.head.append(script);
    });
  }
  return chargement;
}

const ERREURS_FENETRE = { popup_failed_to_open: "fenetre-bloquee", popup_closed: "fenetre-fermee" };

// Ouvre la fenêtre de Google et renvoie le jeton d'accès.
// Au premier clic, le script n'est pas encore là : le navigateur peut bloquer
// la fenêtre. L'erreur « fenetre-bloquee » invite alors à cliquer de nouveau.
export async function demanderJeton(clientId) {
  await chargerScript();
  const oauth2 = window.google.accounts.oauth2;
  return new Promise((resoudre, rejeter) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: PORTEE,
      callback: (reponse) => {
        if (reponse.error) rejeter(new ErreurConnexion(reponse.error === "access_denied" ? "refus" : "inconnue"));
        else if (!oauth2.hasGrantedAllScopes(reponse, PORTEE)) rejeter(new ErreurConnexion("autorisation-incomplete"));
        else resoudre(reponse.access_token);
      },
      error_callback: (erreur) => rejeter(new ErreurConnexion(ERREURS_FENETRE[erreur?.type] ?? "inconnue")),
    });
    client.requestAccessToken();
  });
}

// Retire à Boîte Nette l'autorisation donnée. Sans effet si le script manque.
export function retirerAcces(jeton) {
  try {
    window.google?.accounts?.oauth2?.revoke(jeton, () => {});
  } catch {
    // Le jeton expire de lui-même au bout d'une heure.
  }
}
