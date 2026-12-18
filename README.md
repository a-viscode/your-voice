# Your Voice

Your Voice is an agent skill that learns how you write, in registers, and stops asking once your profile is saved. The first run interviews you in small phases, collects real samples and anti-examples, and writes a local profile. Later runs read that profile and draft.

It is not model fine-tuning. Nothing trains a model or leaves your machine. The skill is a local, editable profile, a small set of real anchors, guardrails, an onboarding protocol, and a state file that your agent reads when it drafts. Building the profile is the part this README calls training.

Facts always win over voice. A draft that sounds right but changes a number, link, name, or caveat is a failed draft. Output is a draft in the conversation. Nothing is sent anywhere without your exact approval for that message.

## What it is and what it is not

- **It is a profile and a protocol.** The pieces live in your agent's skill folder: the skill instructions, the onboarding protocol, three profile files, a blind-read rubric, and a zero-dependency CLI.
- **It is not a fine-tune.** No weights change. The profile is plain Markdown you can read, edit, version, and delete.
- **It is not a fact generator.** Supplied facts, numbers, links, and caveats are copied through the voice layer. Missing facts stay marked as `[fact needed]` instead of being invented.
- **It is not an impersonation tool.** The skill drafts in your register for you. It does not claim to be you, forge approval, or write for someone else without their samples and consent.
- **It does not send.** Posting, emailing, uploading, and scheduling need your exact approval for the exact message.

## First run and later runs

| Situation | State | What the agent does |
|---|---|---|
| Fresh profile, or onboarding not confirmed | `needs-onboarding` | Asks setup questions in small phases, collects samples and anti-examples, runs blind probes, and waits for your explicit confirmation. |
| A state file exists but is unreadable or inconsistent, or it claims onboarding while a field or file fails | `needs-repair` | Reports what failed and asks only for the missing pieces. It never pretends the profile is ready. |
| Saved profile passes validation | `ready` | Loads the profile, picks a register, and drafts directly. It asks no onboarding questions. |

First run: fresh state, then the agent asks about registers, samples, and anti-examples. It builds the profile, runs blind probes, and waits for your confirmation. After confirmation it writes the profile files and a ready state.

Later run: the state is `ready`, so the onboarding questions are skipped. The agent loads the profile, picks the register, and drafts. The `questions` command returns only a skip line.

A run counts as a later run when `profile/state.json` has `onboarded: true`, `confirmedByUser: true`, and `profileVersion` of at least 1, and all three required files pass validation.

In a ready run the agent asks at most one short clarification: when the requested register is not defined, or the audience is ambiguous. It does not force a new interview. It refreshes the profile only when you explicitly ask, or after two "not me" revisions still miss.

## Setup

1. Copy the skill folder or load the skill file. Copy `skills/your-voice/` into your agent's skills directory, or load [SKILL.md](skills/your-voice/SKILL.md) directly. Keep `references/` and `scripts/` beside it. The CLI needs Node 18 or newer and no packages.
2. Check the starting state. Run `node skills/your-voice/scripts/voice.mjs status`. A fresh install prints `state: needs-onboarding` and exits with code 2. That exit code is expected before onboarding.
3. Ask for onboarding. Send a prompt like "Use your-voice to learn my voice". The agent then collects:
   - 8 to 12 real samples across 2 to 4 registers, unedited where possible, with 2 to 4 samples per active register and a mix of typical, best, and edge cases.
   - 3 to 5 anti-examples or AI tells: edits, phrases, or generated drafts that sound like "not me".
   - Mechanics rules for sentence and paragraph length, punctuation including dashes, jargon and plain-language level, emoji scope, openings and endings, and language or code-switching.
   - A privacy do-not-copy list of names, places, clients, family details, money details, credentials, and topics that must stay out of the profile and out of drafts.
   Before collecting, the agent explains that the profile is local and editable, not a fine-tune, and how private excerpts will be redacted. It can run `node skills/your-voice/scripts/voice.mjs init` to copy the templates into the profile folder.
4. Build the profile files from your answers. The agent writes `profile/voice-profile.md`, `profile/examples.md`, and `profile/do-not-copy.md`, starting from the templates in `skills/your-voice/references/`. Every trait cites a sample ID or a direct instruction. Anchors are real excerpts you supplied, not drafts the agent wrote. All template sentinels are removed.
5. Run blind probes. The agent drafts 2 or 3 short probes in your main register from neutral source text. You score each one as "sounds like me", "close", or "AI doing an impression", and the agent checks that facts survived. A probe is a test draft, not final copy. The scoring and pass bar are in [rubric.md](skills/your-voice/references/rubric.md).
6. Confirm and save state. After you explicitly confirm that the profile is yours, the agent writes `profile/state.json` with `onboarded: true`, `confirmedByUser: true`, and `profileVersion: 1`. It then runs `validate` and `status`; both should exit with code 0. The agent may not set these values without your explicit confirmation.
7. Use it on later runs. Send a request like "Use your-voice to rewrite this release note in my docs register". The agent runs `status`, sees `ready`, asks no onboarding questions, loads the profile, and drafts. `questions` prints only `already onboarded; skip onboarding questions`.
8. Refresh or retrain when your writing changes. Say "refresh my voice profile" or "retrain your-voice". The agent reads the existing profile and asks only about the gap. It appends new samples and rules, bumps `profileVersion`, and revalidates. It does not wipe existing files without your consent.

The full question script, repair path, resume path, and refresh protocol live in [onboarding.md](skills/your-voice/references/onboarding.md).

## How to make sure the data is implemented correctly

- **Evidence tags on every rule.** Each trait in `voice-profile.md` cites a sample ID from `examples.md` or an explicit user instruction. A rule with no source is marked as a gap or removed.
- **Coverage for every active register.** Every name in `state.json` under `registers` has its own traits and 2 to 3 anchors. Thin coverage is labeled thin instead of padded with generated text.
- **Anti-examples are recorded.** The profile names the banned moves and the "not me" edits, not only the positive traits.
- **Privacy is redacted before storage.** Check `examples.md` and `voice-profile.md` against `do-not-copy.md`. Remove names, places, clients, family and money details, credentials, and private links.
- **Blind read.** The reader gets the fact list and the draft, not the profile or the prompt. A pass needs facts preserved, a mean score of at least 4.0, no scale at or below 2, and a verdict other than "AI doing an impression".
- **Fact gate first.** Compare every number, date, name, link, quotation, hedge, and caveat with the source before judging style. A fact failure overrides every style score.
- **State validation.** `validate` exits 0 only when the state fields pass and all three files exist, hold at least 100 non-whitespace characters, and contain no `ONBOARDING_INCOMPLETE` sentinel.
- **Drift and refresh protocol.** After two "not me" revisions, stop and refresh only the missing gap. Record the new samples, bump `profileVersion` after confirmation, and revalidate. Do not re-ask answered basics.
- **No template sentinels.** A file that still contains `ONBOARDING_INCOMPLETE` is a template, not a profile, and fails validation.
- **No confirmation, no ready state.** `onboarded: true` and `confirmedByUser: true` are written only after the user explicitly confirms.

## CLI

Run `node skills/your-voice/scripts/voice.mjs <command> [--json] [--home <dir>]`.

The CLI is zero-dependency Node ESM for Node 18 or newer. It makes no network calls. The profile directory is `--home <dir>` when given, else `YOUR_VOICE_HOME`, else `skills/your-voice/profile`.

| Command | What it does | Exit codes |
|---|---|---|
| `status` | Reports `ready`, `needs-onboarding`, or `needs-repair` with reasons. | `0` ready, `2` not ready, `1` bad arguments |
| `questions` | Prints the onboarding questions when not ready. Prints `already onboarded; skip onboarding questions` when ready. | `0` when the command ran, `1` bad arguments |
| `init` | Copies the three required templates and the state template into the profile directory. Existing files are skipped, never overwritten. | `0` success, `1` bad arguments or unreadable template |
| `validate` | Runs the same checks as `status` and lists failures. | `0` ready, `2` not ready, `1` bad arguments |

`status` returns `ready` only when all of these hold:

- `profile/state.json` exists and parses, with `schemaVersion: 1`, `onboarded: true`, `confirmedByUser: true`, an integer `profileVersion` of at least 1, non-empty `onboardedAt`, and a non-empty `registers` array of non-empty strings.
- `voice-profile.md`, `examples.md`, and `do-not-copy.md` exist, each with at least 100 non-whitespace characters, and none contains the `ONBOARDING_INCOMPLETE` sentinel.

`needs-onboarding` means there is no usable onboarding record yet. `needs-repair` means a state file exists but is unreadable or inconsistent, or it claims onboarding while a field or required file fails.

`--json` output:

- `status`: `{"state":"ready","ready":true,"reasons":[],"profileDir":"...","registers":["docs"],"profileVersion":1}`
- `questions` when ready: `{"ask":false,"state":"ready"}`
- `questions` when not ready: `{"ask":true,"state":"needs-onboarding","questions":["..."]}`
- `init`: `{"created":["voice-profile.md"],"skipped":[],"profileDir":"..."}`
- `validate`: the same fields as `status`, plus `"valid": true`.

## Repo layout

```text
your-voice/
  README.md
  LICENSE
  .gitignore
  package.json
  skills/your-voice/
    SKILL.md
    references/
      onboarding.md
      profile-template.md
      examples-template.md
      do-not-copy-template.md
      rubric.md
      state-template.json
    scripts/
      voice.mjs
      voice.test.mjs
```

`profile/` is created by `init` and is not tracked. The CLI is `skills/your-voice/scripts/voice.mjs`; the tests are beside it in `voice.test.mjs`. Templates are copied from `skills/your-voice/references/`.

Run the tests from the repo root with `node --test`. They create their own temporary profile directories and do not touch `profile/`.

## Privacy

`profile/` is in `.gitignore` and must never be committed or published. Real samples, names, and private context stay in that folder, or in a home you choose with `--home` or `YOUR_VOICE_HOME`.

The CLI reads and writes only the profile directory it is given. `status`, `questions`, and `validate` do not write anything. `init` never overwrites a file, and the CLI never deletes files. The profile is plain text on your machine, not encrypted storage, so do not store secrets in it.

This repository ships no real profile and no samples. The blank templates carry the `ONBOARDING_INCOMPLETE` sentinel, which the validator rejects. Do not paste private samples, profile files, or feedback into public issues, posts, or demos.

## Limits

- **Not undetectable AI.** The skill does not evade AI detectors and makes no promise about how a draft is classified. Voice fit is judged by a human reader with the rubric.
- **Quality depends on samples.** Few samples, or samples from one surface only, give thin evidence. The profile records gaps instead of inventing traits.
- **A voice rule never overrides a fact.** When a style move and a fact conflict, keep the fact and accept a less voiced sentence.
- **The profile is a snapshot.** Your writing changes. Refresh it on request or after two failed revisions.
- **It only drafts.** Any external action needs your exact approval for that message.
- **An untaught register is not supported yet.** The agent asks one clarifying question, or marks the register as unsupported, instead of guessing.

## Author and license

Built by Darell Joshua, [A_Viscode](https://github.com/a-viscode). MIT licensed, see [LICENSE](LICENSE).
