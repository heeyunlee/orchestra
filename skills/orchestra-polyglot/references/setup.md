# Set up

Decide the project's voice in each language it ships, and return settings for the caller to save.
Measure before asking: a setting the strings already show is proposed, not asked cold.

## 1. Languages and string files

Ask, unless the profile or project files already answer it: **"Which languages does the product
ship in?"** One language counts; an English-only product still has a voice. Then find the string
files. Look for common locations before asking: `l10n/`, `locales/`, `i18n/`, `*.lproj/`,
`res/values*/`, `*.xcstrings`, `*.po`, `config/locales/`. Confirm the source language.

If the engineer says to skip voice settings, return `None` for the section and stop.

## 2. Measure

For each language with strings, run:

```sh
node <this skill>/scripts/measure.mjs --lang <lang> --patterns <lang> <string files>
```

It returns JSON: each figure with its denominator, up to three example keys, and the commit. Read
the counts, not every string. Placeholders are stripped and each ICU plural or select branch is
measured as its own text; pass `--placeholders keep` only to compare with figures measured on raw
text. Exit code 3 means the format is not one the script reads. The pattern format is documented
at the top of the script.

For a language whose format the script doesn't read (exit code 3), read a sample of up to about
200 strings, and label every figure "from a sample of N", never as a full count.

A language with no pack can't be measured by pattern. Read a sample and say so.

## 3. The voice choices

Each pack's section 1 lists that language's voice choices, the recommended default, and the figure
that measures each one. For each choice:

- **Measured:** propose the value the figures show, with the figure and two or three example keys.
  "877 of 980 full sentences end in 해요체, for example `signInNoPassword`."
- **Mixed:** when the strings split, report it as a finding to settle, never as an average. List
  the strings that mix forms.
- **Nothing to measure:** propose the pack's recommended default and say why.

**Ask:** put each choice to the engineer one at a time, with the proposed answer marked. **Auto:**
take every proposed answer and show one summary of all of them to confirm. Both ask before
anything is saved.

Also ask, once for the project:

- the path for voice files (default `docs/wording/<lang>.md`);
- `Ask` or `Auto` for wording decisions, explained in one line each, unless the caller passed it
  (`orchestra-init` passes `Auto`) or the profile already has the line;
- for each target language, whether settled terms exist already (a glossary, a terms sheet). Offer
  to seed section 2 of each voice file from strings that repeat across keys, each as a proposal.

## 4. Return

Return, without writing anything yourself:

1. The `Language and voice` section, in the shape of
   [assets/LANGUAGE-AND-VOICE.md](../assets/LANGUAGE-AND-VOICE.md).
2. One voice file per language, in the shape of [assets/VOICE.md](../assets/VOICE.md), with section
   1 filled from the measurement and sections 2 to 4 filled only with what the engineer confirmed.
3. A list of choices left `Unspecified`, if any.

The caller (`orchestra-init`, or the person) saves them. When this skill runs on its own, give the
user the paths and ready-to-paste Markdown.

## Rerun

On a project that already has settings, show the current values and change only what the engineer
asks for. Re-measure section 1 of a voice file when asked, and report figures that moved since the
recorded commit.
