<?php
// Crée, s'il manque, le site Matomo boitenette.institutnr.org, un utilisateur
// « boitenette-importer » limité au droit « write » sur ce site, et un jeton d'import.
// À exécuter comme l'utilisateur Matomo, depuis matomo-installer.sh.
// Imprime IDSITE et MATOMO_TOKEN sur la sortie standard, puis des lignes INFO
// sur les réglages de vie privée de l'instance, pour la page de confidentialité.
use Piwik\Application\Environment;
use Piwik\Plugin\Manager as PluginManager;
use Piwik\Access;
use Piwik\Auth\Password;
use Piwik\Plugins\SitesManager\API as Sites;
use Piwik\Plugins\UsersManager\API as Users;
use Piwik\Plugins\UsersManager\UsersManager;
use Piwik\Plugins\UsersManager\Model;

define('PIWIK_DOCUMENT_ROOT', '/applis/matomo/www');
define('PIWIK_INCLUDE_PATH', '/applis/matomo/www');
if (file_exists(PIWIK_DOCUMENT_ROOT . '/bootstrap.php')) require_once PIWIK_DOCUMENT_ROOT . '/bootstrap.php';
require_once PIWIK_INCLUDE_PATH . '/core/bootstrap.php';

$environment = new Environment(null);
$environment->init();
PluginManager::getInstance()->loadActivatedPlugins();

Access::doAsSuperUser(function () {
    $url   = 'https://boitenette.institutnr.org';
    $login = 'boitenette-importer';
    $model = new Model();

    // addSite peut lever une erreur après l'insertion (TagManager en ligne de commande)
    // alors que le site existe : on retombe sur la recherche par adresse.
    $trouver = function () use ($url) {
        foreach (Sites::getInstance()->getAllSites() as $site) {
            if (rtrim($site['main_url'], '/') === $url) return (int) $site['idsite'];
        }
        return null;
    };
    $idSite = $trouver();
    if (!$idSite) {
        try {
            $idSite = Sites::getInstance()->addSite('Boîte Nette', [$url], null, null, null, null, null, null, 'Europe/Paris', 'EUR');
        } catch (\Throwable $e) {
            $idSite = $trouver();
            if (!$idSite) throw $e;
        }
    }

    if (!$model->getUser($login)) {
        $motDePasse = bin2hex(random_bytes(24));
        $hache = (new Password())->hash(UsersManager::getPasswordHash($motDePasse));
        $model->addUser($login, $hache, $login . '@boitenette.institutnr.org', date('Y-m-d H:i:s'), []);
    }
    Users::getInstance()->setUserAccess($login, 'write', [$idSite]);

    $jeton = $model->generateRandomTokenAuth();
    $model->addTokenAuth($login, $jeton, 'boitenette-import ' . date('Y-m-d'), date('Y-m-d H:i:s'));

    fwrite(STDOUT, "IDSITE=$idSite\nMATOMO_TOKEN=$jeton\n");

    try {
        $c = new \Piwik\Plugins\PrivacyManager\Config();
        fwrite(STDOUT, 'INFO ip_anonymisee=' . var_export((bool) $c->ipAnonymizerEnabled, true)
            . ' octets_masques=' . (int) $c->ipAddressMaskLength
            . ' do_not_track=' . var_export((bool) $c->doNotTrackEnabled, true) . "\n");
        $p = \Piwik\Plugins\PrivacyManager\PrivacyManager::getPurgeDataSettings();
        foreach (['delete_logs_enable', 'delete_logs_older_than', 'delete_reports_enable', 'delete_reports_older_than'] as $cle) {
            fwrite(STDOUT, "INFO $cle=" . ($p[$cle] ?? 'inconnu') . "\n");
        }
    } catch (\Throwable $e) {
        fwrite(STDOUT, 'INFO reglages_illisibles=' . get_class($e) . "\n");
    }
});
