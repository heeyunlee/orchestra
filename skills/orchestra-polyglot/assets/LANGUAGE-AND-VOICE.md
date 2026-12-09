## Language and voice

Set by `orchestra-polyglot` Set up. Write `None` to opt out, or `Unspecified` to decide later.

- Languages: <source language> (source), <other languages, or none>
- String files: <path or pattern per format, for example `lib/l10n/app_*.arb`>
- Wording decisions: Ask
- <lang>: <each confirmed setting, separated by " · "> → <path to its voice file>

Example:

- Languages: en (source), ko, fr
- String files: `lib/l10n/app_*.arb`
- Wording decisions: Ask
- en: US spelling · sentence case · contractions · "you", never "we" → `docs/wording/en.md`
- ko: 해요체 (합쇼체 only in legal notices) · 해 주세요 · no 당신 → `docs/wording/ko.md`
- fr: vous · France typography · no point médian → `docs/wording/fr.md`
