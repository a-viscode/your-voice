# Blind-read rubric

Use this rubric after the profile files are written and before asking for confirmation, and again for the affected register after a refresh. It answers two questions: does the draft carry the facts, and does it sound like the user in this register? It is not an AI-detector test.

## How to run a blind read

1. Pick the main register and 2 or 3 neutral source texts. Neutral means plain facts or notes that carry no voice cues and no profile wording. Use facts the user supplied, or an ordinary public how-to note. Do not invent personal stories or receipts.
2. Draft 60 to 150 words per probe from the source. Write down the source facts as a fact ledger.
3. Show the reader the fact ledger and the draft only. Hide the profile, the prompt, the source draft, and this rubric's scoring hints. A reader other than the drafter is better when one is available.
4. Ask for the verdict first: "sounds like me", "close", or "AI doing an impression". Then ask for the four 1 to 5 scores and one concrete reason for any score below 4.
5. Run the fact check yourself, line by line, apart from the style verdict.
6. Log the result. Revise once if the verdict is "close" or "AI doing an impression", if any scale is 2 or lower, or if facts fail. Re-score the revision with a reader who has not seen the earlier scores. If it still fails, record the gap and stop. Do not loop, and do not hide a failure.

## Hard gate: fact preservation

| Result | Meaning |
|---|---|
| `PASS` | Every claim, number, unit, name, date, link, quotation, hedge, condition, caveat, attribution, and requested action in the fact ledger survives in the draft. No new fact was added. |
| `FAIL` | Any ledger item is missing, changed, overstated, understated, or invented. A single changed number or dropped caveat is a FAIL. |

A fact failure fails the whole probe, whatever the style scores say. Fix the facts first, rebuild from the ledger, and re-run with a fresh reader when available. Voice never buys a fact back.

## Scales

Score each scale from 1 to 5. Use whole numbers unless the reader insists on halves.

| Scale | 1 | 3 | 5 |
|---|---|---|---|
| **Sounds like user** | Could be any careful writer. No trace of the user's cadence or choices in this register. | Right surface and topic, but the cadence is generic or mixed with another register. | Reads like the user's own writing for this register. A reader who knows the writing would pick it out. |
| **Rhythm and plainness** | Dense, uniform, tangled, or jargon-heavy. Hard for the intended reader to follow. | Mostly readable, with some stiff or long passages, or a rhythm that drifts from the anchors. | Rhythm matches the register and its anchors. A regular reader in the audience follows it without effort. Long sentences, where used, are the user's kind of long. |
| **No AI tells** | Several tells stack up: triads, stock transitions, fake enthusiasm, over-explaining, banned dash connectors, or other items from the profile. | One mild tell, or a weak case of a banned move that a careful edit would catch. | None of the banned moves or named tells appear, and the draft does not fall into the opposite habit of over-perfecting the user's quirks. |
| **Send-worthiness** | Unusable without a full rewrite. The user would not put their name on it. | Usable after real edits. The idea is there, the shape is not. | The user would send it with light edits or none. |

"No AI tells" measures the tells named in this profile and the usual stock moves it lists. It is not a detector score, and it says nothing about whether any tool would label the text as machine-written.

## Verdict

| Verdict | Meaning | Effect on pass bar |
|---|---|---|
| `sounds like me` | The reader would accept it as the user's writing in this register. | Meets the verdict bar when the other gates pass. |
| `close` | Mostly right, with a specific mismatch worth one revision. | Meets the literal verdict bar, but revise once unless the mean is at least 4.0 and no scale is at or below 2. |
| `AI doing an impression` | Sounds like a generic model imitating the user. | Fails, even when facts pass and scores look high. |

## Pass bar

A probe passes only when all of these hold:

1. Fact preservation is `PASS`.
2. The verdict is not `AI doing an impression`.
3. The mean of the four scale scores is at least 4.0.
4. No scale score is 2 or lower.

For onboarding, run 2 or 3 probes and record each one. A register is described as passing only when every probe meets the bar. If one probe passes and one fails, the register is not passing yet. A failed probe may still be saved when the user explicitly confirms the profile; record the failure honestly and never call it a pass.

## Score sheet

| Probe | Register | Facts | Sounds like user | Rhythm and plainness | No AI tells | Send-worthiness | Mean | Verdict | Main reason |
|---|---|---|---|---|---|---|---|---|---|
| 1 |  |  |  |  |  |  |  |  |  |
| 2 |  |  |  |  |  |  |  |  |  |
| 3 |  |  |  |  |  |  |  |  |  |

Record only the scores the reader actually gave. If the reader gives a verdict and no numbers, log the verdict, leave the scale cells empty, and do not invent a mean.

## Feedback log template

Keep the log in `profile/feedback-log.md` or in the conversation. It is local and may hold private context, so it stays out of public issues and posts.

```text
Probe: 1
Register: docs
Source: neutral fact sheet supplied by user, 4 facts
Reader: user / second reader
Facts: PASS or FAIL, list any misses
Scores: sounds like 4, rhythm 4, no tells 5, send-worthiness 4, mean 4.25
Verdict: close
Main reason: "Ending is too formal for me."
Revision: one change tried, what it was
Rescored: facts PASS, mean 4.5, verdict sounds like me
State validation entry: verdict close, mean 4.25
Status: pass / fail, gap noted
```

## Revision and refresh rules

- **"Not me" feedback.** Ask one concrete axis question if it helps. Rebuild from the fact ledger and the anchors, not from the rejected draft. Return a fresh draft and a 1 to 2 line note. Allow at most 2 revisions.
- **Still failing after 2 revisions.** Stop. Do not add invented typos, slang, emoji, or errors. Propose a targeted refresh and ask only about the gap.
- **Targeted refresh.** Add 1 to 3 anchors and the missing rule, then rerun the blind read for the affected register. Bump `profileVersion` after the user confirms the refresh, and validate again.
- **Do not move the bar.** Do not drop a scale, average away a FAIL, or reword the verdict. A lower score with a real reason is more useful than a polite pass.
- **No detector claims.** Never call a draft undetectable, "more human", or immune to AI detectors. This rubric measures fit to the user's register and preservation of facts, nothing else.
