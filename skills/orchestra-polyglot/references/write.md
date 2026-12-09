# Write

Write interface copy in each language the profile lists, in the project's voice, and return it for
the caller to place.

## Input

The caller gives the copy to write: each string's key or role (title, body, button, error), where
it sits, what it must say, and the source-language text if one exists. Ask for anything missing
that would change the words, such as what happens after a button is pressed.

## Each run

1. Read each language's pack and voice file (see [SKILL.md](../SKILL.md#what-it-reads)).
2. Write the source language first, unless the caller gave it. Then write each target language
   from the meaning, not from the source sentence's structure.
3. Use settled terms from section 2 of the voice file exactly. Where a surface already names a
   thing, use the same word.
4. Check each string against the pack's signs of machine-translated or AI-written copy before you
   return it.
5. When a string needs a choice the settings don't make (a new term, two plausible wordings, a
   register the voice file doesn't cover):
   - **Ask:** list it as a question with your recommendation, and leave the string marked as
     pending.
   - **Auto:** take the most common choice in the project's strings, or the pack's default, and
     list the pick.
   A new settled term is always a question, in both modes.

## Return

```
COPY · <surface> · <languages>
| Key | <source lang> | <lang> | <lang> |
| `deleteTripTitle` | Delete this trip? | 이 여행을 삭제할까요? | Supprimer ce voyage ? |
Picked (Auto): <key>, <lang>: "<choice>" over "<alternative>" (<why>)
Questions: <key>, <lang>: <the choice>; recommended "<wording>"
New terms proposed: <source term> → <lang> "<term>"
Notes: <a gap in a pack or voice file>, or "none"
```

Leave out an empty line. Never place the copy yourself.
