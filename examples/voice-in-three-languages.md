# One product's voice in three languages

A team ships a trip-splitting app in English, Korean and French. Its string files are
`lib/l10n/app_en.arb`, `app_ko.arb` and `app_fr.arb`. It installs the skill:

```sh
npx skills add heeyunlee/orchestra --skill orchestra-polyglot --skill orchestra-polyglot-read
```

## Set up

> /orchestra-polyglot Set up

The skill finds the three `.arb` files, confirms English as the source, and measures each
language before asking anything. For Korean it reports, for example, that 412 of 455 full
sentences end in 해요체, 31 end in 합쇼체, and 9 strings mix both, and it lists those 9 keys. It
proposes 해요체 with 합쇼체 kept for legal notices, and asks the engineer to rule on the 9 mixed
strings. For French it finds `vous` in 140 strings and `tu` in 3, and proposes `vous`. For English
it finds sentence case in most short labels and 18 in Title Case, and asks which one is the rule.

The engineer chooses `Ask` for wording decisions. The skill returns a `Language and voice`
section and three voice files. The engineer, or `orchestra-init`, saves them; the skill writes
nothing itself.

With `Auto`, the skill would take every measured answer and show one summary to confirm instead
of asking each question.

## Read

After a change to the expense screen, the team runs:

> /orchestra-polyglot-read language ko, the strings changed in this branch

The read runs in a fork, so the chat that asked for it can still write afterwards. It reads 6 strings and questions one: "정산이 성공적으로 완료되었습니다" is `wrong` on two
grounds. "성공적으로" is a sign of translated copy (pack section 2), and the 합쇼체 ending breaks the
project's 해요체 setting. It proposes "정산을 마쳤어요". The approver rules.

## When something is missing

- **A language with no pack**, such as German: Set up reads a sample of up to 200 strings and
  labels every figure "from a sample of N". Read works from the project's voice file only and
  says so in every table.
- **A string format the script doesn't read:** the same sample fallback, with the figures
  labeled.
- **The skill isn't installed** when `orchestra-draw` needs it: Draw reports the gap with the
  install command above, draws copy in the source language only, and lists the skipped wording
  lane in the revision's limitations.
