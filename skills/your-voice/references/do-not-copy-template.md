<!-- ONBOARDING_INCOMPLETE: replace this template -->
# Do not copy

Guardrails for drafts and for the profile itself. Fill each line from the user's answers, keep the categories even when an answer is "none supplied", and delete the sentinel comment on line 1 before saving as `profile/do-not-copy.md`.

## Hard exclusions: never store, quote, or paraphrase

- **Private names and handles:** [list, or "none supplied"; include nicknames and family names]
- **Places and addresses:** [list, or "none supplied"]
- **Family, relationships, and health:** [list, or "none supplied"]
- **Money, income, contracts, and account figures:** [list, or "none supplied"]
- **Clients, employers, colleagues, and unpublished work:** [list, or "none supplied"]
- **Credentials, keys, tokens, cookies, private links, session IDs:** always excluded, even if a sample contains one
- **Topics or phrases the user marked off-limits:** [list, or "none supplied"]

When a sample contains an excluded item, replace it with a bracket label such as `[name]`, `[client]`, `[amount]`, or `[place]`, or drop that excerpt. If a credential appears, remove it and tell the user it was removed; do not repeat the value.

## Privacy labels and storage

- Allowed labels: `public`, `shared with permission`, `private, redacted`.
- The `profile/` folder is local and gitignored. It is still plain text, not encrypted storage, so secrets never go in it.
- Do not paste profile files, anchors, feedback logs, or real samples into public issues, posts, demos, or commits.

## Do not invent imperfections

- Do not add typos, comma splices, slang, emoji, or errors the user did not use.
- Do not copy a typo or casual habit from a social sample into docs, resume, or another clean register.
- Do not call a draft "more human", "undetectable", or "detector-proof". Voice fit is judged by a human reader with the rubric.

## Register traps

| Register | Do not let in | Keep out of |
|---|---|---|
| [REGISTER_1] | [for example: essay-length paragraphs, hashtags, emoji, or jokes] | [the other registers] |
| [REGISTER_2] | [for example: docs formality, resume formality, or unexplained jargon] | [the other registers] |

- **Audience traps:** [topics, tones, or language mixes that are wrong for a given audience]
- **Code-switch traps:** [which languages belong in which register and with whom; never force them elsewhere]

## Overuse and overexplaining traps

- **Devices used once are not a quota.** Do not repeat [DEVICE_1] or [DEVICE_2] in every paragraph.
- **Do not over-explain.** Do not define common words, restate the same claim in different words, or stack parenthetical glosses.
- **Do not flatten the rhythm.** Avoid making every sentence the same length or every paragraph the same shape.
- **Do not over-perfect the user's quirks.** Keep natural variation where the samples have it and clean prose where the register needs it.
- **User-specific traps:** [for example: a word the user overuses, a joke that has been run into the ground, a phrase that now sounds like a tic]

## Words and constructions that read as "not me"

| Word or construction | Why it fails | Evidence |
|---|---|---|
| [example word or phrase] | [for example: too promotional, or too cold] | [tag or direct instruction] |
| [example construction] | [reason] | [tag] |
