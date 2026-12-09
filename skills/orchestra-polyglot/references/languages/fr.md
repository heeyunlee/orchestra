# French (fr)

The French pack for `orchestra-polyglot`. A project's voice file overrules it.

## 1. Voice choices

Set up asks these in order. `measure.mjs --patterns fr` counts the figures named.

| Choice | Options | Recommended | Measured by |
| --- | --- | --- | --- |
| Region | France · Québec · Belgium or Switzerland · neutral | The market the product sells in; France when unsure | Spacing before `; ! ?` (France spaces, Québec mostly doesn't), "courriel" against "e-mail" |
| Form of address | vous · tu | vous for finance, health, government and work products; tu only when the brand already speaks tu everywhere | Counts of vous/votre/vos against tu/ton/ta/tes, and strings that mix both |
| Inclusive writing | none (generic masculine) · gender-neutral wording (épicène) · point médian (utilisateur·rice) | Gender-neutral wording; no point médian in interface copy | Counts of `·` and `(e)` forms |
| Buttons | infinitive (Enregistrer) · imperative (Enregistrez) · noun | Infinitive | Short labels ending in -er/-ir/-re against -ez |
| Instructions in running text | imperative (Saisissez) · infinitive (Saisir) | Imperative with vous, in full sentences | Model-judged |
| Typography | no-break space before `? ! : ;` and inside « » · none | France: no-break spaces, « » quotes, one-character ellipsis | Spaces before double punctuation; straight against French quotes |
| Errors | « Impossible de… » / « Échec de… » · apology first | « Impossible de… » then what to do | Counts of « Désolé » and « Impossible de » |
| Anglicisms | the word French apps use (e-mail, importer) · strict French (courriel, téléverser) · English | The word French apps in the field use | Model-judged |

## 2. Signs of machine-translated or AI-written copy

| Sign | Bad | Why it reads wrong | Natural |
| --- | --- | --- | --- |
| English Title Case | Connecter Votre Banque | French capitalises only the first word and names | Connecter une banque |
| No space before double punctuation | Supprimer ce budget? | France spaces before `? : ; !` | Supprimer ce budget ? |
| "Êtes-vous sûr" on every dialog | Êtes-vous sûr de vouloir supprimer ce voyage ? | Calque of "Are you sure"; also assumes a man | Supprimer ce voyage ? |
| "s'il vous plaît" / "Veuillez" stacked | Veuillez réessayer s'il vous plaît. | Over-polite filler; French UI states the action | Réessayez. / Réessayer |
| "avec succès" | Budget enregistré avec succès | Calque of "successfully"; the past participle already says it | Budget enregistré |
| "afin de", "en mesure de" | Nous ne sommes pas en mesure de charger vos données afin de les afficher. | Administrative padding | Impossible de charger les données. |
| "Désolé, quelque chose s'est mal passé" | Désolé, quelque chose s'est mal passé. | Word-for-word "Sorry, something went wrong"; "Désolé" is masculine and chatty | Une erreur est survenue. Réessayez. |
| False friend: éventuellement | Vous pourrez éventuellement voir vos articles. | Means "possibly", not "eventually" | Vous verrez bientôt vos articles. |
| False friend: actuellement | Actuellement, ce café vous a coûté plus cher. (meant "Actually") | Means "currently", not "actually" | En fait, … / En réalité, … |
| False friend: supporter / définitivement | L'app ne supporte pas cette banque. | "supporter" = to tolerate; "définitivement" = permanently, not "definitely" | L'app ne prend pas en charge cette banque. |
| "Sauvegarder" for Save | Sauvegarder | Sauvegarder is "back up"; buttons say Enregistrer | Enregistrer |
| "votre" on everything | Modifier votre catégorie de votre dépense | English possessive copied; French prefers the article | Modifier la catégorie |
| Imperative or noun as a button | Enregistrez / Sauvegarde | French buttons are infinitives | Enregistrer |
| Passive voice | Vos données ont été importées par l'app. | English passive kept; reads stiff | L'app a importé vos données. |
| Mixed tu and vous | Connectez ta banque | Register switch inside one string or screen | Connectez votre banque |
| Em-dash sentence frames | Votre budget — et ce qu'il signifie — en un coup d'œil. | English rhythm; French uses commas, colons or parentheses | Votre budget en un coup d'œil, et ce qu'il signifie. |
| Personified subjects | Combien {month} peut-il dépenser ? | "How much can November spend?" calqued; a month does not spend | Combien dépenser en {month} ? |
| "a besoin de" calque | Un objectif a besoin de quelque chose à compter | "needs something to count" word for word | Pour un objectif, il faut quelque chose à compter. |
| Noun stacks | Erreur synchronisation connexion bancaire | English noun-noun compounds; French needs de/du | Échec de la synchronisation de la banque |
| Gender or agreement unresolved | {count} dépense(s) confirmé(s) | `(s)` hack, and the wrong gender (dépense is feminine) | ICU plural: 1 dépense confirmée / 3 dépenses confirmées |
| English number and currency format | €12.50 · 1,234 € | French writes 12,50 € and 1 234 € | 12,50 € |
| Slang anglicism | Checker vos transactions · Uploader un fichier | French apps write vérifier, importer | Vérifier les transactions · Importer un fichier |
| Québec term in a France product | Courriel | France writes e-mail; Québec writes courriel | E-mail |
| Straight quotes | Garder "Café" | French uses « » | Garder « Café » |

## 3. What the style guides state

- Address the user directly in the second person (Microsoft fr-FR, 2.1).
- Only proper nouns and the first word of a sentence take a capital (Microsoft, 4.1.5). For titles,
  Debian: "seul le premier nom et les adjectifs qui le précèdent comporteront une majuscule".
- Use the article where English uses a possessive: "Contact your administrator" → « Contactez
  l'administrateur » (Microsoft, 4.1.3).
- Prefer the active voice, the indicative or the imperative; avoid the subjunctive (Microsoft,
  4.1.16).
- Where English uses dashes, French can usually use commas, colons or parentheses (Microsoft).
- Error messages are natural and empathetic, not robotic; standardise on « Impossible de… » and
  « Échec de… », and end with a period (Microsoft, 5.5.1).
- France: a no-break space before `; ! : ?`, as a thousands separator, between a number and its
  currency or unit, and before `%` (Microsoft). One no-break space inside « » (Blog du Modérateur).
- Debian: a thin no-break space before `;` `!` `?` and inside « » where available, a full no-break
  space before `:`.
- Québec (OQLF) differs: no space or a thin space before `; ! ?`, a no-break space before `:`.
- Apostrophes: straight apostrophes are allowed when the developer asks for them (Microsoft).
- Interface names in running text take no quotation marks: « Cliquez sur le bouton Supprimer »
  (Microsoft).
- An ellipsis is one character, with no space before it.

## 4. Sources

| URL | What it covers |
| --- | --- |
| https://download.microsoft.com/download/c/7/9/c7921dbd-4531-4a4e-8490-e4656d739f3d/fra-fra-StyleGuide.pdf | Microsoft French (France) style guide: voice, capitals, possessives, punctuation, error messages |
| https://www.blogdumoderateur.com/regles-ponctuation-typographie/ | Spacing before `: ; ! ?`, guillemets, ellipsis |
| https://www.debian.org/international/french/typographie | Spacing widths, title capitals |
| https://vitrinelinguistique.oqlf.gouv.qc.ca/22039/la-typographie/espacement/espacement-avant-et-apres-les-signes-de-ponctuation-et-les-symboles | Québec spacing table |

Check a quote on its page before citing it in a review.
