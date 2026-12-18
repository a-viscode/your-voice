# Your Voice: onboarding protocol

Read this file when `status` reports `needs-onboarding` or `needs-repair`, or when the user asks to refresh or retrain. The agent runs the interview. The user supplies answers and writing. Ask 2 to 4 related questions per phase, wait for the answers, then continue.

## 0. State check and the rule that follows it

Resolve `skill_dir` and run `node <skill_dir>/scripts/voice.mjs status --json`.

| State | Action |
|---|---|
| `needs-onboarding` | Run the first-run phases below. Do not deliver final copy yet. Blind probes are allowed as test drafts. |
| `needs-repair` | Read the reasons and follow "Repair path". Ask only for the missing pieces. |
| `ready` | Onboarding is finished. Do not ask the onboarding questions. Load the profile and draft. |

A later run is confirmed only when `state.json` has `onboarded: true`, `confirmedByUser: true`, and an integer `profileVersion` of at least 1, and the three required profile files pass validation. `questions` prints a skip line when that is true. Never work around that skip.

Node is required for the CLI. If it is unavailable, read `profile/state.json` and validate by hand: required state fields, all three required files present with at least 100 non-whitespace characters each, and no `ONBOARDING_INCOMPLETE` sentinel.

## 1. Orient and get consent

Say this in your own words before asking for writing. Keep it short.

- The profile is a local set of plain Markdown files. It is not model fine-tuning, and nothing is sent to a model provider by the CLI.
- Samples go into the profile folder, which is gitignored. The user can decline any question, redact names, or share short excerpts instead of full pieces.
- The stored profile is plain text. It is not encrypted, so credentials and secrets must stay out.
- Drafts are drafts. Nothing gets posted or sent without the user's exact approval.

Ask: "May I store redacted excerpts from your writing in the local profile folder?"

## 2. Phase A: registers, surfaces, default, and languages

Ask:

1. Which writing surfaces do you want drafts for? Suggested names are `docs`, `social`, `essay`, `chat`, and `resume`. Choose 2 to 4 active registers, or name another set that fits your work.
2. Which register is the default when a request names no surface?
3. Which languages or code-switches do you use in each register, and who is the usual audience?
4. Is any register or topic off-limits for drafting?

Record register names exactly as the user gives them. If the user picks one register only, accept it. Mark the missing surfaces as gaps. Do not invent registers to fill a quota. Registers are surfaces, not personality masks: `docs` and `social` can share traits, but each has its own rules.

## 3. Phase B: sample collection

Ask for 8 to 12 real pieces the user wrote, across the 2 to 4 active registers. Aim for 2 to 4 pieces per register. Mix typical work, work the user considers best, and edge cases such as a short post or a formal note. Unedited originals are better than polished copies.

Rules for collecting:

- Use only writing the user supplied or approved. Do not scrape public posts or private messages on your own.
- Label every piece with a stable ID, for example `docs-01`, `social-02`. Keep the ID to register, context, privacy label, and anchor mapping in `examples.md`.
- If a piece is private, store a redacted excerpt, not the whole text. Replace names with `[name]`, clients with `[client]`, amounts with `[amount]`, and delete credentials and private links.
- Treat generated text as an anti-example, never as a voice sample.
- If the user supplies fewer than 8 samples, or fewer than 2 for a register, accept what exists, write the real count in `sampleCounts`, and list the gap under open gaps. Never pad with generated writing.
- If the user has only one register, accept it. Write that register into the profile and state, and note that other surfaces are not trained.

## 4. Phase C: anti-examples and AI tells

Ask for 3 to 5 "not me" items. Useful forms are a phrase the user would never use, an edit that made their text sound wrong, or a generated passage that reads like an AI impression. For each, ask what is wrong with it: too polished, too long, wrong register, fake enthusiasm, a banned dash, a stock transition, or something else.

Then ask for banned words and constructions. Record them with the user's own examples. Distinguish a user-specific ban from a generic AI tell the user merely dislikes. Short redacted "not me" snippets may be stored in `do-not-copy.md`; do not store a sensitive full passage.

## 5. Phase D: mechanics

Ask about the following, one group at a time. Record only what the user states or what the samples clearly show.

| Area | Questions to ask |
|---|---|
| Sentence and paragraph length | Short or long sentences? How many sentences per paragraph? How short can a paragraph get? |
| Punctuation and dashes | What punctuation is normal? Are em dashes, spaced hyphens, semicolons, or heavy parentheses banned as connectors? Are compound hyphens fine? |
| Lists and headings | When are bullets or headings right? How dense can a list get? |
| Jargon and plain language | Which terms are fine for the audience, and which need a plain gloss? How much explanation is too much? |
| Emoji and symbols | Allowed in which registers? How many, and where? Never in docs or formal copy? |
| Openings and endings | How do pieces usually start and stop? Any sign-off, hashtag, or call to action? |
| Humor and formality | Dry, playful, self-deprecating, formal? What is out of character? |
| Pronouns and stance | First person allowed? Opinions stated directly or hedged? |
| Language and code-switching | Which languages mix, in which registers, with which audiences? |
| Numbers and units | Ranges, units, rounding, currency style if relevant. |

When the user has no rule for an area, write it under open gaps. Do not turn a preference into a hard ban without evidence.

## 6. Phase E: privacy and do-not-copy list

Before writing anchors, ask:

1. Which names, handles, places, family members, relationships, or health details must never appear?
2. Which money, income, contract, or account details are off-limits?
3. Which clients, employers, colleagues, or unpublished projects must stay out?
4. Which credentials, private links, topics, or phrases are forbidden even in a redacted form?

Write the answers into `do-not-copy.md`. Store categories rather than values when the user prefers. Credentials always stay out, even if a sample contained one. Show the user the redaction you applied to each stored sample.

## 7. Phase F: build the profile files

Scaffold with `node <skill_dir>/scripts/voice.mjs init`, or copy the templates from `references/` by hand. `init` writes only missing files; it never overwrites existing ones. Then write three files.

**`profile/voice-profile.md`**, from [profile-template.md](profile-template.md):

- Metadata, version, active registers, and the evidence legend.
- Per-register traits. Each rule gets an evidence tag: a sample ID such as `[docs-01]`, or `[direct YYYY-MM-DD]` for an explicit instruction. A trait seen once is marked weak. Contradicting samples are noted, not averaged away.
- Banned moves with register scope and evidence tags.
- Sample index by ID with context, privacy label, and the anchor it feeds.
- Open gaps where evidence is thin or absent.

**`profile/examples.md`**, from [examples-template.md](examples-template.md):

- 2 to 3 anchors per active register. Each anchor is a real excerpt the user supplied, with source ID, context, and privacy label.
- Redact private details before saving. Keep anchors short enough to show cadence, not whole documents.
- If a register has fewer than 2 usable anchors, keep what exists and mark the rest `[gap]`. Never fill the slot with agent-written text.

**`profile/do-not-copy.md`**, from [do-not-copy-template.md](do-not-copy-template.md):

- Hard exclusions from Phase E.
- The rule against invented typos or quirks.
- Register traps: what must not bleed from one register into another.
- Overuse and overexplaining traps, including devices the user uses only once in a while.

Remove every `ONBOARDING_INCOMPLETE` sentinel and every bracketed placeholder. Each file must hold at least 100 non-whitespace characters after editing. Do not stereotype the user or a group. Write what these samples show.

`profile/state.json` stays at `onboarded: false` and `confirmedByUser: false` through this phase. If you want resume support, update `progress.phase` and `progress.completed` in the state file after each finished phase.

## 8. Phase G: blind validation

Run 2 or 3 short probes in the user's main register before asking for confirmation. Use [rubric.md](rubric.md).

1. Pick neutral source text: a short fact sheet from the user, or a plain note that carries no voice cues. Do not invent personal facts to test the voice.
2. Draft 60 to 150 words per probe from that source using the profile and its anchors.
3. Show the reader the fact list and the draft only. Hide the profile, the prompt, and this protocol. A second reader is better than the drafter when one is available.
4. Ask for the verdict first: "sounds like me", "close", or "AI doing an impression". Then ask for the four 1 to 5 scores if the reader is willing to score. Ask for one concrete reason for any score below 4.
5. Run the fact check yourself: numbers, names, dates, links, quotations, hedges, and caveats must all survive.
6. Revise once if the verdict is "close" or "AI doing an impression", if any scale is 2 or lower, or if facts fail. Rescore the revision. If it still fails, record the gap and stop. Do not loop, and never call a failed probe a pass.

Record the real result in `state.json` under `validation`, for example `{ "register": "docs", "probes": 2, "facts": "PASS", "verdicts": ["sounds like me", "close"], "scores": [[4, 4, 5, 4], [3, 4, 4, 3]], "rubricMean": 3.9 }`. The pass bar is in the rubric. A failed probe does not block saving when the user explicitly confirms the profile and the failure is recorded honestly. Never describe that profile as passing.

## 9. Phase H: explicit confirmation and state file

Show the user a short summary: the files written, active registers, sample counts, probe verdicts, and open gaps. Ask directly: "Do you confirm this profile is yours and should be used for future drafts?"

Only after an explicit yes, write `profile/state.json`:

```json
{
  "schemaVersion": 1,
  "onboarded": true,
  "confirmedByUser": true,
  "profileVersion": 1,
  "onboardedAt": "2026-01-01T00:00:00.000Z",
  "registers": ["docs", "social"],
  "sampleCounts": { "docs": 3, "social": 3 },
  "validation": {
    "register": "docs",
    "probes": 2,
    "facts": "PASS",
    "verdicts": ["sounds like me", "close"],
    "rubricMean": 4.0
  },
  "notes": ""
}
```

Use the real UTC timestamp in ISO 8601 form for `onboardedAt`, the real register names, and the real counts and results. The date and values above show the shape only. Then run:

```text
node <skill_dir>/scripts/voice.mjs validate
node <skill_dir>/scripts/voice.mjs status --json
node <skill_dir>/scripts/voice.mjs questions --json
```

`validate` and `status` must exit 0 with state `ready`. `questions --json` must return `{"ask":false,"state":"ready"}`. If any check fails, fix the named file or field and rerun. Do not hand-edit your way around a failure.

Then tell the user: "First-run onboarding is complete. Future runs skip the onboarding questions and draft from your saved profile." Mention how to refresh.

## 10. Phase I: future runs

On later runs the agent runs `status`, sees `ready`, and asks no onboarding questions. It loads `voice-profile.md`, `do-not-copy.md`, and 2 to 3 matching anchors from `examples.md`, picks the register, and drafts.

At most one short clarification is allowed in a ready run: the requested register is not defined, or the audience is ambiguous. The agent never restarts the interview for a familiar request. If a required file is missing or invalid, the state becomes `needs-repair` and only the missing piece gets repaired.

## Resume mid-onboarding

Incomplete onboarding keeps `onboarded: false`, `confirmedByUser: false`, and `profileVersion: 0`. Use the optional `progress` object to track where the session stopped:

```json
{
  "phase": "samples",
  "completed": ["orient", "registers"]
}
```

When the user returns, run `status`. If it reports `needs-onboarding`, read the existing profile files and `state.progress`, then summarize what is already collected. Continue at the first unfinished phase. Do not re-ask answered questions. Preserve any partial files the user already filled. Confirmation and the ready state happen only at the end, through Phase H.

## Repair path

`needs-repair` means a state file exists but is unreadable or inconsistent, or it claims onboarding while a field or required file fails.

1. Read the reasons from `status`.
2. If a required file is missing, run `init` to recreate only the missing templates. Existing files are skipped. Replace the sentinel with real content using Phase F and ask only for what is missing. If you lack the original samples, ask for new ones for that register and mark the gap.
3. If `state.json` is corrupt or inconsistent, reconstruct it from the existing profile files and the conversation. Ask the user only for fields you cannot recover. If you must rebuild the confirmation, ask for explicit confirmation again before setting `confirmedByUser: true`.
4. Rerun `validate` and `status` until both exit 0. While they fail, keep telling the user the profile needs repair.

Never downgrade a repair to a full interview. Never mark the profile ready to silence a failure.

## Refresh and retrain protocol

Triggers: the user explicitly asks to refresh or retrain, or two "not me" revisions in a row miss. A normal ready run is not a trigger.

1. Read the current profile, examples, do-not-copy, and state. Pick the affected register and trait.
2. Ask only gap questions. For a failed revision, ask one concrete axis question, such as: "What is closest and what is off: rhythm, length, formality, or word choice?" Do not re-ask registers, languages, privacy basics, or mechanics the profile already records.
3. Collect 1 to 3 new anchors for the gap and any direct rules the user gives. Append them with evidence tags and update `sampleCounts` and open gaps. Update `do-not-copy.md` if a new privacy rule appears.
4. Rerun blind probes for the affected register with the rubric. Give the user the facts and drafts only. Record the feedback.
5. Ask the user to confirm the refreshed profile. If they decline, keep the confirmed profile and state unchanged. If they confirm, bump `profileVersion` by 1, keep `onboardedAt` as the original timestamp, add the refresh date to `notes`, and rerun `validate` and `status`.
6. Preserve history when useful: with consent, copy the previous files into `profile/history/v<old version>/` before changing them. Never delete or wipe the existing profile without explicit consent.

An explicit refresh request is not a reason to re-ask already-answered basics. It is a reason to read the profile and ask only about the gap.

## State file reference

| Field | Type | Meaning |
|---|---|---|
| `schemaVersion` | `1` | State format version. The CLI accepts only `1`. |
| `onboarded` | boolean | `true` only after the whole first run, including explicit confirmation. |
| `confirmedByUser` | boolean | `true` only after the user explicitly confirms the profile or a refreshed profile. |
| `profileVersion` | integer | `0` while incomplete, at least `1` when ready. Bumped after a confirmed refresh. |
| `onboardedAt` | string | Non-empty ISO timestamp of the first confirmation. |
| `registers` | array of strings | Active register names. Non-empty when ready. |
| `sampleCounts` | object | Number of stored samples per register. Informational; the CLI does not validate it. |
| `validation` | object | Real probe outcomes, pass or fail. The CLI does not validate its contents. |
| `progress` | object | Optional while incomplete: current phase and completed phases. |
| `notes` | string | Optional refresh dates, repair notes, or context. |

The template for this file is [state-template.json](state-template.json). The CLI checks state fields and required profile files only. It does not judge whether the profile is good. That is the job of the rubric, the user, and the agent.
