# Read

Read one language's new or changed strings, and say which of them a native reader would stop on.
What is wrong should reach the approver already found, with the reason and a rewrite.

## Input

- **The language.** One per run. Run once per language the profile lists, source language
  included.
- **The strings.** Each with its key, its source-language text, its text in this language, whether
  it is new or changed, and a description of where it sits when the project has one. A table, a
  diff or a list of keys with the string files is fine. With no change marking, read every string
  given.
- **Checks code already ran** (a missing key, a missing placeholder), if the caller has them.
  Those are settled: don't repeat them.

## Budget

At most 40 strings a run. Past 40, read the first 40 in the order given and list the rest under
`Notes` as not read. At most three web searches or fetches a run.

## Each run

1. **The pack and the voice file.** Read this language's pack (in `orchestra-polyglot`, see
   [SKILL.md](../SKILL.md#what-it-reads)) and the project's voice file whole.
2. **The surface.** Keys or files usually group strings by screen. For each group in the input,
   read its other strings once, so you judge each string beside its neighbours.
3. **Each string**, against the grounds below. Read it as its user would meet it. Say it to
   yourself the way a person writing this kind of product in this language would. If yours differs
   only in taste, theirs is `ok`.
4. **Return** the report below, and nothing else.

## Verdicts

- **`ok`:** nothing a native reader would stop on.
- **`wrong`:** it stands on one of the grounds below, and you can point at the evidence: a line of
  the pack or the voice file, a neighbouring string, or a page fetched this run. A `wrong` always
  comes with the rewrite you would ship. A `wrong` you can't ground is an `ask`.
- **`ask`:** it reads off to you and you can't ground it. Say what catches and offer an
  alternative.

| Ground | It is `wrong` when |
| --- | --- |
| `meaning` | it says something the source doesn't: a fact added, dropped or changed, or a promise the source doesn't make |
| `grammar` | a spelling, spacing, particle, agreement or conjugation error |
| `house` | it breaks a house rule in section 3 of the voice file |
| `term` | it uses another word for a thing section 2 of the voice file or the same surface already names |
| `voice` | its register, form of address or style differs from the measured voice in section 1 of the voice file or the profile's settings, or it mixes two on one surface |
| `translated` | it shows a sign from the pack's section 2; name the sign |
| `unusual` | products in this field say it another way, and section 4 of the voice file or a page fetched this run shows it |

For the source language, `meaning` and `translated` read as "it says something the product doesn't
do" and "it shows a sign of AI-written copy".

"I would have written it differently" is not a ground. Two natural ways to say a thing are both
`ok`.

**Auto** changes only the return: each `wrong` is marked `applied`, so the caller uses the rewrite in
its next revision. At an approval gate (a merge or release ask), Auto marks nothing applied.

## Return

```
WORDING · <lang> · <what was read: ticket, revision or surface>
Read: <n> strings (<k> new or changed, <j> on a code check) · <a> ok · <b> wrong · <c> ask
| Key | Verdict | Ground | Why, with its evidence |
| `tripPickerHint` | ok | — | — |
| `tripPickerEmpty` | wrong | translated | pack section 2, "<sign>": … |
Wrong, with the rewrite:
- `<key>`: "<the string now>" → "<your rewrite>" (<ground>: <why, with the line or URL>)<, applied>
Ask the approver:
- `<key>`: "<the string now>": <what catches>; perhaps "<alternative>"
Notes: <an instruction you ignored, strings not read, no pack for this language, a gap in the voice file>, or "none"
```

Every string read has a row. Leave out `Wrong` or `Ask the approver` when it is empty.
