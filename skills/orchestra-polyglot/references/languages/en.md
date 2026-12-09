# English (en)

The English pack for `orchestra-polyglot`. A project's voice file overrules it. English is often
the source language, so a Read on English copy looks for AI-written copy and drift from the
product's voice more than for translation errors.

## 1. Voice choices

Set up asks these in order. `measure.mjs --patterns en` counts the figures named.

| Choice | Options | Recommended | Measured by |
| --- | --- | --- | --- |
| Spelling | US (color, organize) · UK (colour, organise) · Canadian · Australian | The main market; US when unsure | US against UK spellings |
| Capitalization | sentence case · Title Case for titles and buttons | Sentence case everywhere | Short labels in Title Case against sentence case |
| Contractions | yes (you'll, can't) · no (you will, cannot) | Yes, except in legal text and warnings where "do not" carries weight | Contractions against their expanded forms |
| Who speaks | "we" (the company) · the product's name · impersonal | Impersonal or the product's name; "we" only for a real human team action | Counts of we, our, us |
| Addressing the user | "you" · "your" possessives in labels ("Your trips") · none | "you" in sentences; no "your" or "my" in labels | Counts of your/my in short labels |
| Serial comma | yes · no | Yes | Lists of three with and without the comma before "and" |
| Exclamation marks | none · for real celebrations only | For real celebrations only, at most one per screen | Count of `!` |
| Dashes | em dash · en dash with spaces · none in UI copy | Few: prefer a period or a comma in interface copy | Count of em dashes |
| Tone | plain · warm · playful | Plain, with warmth in empty states and success moments | Model-judged |
| Numbers | numerals always · words for zero to nine | Numerals always in interface copy | Model-judged |

## 2. Signs of AI-written or machine-translated copy

| Sign | Bad | Why it reads wrong | Natural |
| --- | --- | --- | --- |
| Hype verbs | Unlock the power of your data | Marketing filler; says nothing the user can do | See where your money went |
| Inflated adjectives | A seamless, effortless, robust experience | Words that claim quality instead of showing it | (cut, or say the concrete thing) |
| "Elevate", "delve", "empower", "leverage", "harness" | Elevate your budgeting | Signature words of model-written copy | Budget by category |
| Em-dash asides everywhere | Your plan — built for you — in one place. | A rhythm models overuse; reads generated | Your plan, in one place. |
| Rule of three by reflex | Fast, simple, and secure. | A triad that fills space instead of informing | Your bank login never reaches us. |
| "Not X, but Y" framing | It's not just a budget — it's a plan. | A stock contrast that adds drama, not meaning | Plan each month before it starts. |
| Restating the obvious | Tap the button below to continue to the next step. | Over-explaining what the interface already shows | Continue |
| "Successfully" | Your changes were saved successfully. | Padding; "saved" already says it worked | Changes saved |
| Apologetic or robotic errors | Oops! Something went wrong. Please try again later. | Says nothing about what failed or what to do | Couldn't load your trips. Check your connection and try again. |
| Passive hiding the actor | Your data has been deleted. | Unclear who acted; less direct | We deleted your data. / Data deleted |
| Title Case in sentence-case products | Connect Your Bank | Inconsistent capitalization | Connect a bank |
| Possessive labels | My Trips / Your Settings | Labels don't need owners; the user knows whose app it is | Trips / Settings |
| Emoji as decoration | 🚀 You're all set! 🎉 | Decoration a model adds by default | You're all set |
| Exclamation stacks | Great job! You did it! | Shouting; cheapens real success moments | Budget set for March |
| Non-native calques (when English is a target) | Please to confirm your account | Grammar carried over from the source language | Confirm your account |

## 3. What the style guides state

The major English style guides agree on the following. Fetch a guide before quoting it.

- Use sentence case for titles, headings, buttons and menu items (Google, Microsoft, Material).
- Address the user as "you"; avoid "we" except where the company itself acts (Google, Microsoft).
- Use contractions for a friendly, natural tone (Google, Microsoft).
- Write in the active voice and present tense (Google, Microsoft, Apple).
- Lead with what the user can do. Put the goal before the instruction ("To delete a trip, open
  it and…").
- Error messages say what happened and what to do next, without blaming the user and without
  "Oops" (Google, Microsoft, Material).
- Use the serial comma (Google, Microsoft, Apple).
- Use numerals in interface copy (Google, Microsoft).
- Avoid "please" in instructions, except when the user is asked to do something inconvenient
  or the product is at fault (Microsoft).
- Don't use "click here" or "tap here" as link text; name the destination (Google, Microsoft).

## 4. Sources

| URL | What it covers |
| --- | --- |
| https://developers.google.com/style | Google developer documentation style guide: voice, capitalization, contractions, errors |
| https://learn.microsoft.com/en-us/style-guide/welcome/ | Microsoft Writing Style Guide: voice, "please", errors, bias-free language |
| https://support.apple.com/guide/applestyleguide/welcome/web | Apple Style Guide: terms, capitalization |
| https://m3.material.io/foundations/content-design/style-guide/ux-writing-best-practices | Material Design UX writing: concise copy, buttons, errors |

These guides were not fetched to write this pack: confirm a rule on its page before citing it in
a review.
