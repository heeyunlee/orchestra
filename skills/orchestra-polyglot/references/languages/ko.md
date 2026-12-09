# Korean (ko)

The Korean pack for `orchestra-polyglot`. A project's voice file overrules it.

## 1. Voice choices

Set up asks these in order. `measure.mjs --patterns ko` counts the figures named.

| Choice | Options | Recommended | Measured by |
| --- | --- | --- | --- |
| Speech level | 해요체 everywhere · 해요체 with 합쇼체 for legal and notices · 합쇼체 everywhere | 해요체 everywhere; 합쇼체 only in legal text | Sentence endings in 해요체 and 합쇼체, and strings that mix both |
| Requests | 해 주세요 · 하세요 · 십시오 | 해 주세요 for asking the user to act; 하세요 for advice | Counts of 주세요, 하세요 and 십시오 |
| Spacing of 주세요 | 해 주세요 (standard) · 해주세요 | 해 주세요 | Counts with and without the space |
| Addressing the user | omit "you" · 고객님 · 회원님 · name | Omit; never 당신 or 귀하 | Counts of 당신, 귀하, 고객님 |
| Honorific depth | casual honorifics (할까요?, 있어요) · deep honorifics (하시겠어요?, 계세요) | Casual: no ~시겠어요, ~께, 계시다 | Counts of 시겠어요, 께서, 계시, 시나요 |
| Confirm questions | ~할까요? · ~하시겠어요? · ~하시겠습니까? | ~할까요? | Question endings |
| Button labels | noun (삭제) · ~하기 (삭제하기) · verb (삭제해요) | Noun for actions on a screen; ~하기 for a single main call to action | Model-judged from short labels; the script cannot tell a noun |
| Dialog dismiss button | 닫기 · 취소 | 닫기 when nothing is being undone; 취소 only to cancel an action in progress | Counts of 취소 and 닫기 labels |
| Loanwords | the word Korean apps use (거래, 카테고리, 알림) · pure Korean · English | The word Korean apps in the field use | Model-judged |

## 2. Signs of machine-translated or AI-written copy

| # | Sign | Bad | Why it reads wrong | Natural |
| --- | --- | --- | --- | --- |
| 1 | 당신 for "you" | 당신의 지출을 분석했어요 | Korean UI drops "you". 당신 sounds intimate or confrontational. Microsoft's guide says omit pronouns | 지출을 분석했어요 |
| 2 | Possessive "your/our" | 귀하의 계정 / 우리의 팀이 확인했어요 | English possessives copied over. Korean leaves out whatever context makes clear | 계정 / 팀이 확인했어요 |
| 3 | Double passive | 데이터가 삭제되어집니다 | 되어지다 is a double passive. Toss prefers active sentences: 됐어요 → 했어요 | 데이터를 삭제했어요 |
| 4 | ~에 대한 calque | 이 결제에 대한 메모 설정 | "about/for" carried over as a noun modifier (Microsoft: "이 앱에 대한 사용 권한 설정" → "이 앱의 …") | 이 결제의 메모 |
| 5 | Stacked honorifics | 확인하시겠어요? / 계시다 / 여쭤볼게요 | Toss bans ~시겠어요, ~께, 계시다 and 여쭈다 as excessive | 확인할까요? / 있다 / 물어볼게요 |
| 6 | ~하실 수 있습니다 in a 해요체 product | 언제든지 삭제하실 수 있습니다 | A 합쇼체 ability phrase dropped into 해요체 copy | 언제든 지울 수 있어요 |
| 7 | 성공적으로 | 성공적으로 저장되었습니다 | Calque of "successfully". Korean apps report what happened | 저장했어요 |
| 8 | Plural 들 on things | 모든 거래들을 가져왔어요 | Korean doesn't mark plurals, so 들 on objects reads translated (Microsoft 4.1.8) | 거래를 모두 가져왔어요 |
| 9 | English word order or a nominal stack | 새로 고침 수행에 실패했습니다 | Noun + 수행/제공 wrappers. Microsoft prefers "새로 고치지 못했습니다" | 새로 고치지 못했어요 |
| 10 | Noun + noun titles | 예산 초과 알림 설정 변경 | Toss says don't write {명사}+{명사}; unpack the 한자어 into a verb | 예산을 넘으면 알려 드릴게요 |
| 11 | Dashes and colons copied from English | 결제 확인 — 금액: 12,000원 | An em dash for an aside is an English device. Korean uses a comma, a new sentence or a line break | 결제를 확인했어요. 12,000원이에요 |
| 12 | "Tap" literally | 탭해서 다시 연결하세요 | Korean apps say 눌러 or name the button. 탭 also means "a tab" | 눌러서 다시 연결해 주세요 |
| 13 | Mixed levels on one screen | 연결되지 않았어요. 나머지는 정상 작동합니다. | 해요체 and 합쇼체 side by side read as two writers or a machine | 연결되지 않았어요. 나머지는 그대로 쓸 수 있어요. |
| 14 | 원하십니까 / 원하시나요 for "want" | 계속하기를 원하십니까? | A literal "Do you want to" (Microsoft's frequent-errors list) | 계속할까요? |
| 15 | Possession for existence | 필요한 권한을 가지고 있지 않을 수 있어요 | "have" carried over. Microsoft prefers existence forms ("권한이 없을 수 있습니다") | 권한이 없을 수 있어요 |
| 16 | Forced loanword or forced pure Korean | 트랜잭션 / 셈자리 | Use the word Korean apps in the field use | 거래 / 카테고리 |
| 17 | Untranslated or half-translated | in {n} days / 30 days 후 | English left in a Korean string | {n}일 후 |
| 18 | Over-explaining, English rhythm | 필터 없이 전부 — 그게 핵심이에요. | An English punchline ("that's the point") in Korean. Toss says pull out the weeds | 필터 없이 전부 드려요. |
| 19 | 취소 on a dialog's dismiss button | [취소] [삭제] for "close this sheet" | Users can read 취소 as cancelling their work, so Toss uses 닫기 | [닫기] [삭제] |

## 3. What the style guides state

- **Toss: everything in 해요체, in every context.** "제품 안의 모든 문구는 '해요체'로 써요."
- **Toss: write active sentences.** `됐어요` → `했어요`. The passive is allowed for a service ending
  or expiring, for consequences of the user's action (연체, 해지, 적용), and to reassure the user
  (information-collection notices).
- **Toss: write positively.** "안 돼요, 없어요 (X) → ~하면 할 수 있어요 (O)". Negatives are allowed
  when a policy blocks the service or a feature, with the reason given.
- **Toss: casual honorifics.** Don't use `~시겠어요?`, `시나요?` or `~께`. Write 계시다 → 있다,
  여쭈다 → 확인하다/묻다, 께 → 에게. 시나요/셨나요 are allowed when guessing the user's situation or
  asking a favour, such as in a survey.
- **Toss: no {명사}+{명사} stacks.** Unpack 한자어 nouns into verbs, or at least into "{명사}가
  {명사}해서".
- **Toss: a dialog's left button is 닫기.** For two buttons, "닫기" or "다음에". A single call to
  action ends in "~하기". A screen transition says "확인" or "다음".
- **Toss: a button predicts the next screen.** Don't repeat the screen's pitch on the button.
- **Toss's eight principles:** a predictable hint · cut the weeds ("의미 없는 단어를 모두
  제거했는가?", such as 혹시, 앞으로) · remove empty sentences · focus on the key message · easy to
  say (avoid 한자어, 문어체, long sentences) · suggest, don't force · universal words · find the hidden
  emotion.
- **Toss errors:** an error message guides the user to the next screen. Use 해요체 even when the
  product is at fault. Similar errors get identical wording.
- **Microsoft: ~세요, not ~십시오.** The exception is licence and legal text.
- **Microsoft: avoid stiff 한자어.** Don't wrap verbal nouns in 수행, 실행 or 제공.
- **Microsoft: omit "you/your/my/it" when meaning survives.** 들 is optional and often omitted.
- **Microsoft: turn possession into existence** ("가지고 있지 않을 수 있습니다" → "권한이 없을 수
  있습니다"), and English modifiers into verbs.
- **Microsoft: punctuation and progress.** End a sentence with a period whatever the English used.
  Write progress as "~하는 중…". Copy should look and feel as if it were written in Korean.
- **Microsoft's reference dictionary is 표준국어대사전** (국립국어원).

## 4. Sources

| URL | What it covers |
| --- | --- |
| https://developers-apps-in-toss.toss.im/design/consumer-ux-guide.md | Toss UI/UX guide, UX writing section |
| https://toss.tech/article/8-writing-principles-of-toss | Toss's eight writing principles |
| https://toss.tech/article/introducing-toss-error-message-system | Toss error tone and consistency |
| https://toss.im/tossfeed/article/uxwriter-interview | Toss button rules, cutting the weeds |
| https://download.microsoft.com/download/5/b/6/5b62389f-4e3b-4c77-bc18-94efba2fa7bb/kor-kor-StyleGuide.pdf | Microsoft Korean localization style guide, §2.1 and §4.1.7–4.1.12 |

The double-passive rule (되어지다 → 되다) is standard 국립국어원 guidance, but no official page was
fetched for it: treat it as model knowledge and fetch a source before citing it.
