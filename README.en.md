<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Institut-du-Numerique-Responsable/.github/main/profile/assets/inr-logo-horizontal-blanc.svg">
    <img src="https://raw.githubusercontent.com/Institut-du-Numerique-Responsable/.github/main/profile/assets/inr-logo-horizontal-couleur.svg" alt="Institut du Numérique Responsable" width="300">
  </picture>
</p>

🇫🇷 [Lire en français](README.md)

# Boîte Nette

Boîte Nette helps everyone clear their mailbox of emails they no longer need. The tool prepares the searches, you delete the emails in your own email service, then it displays the number of emails you noted and the space freed. It does not connect to any mailbox.

The Institut du Numérique Responsable (INR) develops this tool for Digital Cleanup Day. The event's website [presents it](https://digital-cleanup-day.fr/outils/boite-nette/) in French.

## Project status

The tool is online: <https://boitenette.institutnr.org/>. It offers:

- for Gmail, a search per type or a grouped one, opened in a new tab;
- for Outlook.com and Microsoft 365, searches to copy;
- for eight other email services, words to search for.

There is no user limit and no authorisation to give Google.

## Try the tool locally

You need Python 3 to serve the page. The project installs no dependencies.

```bash
git clone https://github.com/Institut-du-Numerique-Responsable/boitenette.git
cd boitenette
python3 -m http.server --directory site 8000
```

Open `http://localhost:8000`: the tool opens on the cleanup screen.

To run the tests, with Node.js 20 or later:

```bash
npm test
```

## The flow

1. **Email service.** You choose yours. The searches adapt to it.
2. **Cleanup.** For each type of email, you open or copy the search, then delete what you want in your email service. The tool ticks nothing in advance.
3. **Results.** You note the numbers of emails deleted, or the space used before and after. The tool displays the total and the space freed.

## What the tool suggests deleting

| Category | Rule |
|---|---|
| Emails over 10 MB | received more than a year ago |
| Advertising | received more than a year ago |
| Social network notifications | received more than six months ago |
| Delivery notices | received more than six months ago, without attachments |
| Calendar invitations | received more than six months ago |
| Verification codes and address confirmations | received more than six months ago, without attachments |
| Satisfaction surveys and polls | received more than six months ago, without attachments |
| Job and listing alerts | received more than six months ago |
| Emails from 1 to 10 MB | received more than a year ago |

Attachments and old advertising free up most of the space. Invitations and delivery notices are numerous but light.

## Measuring the result

The results give a number of emails and a size. Two measurements exist.

- **Measured size.** The user notes the space used as displayed by their email service before the cleanup, then after emptying the trash. The difference is the space freed.
- **Estimated size.** The user notes the number of emails deleted by type. The size is the sum of these numbers multiplied by a size per email: 75 KB (assumption of the Digital Cleanup Day calculator), 3 MB for an email from 1 to 10 MB, 16 MB for an email over 10 MB. These two figures are the geometric mean of the bounds of the range, rounded: √(1 × 10) ≈ 3 and √(10 × 25) ≈ 16, with 25 MB as the usual limit for an email.

The geometric mean suits a widely spread quantity such as email size, where small emails far outnumber large ones. It is an assumption of the tool, not measured on real mailboxes.

An email that matches two rules appears in both searches until you delete it. The file [`site/src/catalogue.js`](site/src/catalogue.js) contains all the rules.

## Safeguards

- The tool deletes nothing: you act in your email service, and deleted emails go to its trash.
- The Gmail searches exclude starred emails, sent emails, drafts and those you have filed under a label.
- The delivery notices rule excludes emails with attachments, to spare invoices.

The email service frees the space when you empty the trash. Gmail empties it after 30 days.

## Privacy

The tool runs in your browser and has no access to your mailbox: it opens your email service in a new tab. The INR's server serves static files. It receives no emails, no passwords and none of the numbers you enter. The tool writes nothing to the browser.

The INR measures traffic with Matomo, installed on its own server, from the Nginx log: no script in the pages, no cookies, truncated IP addresses. The [Personal data](https://boitenette.institutnr.org/confidentialite/) page details this processing.

## Email services

| Email service | What the tool offers |
|---|---|
| Gmail | Searches per type or grouped, opened from a link |
| Outlook.com, Hotmail, Microsoft 365 | Searches written by the tool, to paste into the search bar. Checked on 20 December 2026 on Microsoft 365, not on Outlook.com. Outlook does not open any search from a link |
| Orange, Free, Yahoo, iCloud and others | Words to search for, type by type |

## Code organisation

The code uses neither a framework nor a build step. The `site/` folder is published as is.

| File | Role |
|---|---|
| `site/src/catalogue.js` | The categories and their rules. Data only. |
| `site/src/guide.js` | The flow: Gmail search link, search to copy, reading of the numbers entered, measurement before and after, results. |
| `site/src/fournisseurs/requete-gmail.js` | The translation of the catalogue criteria into a Gmail search. |
| `site/src/fournisseurs/requete-outlook.js` | The translation of the same criteria into an Outlook search, to paste into its search bar. |
| `site/src/etat.js` | The single state of the interface and its transitions. |
| `site/src/interface/` | The two screens, guide and results, and their sequence. |
| `site/src/textes/fr.js` | All the displayed texts. |
| `site/questions/`, `site/mentions-legales/`, `site/confidentialite/`, `site/accessibilite/` | The FAQ and the information pages, in HTML without scripts. |
| `infra/` | Nginx configurations, installation and Matomo import scripts. |
| `tests/` | The tests of the searches, the results, the state and accessibility. |

To add an email service, extend the `MESSAGERIES` list in `site/src/guide.js`.

Two documents detail the choices: the [design of the first version](docs/conception/2026-12-20-conception-v1.md) and the [prototype plan](docs/plans/2026-12-20-prototype-boite-fictive.md). They cover the flow connected to Gmail, removed on 1 January 2027 because no screen led to it. Its code remains in the Git history, at commit `151f8bd`.

The [delivery procedure](docs/deploiement.md) describes the installation on the INR's server.

## Known limitations

- We have checked the flow in Chrome. Firefox, Safari and Edge remain to be tried.
- The flow with the keyboard alone, with a screen reader and at 200% zoom remains to be checked.
- The automated interface tests cover the accessibility of the guide and the results, not a full run in a browser.
- The interface exists in French only.

## Open question

**Collective counter.** The Digital Cleanup Day website could add up the results that participants report.

## Rejected options

- **A service that connects to mailboxes from the server, with the user's password.** A site that asks for the password of an email account looks like a phishing attempt. The INR would also bear responsibility for full access to the public's mailboxes.
- **An executable to download.** macOS and Windows block unsigned programs, and signing costs money every year.
- **A CO₂ equivalent in the results.** The emission figures per stored email are disputed. The results display the number and the size.
- **Reading the event date in invitations.** An email search does not know it. The tool relies on the age of the email.

## Contributing

Open an *issue* to report a defect or suggest a rule, or a *pull request* with your changes. Run `npm test` before submitting.

## Licence and reuse

The INR publishes Boîte Nette under the [European Union Public Licence, version 1.2](LICENSE) (EUPL-1.2). The European Commission drafts this free licence and publishes it in 23 languages of the Union, including French. Each language version has the same legal value.

You may use, copy, modify and redistribute the tool, including for other events or other organisations. The licence sets two conditions:

- **Credit the source.** You keep the copyright and licence notices, and you indicate your changes.
- **Share alike.** You publish your modified version under EUPL-1.2 or under one of the compatible licences listed in the licence's appendix. This condition also applies if you offer your version as an online service.

To cite the project, use the information in the [`CITATION.cff`](CITATION.cff) file:

> Institut du Numérique Responsable, *Boîte Nette*, software under the EUPL-1.2 licence.

### Items not covered by the EUPL licence

- **Logos.** The logos of Digital Cleanup Day and the Institut du Numérique Responsable (`site/images/`) are trademarks. If you reuse the tool for another event, replace them with your own.
- **Poppins font.** Indian Type Foundry publishes Poppins under the SIL Open Font License 1.1. The licence text accompanies the file in `site/polices/`.
- **Visual identity.** The interface follows the Digital Cleanup Day web guidelines: colours, typography, shape of buttons and cards.
