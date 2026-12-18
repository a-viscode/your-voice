#!/usr/bin/env node
// Your Voice CLI. Zero dependencies, Node 18+.
// Reads and writes only the resolved profile directory. Never deletes. No network.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const skillDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REQUIRED_FILES = ['voice-profile.md', 'examples.md', 'do-not-copy.md'];
const SENTINEL_PATTERNS = [/ONBOARDING_INCOMPLETE/i, /<!--\s*replace\b/i];
const MIN_NON_WHITESPACE = 100;

const INIT_FILES = [
  ['voice-profile.md', 'profile-template.md'],
  ['examples.md', 'examples-template.md'],
  ['do-not-copy.md', 'do-not-copy-template.md'],
  ['state.json', 'state-template.json'],
];

const ONBOARDING_QUESTIONS = [
  'Registers: Which writing surfaces do you want drafts for (for example docs, social, essay, chat, resume), which one is the default, and which languages do you write in?',
  'Samples: Can you share 8 to 12 real pieces you wrote, unedited where possible, with 2 to 4 per active register and a mix of typical, best, and edge cases?',
  'Anti-examples: Which 3 to 5 edits, phrases, or generated drafts sound like "not me", and which words or constructions should be banned?',
  'Mechanics: What are your habits for sentence and paragraph length, punctuation including dash rules, jargon and plain-language level, emoji scope, openings, endings, humor, formality, code-switching, and sign-offs?',
  'Privacy: Which names, places, family details, money details, clients, employers, credentials, or topics must never appear in the profile or in drafts?',
  'Blind test: Will you read 2 or 3 short probe drafts against neutral source text and say whether each sounds like you, is close, or is an AI doing an impression?',
  'Confirmation: After you review the profile files and probe results, do you explicitly confirm the profile is yours before it is marked onboarded?',
];

const USAGE = `Usage: voice.mjs <status|questions|init|validate> [--json] [--home <dir>]

Commands:
  status     Report onboarding state. Exit 0 when ready, 2 when not ready.
  questions  Print onboarding questions, or the skip line when ready.
  init       Copy templates into the profile directory without overwriting.
  validate   Check state and required files. Exit 0 only when ready.

Options:
  --json       Print machine-readable JSON.
  --home <dir> Use this profile directory (default: YOUR_VOICE_HOME, else skills/your-voice/profile).
`;

class UsageError extends Error {}
class CliError extends Error {}

function parseArgs(argv) {
  let command = null;
  let home = null;
  let json = false;
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') {
      json = true;
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      help = true;
      continue;
    }
    if (arg === '--home') {
      const value = argv[i + 1];
      if (value === undefined || value === '' || value.startsWith('--')) {
        throw new UsageError('--home requires a directory path');
      }
      home = value;
      i += 1;
      continue;
    }
    if (arg.startsWith('--home=')) {
      const value = arg.slice('--home='.length);
      if (value === '') throw new UsageError('--home requires a directory path');
      home = value;
      continue;
    }
    if (arg.startsWith('-')) throw new UsageError(`unknown option: ${arg}`);
    if (command === null) {
      command = arg;
      continue;
    }
    throw new UsageError(`unexpected argument: ${arg}`);
  }

  return { command, home, json, help };
}

function resolveHome(homeArg) {
  if (homeArg !== null) return path.resolve(homeArg);
  const envHome = process.env.YOUR_VOICE_HOME;
  if (typeof envHome === 'string' && envHome.trim() !== '') return path.resolve(envHome);
  return path.join(skillDir, 'profile');
}

// Single source of truth for state. status, validate, and questions all call this.
function evaluate(homeDir) {
  const reasons = [];
  let state = 'needs-onboarding';
  let parsed = null;

  const statePath = path.join(homeDir, 'state.json');
  let stateText = null;
  try {
    stateText = fs.readFileSync(statePath, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      reasons.push('profile/state.json is missing; onboarding has not started');
    } else {
      state = 'needs-repair';
      reasons.push(`profile/state.json could not be read (${err.code || 'read error'})`);
    }
  }

  if (stateText !== null) {
    try {
      const candidate = JSON.parse(stateText);
      if (candidate !== null && typeof candidate === 'object' && !Array.isArray(candidate)) {
        parsed = candidate;
      } else {
        state = 'needs-repair';
        reasons.push('profile/state.json must contain a JSON object');
      }
    } catch {
      state = 'needs-repair';
      reasons.push('profile/state.json is not valid JSON');
    }
  }

  if (parsed !== null) {
    const claimsOnboarded = parsed.onboarded === true;
    // An existing state that claims onboarding but fails any check is a repair case.
    // A valid, unconfirmed onboarding record is still "needs-onboarding", not a fault.
    if (claimsOnboarded) state = 'needs-repair';

    if (parsed.schemaVersion !== 1) reasons.push('state.schemaVersion must be 1');
    if (!claimsOnboarded) reasons.push('onboarding is not complete (state.onboarded is not true)');
    if (parsed.confirmedByUser !== true) reasons.push('user confirmation is missing (state.confirmedByUser is not true)');
    if (!(Number.isInteger(parsed.profileVersion) && parsed.profileVersion >= 1)) {
      reasons.push('state.profileVersion must be an integer of at least 1');
    }
    if (typeof parsed.onboardedAt !== 'string' || parsed.onboardedAt.trim() === '') {
      reasons.push('state.onboardedAt must be a non-empty ISO timestamp');
    }
    const registersOk =
      Array.isArray(parsed.registers) &&
      parsed.registers.length > 0 &&
      parsed.registers.every((item) => typeof item === 'string' && item.trim() !== '');
    if (!registersOk) reasons.push('state.registers must be a non-empty array of register names');
  }

  for (const name of REQUIRED_FILES) {
    let content;
    try {
      content = fs.readFileSync(path.join(homeDir, name), 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') reasons.push(`required file is missing: profile/${name}`);
      else reasons.push(`required file could not be read: profile/${name} (${err.code || 'read error'})`);
      continue;
    }
    const nonWhitespace = content.replace(/\s/g, '').length;
    if (nonWhitespace < MIN_NON_WHITESPACE) {
      reasons.push(
        `required file is too short: profile/${name} has ${nonWhitespace} non-whitespace characters (needs at least ${MIN_NON_WHITESPACE})`,
      );
    }
    if (SENTINEL_PATTERNS.some((pattern) => pattern.test(content))) {
      reasons.push(`required file still contains a template sentinel: profile/${name}`);
    }
  }

  const ready = reasons.length === 0 && parsed !== null && parsed.onboarded === true;
  if (ready) state = 'ready';
  else if (state === 'ready') state = 'needs-repair';

  const registers = Array.isArray(parsed?.registers)
    ? parsed.registers.filter((item) => typeof item === 'string' && item.trim() !== '').map((item) => item.trim())
    : [];
  const profileVersion = Number.isInteger(parsed?.profileVersion) ? parsed.profileVersion : null;

  return { state, ready, reasons, profileDir: homeDir, registers, profileVersion };
}

function outputJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function cmdStatus(homeDir, json) {
  const report = evaluate(homeDir);
  if (json) {
    outputJson(report);
  } else {
    const lines = [
      `state: ${report.state}`,
      `profileDir: ${report.profileDir}`,
      `profileVersion: ${report.profileVersion === null ? 'none' : report.profileVersion}`,
      `registers: ${report.registers.length > 0 ? report.registers.join(', ') : 'none'}`,
    ];
    if (report.reasons.length > 0) {
      lines.push('reasons:');
      for (const reason of report.reasons) lines.push(`  - ${reason}`);
    }
    process.stdout.write(`${lines.join('\n')}\n`);
  }
  return report.ready ? 0 : 2;
}

function cmdValidate(homeDir, json) {
  const report = evaluate(homeDir);
  if (json) {
    outputJson({ ...report, valid: report.ready });
  } else if (report.ready) {
    process.stdout.write(
      `validate: ready (profileVersion ${report.profileVersion}; registers: ${report.registers.join(', ')})\n`,
    );
  } else {
    const lines = [`validate: not ready (${report.state})`];
    for (const reason of report.reasons) lines.push(`  - ${reason}`);
    process.stdout.write(`${lines.join('\n')}\n`);
  }
  return report.ready ? 0 : 2;
}

function cmdQuestions(homeDir, json) {
  const report = evaluate(homeDir);
  if (report.ready) {
    if (json) outputJson({ ask: false, state: 'ready' });
    else process.stdout.write('already onboarded; skip onboarding questions\n');
    return 0;
  }
  if (json) {
    outputJson({ ask: true, state: report.state, questions: ONBOARDING_QUESTIONS });
  } else {
    const lines = [
      'Onboarding is not complete. Ask these in small phases and wait for answers before moving on.',
      '',
    ];
    ONBOARDING_QUESTIONS.forEach((question, index) => {
      lines.push(`${index + 1}. ${question}`);
    });
    process.stdout.write(`${lines.join('\n')}\n`);
  }
  return 0;
}

function cmdInit(homeDir, json) {
  // Read every template first so a missing template never leaves a half-scaffolded folder.
  const sources = INIT_FILES.map(([target, template]) => {
    const sourcePath = path.join(skillDir, 'references', template);
    let data;
    try {
      data = fs.readFileSync(sourcePath, 'utf8');
    } catch (err) {
      throw new CliError(`cannot read template references/${template} (${err.code || 'read error'})`);
    }
    return { target, data };
  });

  try {
    fs.mkdirSync(homeDir, { recursive: true });
  } catch (err) {
    throw new CliError(`cannot create the profile directory (${err.code || 'write error'})`);
  }

  const created = [];
  const skipped = [];
  for (const { target, data } of sources) {
    const targetPath = path.join(homeDir, target);
    if (fs.existsSync(targetPath)) {
      skipped.push(target);
      continue;
    }
    try {
      fs.writeFileSync(targetPath, data, { encoding: 'utf8', flag: 'wx' });
      created.push(target);
    } catch (err) {
      if (err.code === 'EEXIST') {
        skipped.push(target);
        continue;
      }
      throw new CliError(`cannot create ${target} in the profile directory (${err.code || 'write error'})`);
    }
  }

  if (json) {
    outputJson({ created, skipped, profileDir: homeDir });
  } else {
    process.stdout.write(
      [
        `profileDir: ${homeDir}`,
        `created: ${created.length > 0 ? created.join(', ') : 'none'}`,
        `skipped: ${skipped.length > 0 ? skipped.join(', ') : 'none'}`,
      ].join('\n') + '\n',
    );
  }
  return 0;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    if (err instanceof UsageError) {
      process.stderr.write(`voice: ${err.message}\n\n${USAGE}`);
      return 1;
    }
    throw err;
  }

  if (args.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (args.command === null) {
    process.stderr.write(`voice: missing command\n\n${USAGE}`);
    return 1;
  }

  const homeDir = resolveHome(args.home);
  switch (args.command) {
    case 'status':
      return cmdStatus(homeDir, args.json);
    case 'questions':
      return cmdQuestions(homeDir, args.json);
    case 'init':
      return cmdInit(homeDir, args.json);
    case 'validate':
      return cmdValidate(homeDir, args.json);
    default:
      process.stderr.write(`voice: unknown command: ${args.command}\n\n${USAGE}`);
      return 1;
  }
}

try {
  process.exitCode = main();
} catch (err) {
  const message = err instanceof CliError ? err.message : err && err.message ? err.message : String(err);
  process.stderr.write(`voice: ${message}\n`);
  process.exitCode = 1;
}
