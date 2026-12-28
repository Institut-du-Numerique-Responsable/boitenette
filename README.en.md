<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Institut-du-Numerique-Responsable/.github/main/profile/assets/inr-logo-horizontal-blanc.svg">
    <img src="https://raw.githubusercontent.com/Institut-du-Numerique-Responsable/.github/main/profile/assets/inr-logo-horizontal-couleur.svg" alt="Institut du Numérique Responsable" width="300">
  </picture>
</p>

🇫🇷 [Lire en français](README.md)

# Boîte Nette

Boîte Nette helps everyone clear their mailbox of emails they no longer need. The tool shows what it has found, moves what you choose to the trash, then displays the number of emails and an estimate of the space freed.

The Institut du Numérique Responsable (INR) develops this tool for Digital Cleanup Day. It will join the toolbox on the event's website.

## Project status

| Stage | Status |
|---|---|
| Automatic flow on a fictitious mailbox | Code kept and tested, removed from the interface |
| Flow without sign-in: searches opened in Gmail (one per type or grouped), searches to copy for Outlook.com and Microsoft 365, words to search for in eight other email services, deletion by the user, results measured (space used before and after) or estimated | Done, online. No user limit and no Google verification |
| Gmail provider and Google sign-in | Code written and tested on a fake API. Inactive until a Google client ID is configured |
| Trial on real Gmail test accounts | To do |
| Verification application to Google | To do |
| Opening to the public | After Google's reply |
| Connected Outlook | Second version |

The prototype runs the complete flow in the browser, on about 9,000 invented emails. It does not connect to any email service.

You can try it online: <https://boitenette.institutnr.org/>.

## Try the prototype

You need Python 3 to serve the page. The project installs no dependencies.

```bash
git clone https://github.com/Institut-du-Numerique-Responsable/boitenette.git
cd boitenette
python3 -m http.server --directory site 8000
```

Open `http://localhost:8000`: the tool opens on the cleanup screen.

To run the 107 tests, with Node.js 20 or later:

```bash
npm test
```

## The flow

1. **Analysis.** The tool scans the mailbox and changes nothing. You can stop it.
2. **Selection.** A table presents each category with its number of emails and its estimated size. No box is ticked in advance. "Voir" (View) lists the emails in a category, and "Garder cet email" (Keep this email) removes one from the selection.
3. **Confirmation.** The tool restates the number and the size, then waits for your agreement.
4. **Cleanup.** The tool moves the emails to the trash, in batches.
5. **Results.** The tool displays what it has moved. "Annuler" (Undo) puts the emails back in their place.

## What the tool suggests moving to the trash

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

An email that matches two rules counts only once, in the first category of the table. The file [`site/src/catalogue.js`](site/src/catalogue.js) contains all the rules.

## Safeguards

- The tool ticks nothing for you and moves nothing without confirmation.
- The tool moves emails to the trash. It erases nothing permanently and does not empty the trash.
- The tool leaves aside starred emails, sent emails, drafts and those you have filed under a label.
- The delivery notices rule excludes emails with attachments, to spare invoices.
- The results count only the emails that the email service confirms it has moved. After an interruption, they state what is done and what remains.

## How the tool measures size

The number of emails is exact. The size is an estimate:

- the tool reads the exact size of emails of 1 MB and over, which account for most of the total size;
- it sorts the others into six size ranges and counts each range at its median value.

Gmail limits reading to about 300 emails per minute per person. Reading the size of each email would take nearly half an hour for 8,000 emails.

The email service frees the space when you empty the trash, or after 30 days.

## Privacy

The tool runs in your browser, which talks to the email service without an intermediary. The INR's server serves static files. It receives no emails, no passwords and no sign-in tokens. The tool writes nothing to the browser.

The INR measures traffic with Matomo, installed on its own server, from the Nginx log: no script in the pages, no cookies, truncated IP addresses. The [Personal data](https://boitenette.institutnr.org/confidentialite/) page details this processing.

## Email services

| Email service | What the tool plans |
|---|---|
| Gmail | Analysis, move to trash and results, in the first version |
| Outlook.com, Hotmail, Microsoft 365 | Searches written by the tool, to paste into the search bar. Checked on 20 December 2026 on Microsoft 365, not on Outlook.com. Outlook does not open any search from a link |
| Orange, Free, Yahoo, iCloud and others | Search sheets to copy into the email service, without size calculation |

The email services in the third row offer no access from a browser.

## Code organisation

The code uses neither a framework nor a build step. The `site/` folder is published as is.

| File | Role |
|---|---|
| `site/src/catalogue.js` | The categories, their rules and the size ranges. Data only. |
| `site/src/moteur.js` | Analysis, cleanup, results and undo. It knows nothing about the email service. |
| `site/src/guide.js` | The flow without sign-in: Gmail search link, search to copy, reading of the numbers entered, measurement before and after, results. |
| `site/src/fournisseurs/demo.js` | The fictitious in-memory mailbox, for the tutorial and the tests. |
| `site/src/fournisseurs/gmail.js` | The Gmail provider: same contract, through the Gmail API. |
| `site/src/fournisseurs/requete-gmail.js` | The translation of the catalogue criteria into a Gmail search. |
| `site/src/fournisseurs/requete-outlook.js` | The translation of the same criteria into an Outlook search, to paste into its search bar. |
| `site/src/fournisseurs/file-appels.js` | The call queue: rate below the quota, retries. |
| `site/src/connexion-google.js` | Google sign-in, loaded on click. |
| `site/src/config.js` | The Google client ID. Empty: tutorial only. |
| `site/src/etat.js` | The single state of the interface and its transitions. |
| `site/src/interface/` | The six screens and their sequence. |
| `site/src/textes/fr.js` | All the displayed texts. |
| `site/questions/`, `site/mentions-legales/`, `site/confidentialite/`, `site/accessibilite/` | The FAQ and the information pages, in HTML without scripts. |
| `infra/` | Nginx configurations, installation and Matomo import scripts. |
| `tests/` | The tests of the engine, the provider and the state. |

To connect another email service, write a provider that exposes the four operations described at the top of `demo.js`.

Two documents detail the choices: the [design of the first version](docs/conception/2026-12-20-conception-v1.md) and the [prototype plan](docs/plans/2026-12-20-prototype-boite-fictive.md).

The [delivery procedure](docs/deploiement.md) describes the installation on the INR's server.

## Known limitations of the prototype

- We have checked the flow in Chrome. Firefox, Safari and Edge remain to be tried.
- The flow with the keyboard alone, with a screen reader and at 200% zoom remains to be checked.
- The interface has no automated tests.
- The interface exists in French only.

## Open questions

1. **Google's reply.** Access to Gmail requires an authorisation that Google classifies as "restricted" and verifies before any opening to the public. Two points depend on its reply:
   - The documentation ties the paid security audit to data passing through a server. Boîte Nette has no such server, but no page states that a tool of this type is exempt.
   - Google's list of approved uses does not mention mailbox cleanup.
2. **Fallback solution.** If Google refuses, the same catalogue will feed a Google Sheets script that each person copies into their own account.
3. **Moving to the trash in batches.** The Gmail documentation does not confirm that a batch call can apply the trash label. The Gmail integration will check this point first.
4. **INR decisions.** The tool's domain name, the Google Cloud account that will carry the application and the opening date.
5. **Collective counter.** The Digital Cleanup Day website could add up the results that participants report.

## Rejected options

- **A service that connects to mailboxes from the server, with the user's password.** A site that asks for the password of an email account looks like a phishing attempt. The INR would also bear responsibility for full access to the public's mailboxes.
- **An executable to download.** macOS and Windows block unsigned programs, and signing costs money every year.
- **A CO₂ equivalent in the results.** The emission figures per stored email are disputed. The results display the number and the size.
- **Reading the event date in invitations.** It uses too much Gmail quota. The first version relies on the age of the email.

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
