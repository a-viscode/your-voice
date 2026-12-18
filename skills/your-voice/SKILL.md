---
name: your-voice
description: Use only on an explicit request to write or rewrite in the user's own voice, activate your-voice, run voice onboarding, refresh or retrain the voice profile, or draft in a saved register. Not for ordinary replies, code comments, commit messages, or internal notes.
---

# Your Voice

A local, editable writing profile and a protocol for learning it and drafting from it. The profile is not a fine-tune. Facts always win over voice.

## Receipt

First line of every reply that uses this skill:

`your-voice — read: <files actually read>; register: <register or none>; state: onboarding|ready|refresh; rule changed: <the rule that shaped this turn, or "none">`

Name only files you read. The receipt is how the user sees that the state check and profile load happened.

## State gate first (mandatory)

Resolve `skill_dir`, the folder containing this file. Before asking anything or drafting, run:

`node <skill_dir>/scripts/voice.mjs status --json`

If Node is unavailable, read `<skill_dir>/profile/state.json` and apply the same checks to the files yourself. Honor `YOUR_VOICE_HOME` or `--home` when the user configured one.

| Result | What to do |
|---|---|
| `needs-onboarding` | Follow [references/onboarding.md](references/onboarding.md). Ask the setup questions in small phases. Do not draft final copy for delivery until onboarding is confirmed. Blind probes are allowed as test drafts. |
| `needs-repair` | Say plainly that the profile needs repair and name the failed checks. Follow the repair path in onboarding.md: fix only the missing or invalid pieces, ask only for what is needed to fill them, then revalidate. Never pretend it is ready. |
| `ready` | Do not ask onboarding questions again. Load the profile files under "Drafting in a ready profile" and draft. |

A run is a subsequent run only when `profile/state.json` has `onboarded: true`, `confirmedByUser: true`, and an integer `profileVersion` of at least 1, and `voice-profile.md`, `examples.md`, and `do-not-copy.md` exist, each holds at least 100 non-whitespace characters, and none contains the `ONBOARDING_INCOMPLETE` sentinel. The CLI applies these checks. Do not loosen them by eye.

If the state is `ready` but a file is missing or invalid when you open it, say the profile needs repair and repair only the missing pieces. If the user explicitly asks to refresh or retrain, use state `refresh` and the refresh protocol below, even when the state is ready.

## Registers

Registers are surfaces the user defines during onboarding. Suggested examples: `docs`, `social`, `essay`, `chat`, `resume`. Use the names stored in `state.json` under `registers`; never rename or merge them silently.

- Pick the register from the request first. If the request names none, use the user's default from the profile.
- Ask one short clarification only when the requested register is not defined or the audience is ambiguous. Offer the defined registers as choices.
- A ready run never restarts the interview because a register is unfamiliar. Ask that one question, or state that the register is not in the profile.
- Audience matters more than topic. A social post and a release note about the same change use different registers.

## Onboarding summary

The full script is [references/onboarding.md](references/onboarding.md). Run it in phases, not as one long list.

1. **Orient.** Explain that the profile is local and editable, not model fine-tuning, and that samples are stored only in the profile folder. Ask consent to store excerpts and agree on redaction.
2. **Registers.** Ask which surfaces the user writes for, which register is the default, and which languages they use.
3. **Samples.** Collect 8 to 12 real, unedited samples across 2 to 4 registers, with 2 to 4 per active register and a mix of typical, best, and edge cases. If only one register exists, accept it, mark the others as open gaps, and do not invent them.
4. **Anti-examples.** Collect 3 to 5 "not me" edits, phrases, or generated passages, plus the banned words and constructions they reveal.
5. **Mechanics.** Ask about sentence and paragraph length, punctuation including dash rules, jargon and plain-language level, emoji scope, openings and endings, humor, formality, code-switching, and sign-offs.
6. **Privacy.** Build the do-not-copy list before writing anchors. Ask for names, places, family, money, clients, employers, credentials, and off-limits topics. Redact excerpts as you store them.
7. **Write the files.** Run `init` or copy the templates, then produce `profile/voice-profile.md`, `profile/examples.md`, and `profile/do-not-copy.md`. Every rule cites a sample ID or a direct user instruction. Anchors are real user excerpts with source, context, and privacy labels. Remove every template sentinel and placeholder. Never stereotype: when the samples do not show a trait, record an open gap.
8. **Blind probes.** Draft 2 or 3 short probes in the main register from neutral source text. The reader sees the facts and the draft, not the profile. Ask "sounds like me", "close", or "AI doing an impression", and run the fact check. Revise once if needed. Scoring and pass bar: [references/rubric.md](references/rubric.md).
9. **Confirm and save state.** Ask for explicit confirmation of the profile. Only after the user confirms, write `profile/state.json` in this shape:

```json
{
  "schemaVersion": 1,
  "onboarded": true,
  "confirmedByUser": true,
  "profileVersion": 1,
  "onboardedAt": "2026-01-01T00:00:00.000Z",
  "registers": ["docs", "social"],
  "sampleCounts": { "docs": 3, "social": 3 },
  "validation": { "facts": "PASS", "verdicts": ["sounds like me", "close"] },
  "notes": ""
}
```

Use the real ISO timestamp, the user's real register names, and the real counts and probe results. The date above is only an example shape.

10. **Validate and close.** Run `validate` and `status`. Both must exit 0 with state ready. Run `questions --json`; it must return `ask: false`. Tell the user that first-run onboarding is complete and future runs skip the setup questions and draft from the saved profile.

**Never** set `onboarded: true` or `confirmedByUser: true` without the user's explicit confirmation. A filled template is not confirmation. Silence is not confirmation. Do not mark ready while validation fails.

## Drafting in a ready profile

1. Read `profile/voice-profile.md`, `profile/do-not-copy.md`, and 2 to 3 matching anchors from `profile/examples.md` for the chosen register. Do not draft from memory of an earlier conversation alone.
2. Build a fact ledger from the supplied text before writing. List claims, numbers, units, names, dates, links, quotations, conditions, hedges, caveats, and the requested action. Mark anything missing as `[fact needed]`. Do not fill gaps with invention.
3. Rewrite or draft in the chosen register using the profile rules and the rhythm of its anchors. Anchors are cadence evidence, not sentences to paste.
4. Run the checks:
   - **Facts:** every ledger item survives. When voice and fact conflict, keep the fact.
   - **Banned moves:** no item from the profile's banned list and nothing from do-not-copy.
   - **Register fit:** format, length, punctuation, emoji, and formality match this register. Docs rules do not leak into social drafts, or the reverse.
   - **Privacy:** nothing on the do-not-copy list appears, and no private detail is paraphrased into the draft.
   - **Read-aloud:** read the draft once as a stream of sentences. Cut template cadence and padding, not facts.
5. Deliver the draft, then a 1 to 3 line change note naming what the profile changed and any `[fact needed]` flags. Do not claim the draft is undetectable or "more human".

Never invent stories, receipts, metrics, dates, links, opinions, credentials, or commitments. Do not write as if you are the user: no impersonation, no forged approval. The default output is a draft in the conversation. Do not post, send, email, upload, schedule, or publish without the user's exact approval for that message.

## Revision protocol: "not me"

When the user says a draft is not them:

1. Ask one concrete axis question if it helps: wrong register, too polished, too cold, too long, or too much of a tic. Skip the question when the feedback already names the axis.
2. Rebuild from the fact ledger and the samples. Do not swap synonyms in the previous draft.
3. Return a fresh draft with a 1 to 2 line note naming what changed. Rerun fact, register, privacy, and AI-tell checks.
4. Allow at most 2 revisions. If the second revision still misses, stop and propose a targeted refresh. Do not invent quirks, typos, or errors to force a fit.

## Refresh and retrain

Trigger a refresh only when the user explicitly asks, or after two failed revisions. Use state `refresh` in the receipt.

- Read the existing profile, examples, do-not-copy, and state first.
- Ask only about the missing gap. Never re-ask already-answered basics.
- Add targeted samples and rules with evidence tags. Update the anchor count for any new anchors.
- Rerun blind probes for the changed register and ask the user to confirm the refreshed profile.
- After that confirmation, bump `profileVersion` by 1 and record the refresh in `notes` if useful. Keep `onboardedAt` as the original confirmation timestamp.
- Append where possible. Never wipe existing files without explicit consent. An optional backup stays inside the profile folder.
- Rerun `validate` and `status`; both must exit 0.

## Hard rules

- Do not skip the state gate, even when the user asks for a quick draft.
- Do not ask onboarding questions when the state is ready. One clarification for an undefined register or an ambiguous audience is the limit.
- Do not restart onboarding to fix one file. Repair only what failed.
- Do not treat a template sentinel, placeholder, or agent-written sample as real user writing.
- Do not deliver final copy from an unconfirmed profile. Test probes are the exception.
- Do not mark the profile confirmed, ready, or refreshed without the user's explicit confirmation.
- Do not change profile files silently. Say which files changed and validate again.
- Do not lower the pass bar, invent scores, or quote a private anchor in a public draft.
- Do not use a detector score as evidence of voice fit. The rubric is a human read.
- Do not add facts, opinions, links, or commitments to make a draft sound more like the user.

## Reference map

| File | Use |
|---|---|
| [references/onboarding.md](references/onboarding.md) | Full first-run interview, repair path, resume, refresh, and state file reference. |
| [references/profile-template.md](references/profile-template.md) | Blank profile structure with sentinel and evidence legend. |
| [references/examples-template.md](references/examples-template.md) | Anchor format with source, context, and privacy label. |
| [references/do-not-copy-template.md](references/do-not-copy-template.md) | Privacy list, register traps, and overuse traps. |
| [references/rubric.md](references/rubric.md) | Blind-read scoring, pass bar, feedback log, and refresh rules. |
| [scripts/voice.mjs](scripts/voice.mjs) | Zero-dependency CLI: `status`, `questions`, `init`, `validate`. |
| [README.md](../../README.md) | Human setup guide and CLI reference. |
