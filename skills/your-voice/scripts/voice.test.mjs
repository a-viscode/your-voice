import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const cli = path.join(scriptsDir, 'voice.mjs');
const referencesDir = path.resolve(scriptsDir, '..', 'references');

// Each fixture is comfortably over 100 non-whitespace characters and contains no sentinel.
const PROFILE_TEXT = [
  '# Voice profile',
  '',
  'Register docs. Default register docs. Language English.',
  '',
  '- Rhythm: short paragraphs, plain words, varied sentence length [docs-01].',
  '- Openings: state the point in the first sentence [docs-01].',
  '- Endings: stop on the consequence or the limit [docs-02].',
  '- Punctuation: no dash connectors; normal compound hyphens are fine [direct 2026-12-18].',
  '- Emoji: none in docs [direct 2026-12-18].',
  '',
].join('\n');

const EXAMPLES_TEXT = [
  '# Anchors',
  '',
  '## docs',
  '',
  '### docs-A1',
  '',
  '- Source: docs-01',
  '- Context: README introduction written for a developer audience',
  '- Privacy label: public',
  '',
  '> Plain words and short paragraphs. The point comes first, then the limit, then what the reader does next.',
  '',
  '### docs-A2',
  '',
  '- Source: docs-02',
  '- Context: release note for an internal tool',
  '- Privacy label: public',
  '',
  '> The export runs once a day. It does not change the existing report. Check the schedule before you depend on it.',
  '',
].join('\n');

const DO_NOT_COPY_TEXT = [
  '# Do not copy',
  '',
  '## Hard exclusions',
  '',
  'No private names, places, family details, money details, clients, employers, credentials, private links, or topics the user marked off-limits. Never invent typos, slang, or emoji the user does not use.',
  '',
  '## Register traps',
  '',
  'Keep docs plain. Do not carry social asides or hashtags into docs or resume copy. Do not over-explain a common word.',
  '',
  '## Overuse traps',
  '',
  'Do not repeat a device in every paragraph and do not stack parentheticals. Do not end every draft the same way.',
  '',
].join('\n');

function makeHome(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'your-voice-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function runCli(home, args) {
  return spawnSync(process.execPath, [cli, ...args], {
    env: { ...process.env, YOUR_VOICE_HOME: home },
    encoding: 'utf8',
    cwd: os.tmpdir(),
  });
}

function spawnVoice(args, { envHome, cwd = os.tmpdir() } = {}) {
  const env = { ...process.env };
  if (envHome === undefined) delete env.YOUR_VOICE_HOME;
  else env.YOUR_VOICE_HOME = envHome;
  return spawnSync(process.execPath, [cli, ...args], { env, encoding: 'utf8', cwd });
}

function readyState(overrides = {}) {
  return {
    schemaVersion: 1,
    onboarded: true,
    confirmedByUser: true,
    profileVersion: 1,
    onboardedAt: '2026-12-18T00:00:00.000Z',
    registers: ['docs'],
    sampleCounts: { docs: 2 },
    validation: {
      register: 'docs',
      probes: 2,
      facts: 'PASS',
      verdicts: ['sounds like me', 'close'],
      rubricMean: 4.0,
    },
    notes: '',
    ...overrides,
  };
}

function writeReadyProfile(home, stateOverrides = {}) {
  fs.writeFileSync(path.join(home, 'voice-profile.md'), PROFILE_TEXT);
  fs.writeFileSync(path.join(home, 'examples.md'), EXAMPLES_TEXT);
  fs.writeFileSync(path.join(home, 'do-not-copy.md'), DO_NOT_COPY_TEXT);
  fs.writeFileSync(path.join(home, 'state.json'), JSON.stringify(readyState(stateOverrides), null, 2));
}

function parseJson(result) {
  assert.equal(result.stderr, '', `unexpected stderr: ${result.stderr}`);
  return JSON.parse(result.stdout);
}

test('fresh home: needs-onboarding exit 2, questions ask for at least six topics, nothing is written', (t) => {
  const home = makeHome(t);

  const status = runCli(home, ['status', '--json']);
  assert.equal(status.status, 2);
  const report = parseJson(status);
  assert.equal(report.state, 'needs-onboarding');
  assert.equal(report.ready, false);
  assert.equal(report.profileDir, home);
  assert.ok(report.reasons.length > 0);
  assert.deepEqual(report.registers, []);

  const questions = runCli(home, ['questions', '--json']);
  assert.equal(questions.status, 0);
  const payload = parseJson(questions);
  assert.equal(payload.ask, true);
  assert.equal(payload.state, 'needs-onboarding');
  assert.ok(Array.isArray(payload.questions));
  assert.ok(payload.questions.length >= 6);
  const joined = payload.questions.join('\n').toLowerCase();
  for (const topic of ['register', 'samples', 'anti-examples', 'mechanics', 'privacy', 'blind', 'confirmation']) {
    assert.ok(joined.includes(topic), `questions should cover ${topic}`);
  }

  const human = runCli(home, ['questions']);
  assert.equal(human.status, 0);
  assert.ok(human.stdout.includes('1. Registers:'));

  assert.equal(fs.readdirSync(home).length, 0, 'read-only commands must not write into the profile home');
});

test('init scaffolds four files, a second init never overwrites, and the profile is still not ready', (t) => {
  const home = makeHome(t);

  const first = runCli(home, ['init', '--json']);
  assert.equal(first.status, 0);
  const firstOut = parseJson(first);
  assert.deepEqual([...firstOut.created].sort(), ['do-not-copy.md', 'examples.md', 'state.json', 'voice-profile.md']);
  assert.deepEqual(firstOut.skipped, []);
  assert.equal(firstOut.profileDir, home);

  for (const name of ['voice-profile.md', 'examples.md', 'do-not-copy.md']) {
    assert.ok(fs.readFileSync(path.join(home, name), 'utf8').includes('ONBOARDING_INCOMPLETE'), `${name} keeps the sentinel`);
  }
  assert.equal(
    fs.readFileSync(path.join(home, 'state.json'), 'utf8'),
    fs.readFileSync(path.join(referencesDir, 'state-template.json'), 'utf8'),
  );
  const scaffolded = JSON.parse(fs.readFileSync(path.join(home, 'state.json'), 'utf8'));
  assert.equal(scaffolded.onboarded, false);
  assert.equal(scaffolded.confirmedByUser, false);

  const status = runCli(home, ['status', '--json']);
  assert.equal(status.status, 2);
  const report = parseJson(status);
  assert.equal(report.state, 'needs-onboarding');
  assert.equal(report.ready, false);

  const custom = '# My partial notes\n\nKeep this exact line.\n';
  fs.writeFileSync(path.join(home, 'do-not-copy.md'), custom);
  const stateBefore = fs.readFileSync(path.join(home, 'state.json'), 'utf8');
  const profileBefore = fs.readFileSync(path.join(home, 'voice-profile.md'), 'utf8');

  const second = runCli(home, ['init', '--json']);
  assert.equal(second.status, 0);
  const secondOut = parseJson(second);
  assert.deepEqual(secondOut.created, []);
  assert.equal(secondOut.skipped.length, 4);
  assert.equal(fs.readFileSync(path.join(home, 'do-not-copy.md'), 'utf8'), custom);
  assert.equal(fs.readFileSync(path.join(home, 'state.json'), 'utf8'), stateBefore);
  assert.equal(fs.readFileSync(path.join(home, 'voice-profile.md'), 'utf8'), profileBefore);
});

test('confirmed valid profile: ready exit 0, validate passes, later runs skip all onboarding questions', (t) => {
  const home = makeHome(t);
  writeReadyProfile(home);

  const status = runCli(home, ['status', '--json']);
  assert.equal(status.status, 0);
  const report = parseJson(status);
  assert.equal(report.state, 'ready');
  assert.equal(report.ready, true);
  assert.deepEqual(report.reasons, []);
  assert.equal(report.profileDir, home);
  assert.deepEqual(report.registers, ['docs']);
  assert.equal(report.profileVersion, 1);

  const humanStatus = runCli(home, ['status']);
  assert.equal(humanStatus.status, 0);
  assert.match(humanStatus.stdout, /^state: ready$/m);

  const validate = runCli(home, ['validate', '--json']);
  assert.equal(validate.status, 0);
  const validated = parseJson(validate);
  assert.equal(validated.valid, true);
  assert.equal(validated.state, 'ready');

  const validateHuman = runCli(home, ['validate']);
  assert.equal(validateHuman.status, 0);
  assert.match(validateHuman.stdout, /^validate: ready/);

  const skipHuman = runCli(home, ['questions']);
  assert.equal(skipHuman.status, 0);
  assert.equal(skipHuman.stdout, 'already onboarded; skip onboarding questions\n');

  const skipJson = runCli(home, ['questions', '--json']);
  assert.equal(skipJson.status, 0);
  assert.deepEqual(parseJson(skipJson), { ask: false, state: 'ready' });

  for (const output of [skipHuman.stdout, skipJson.stdout]) {
    for (const marker of ['Anti-examples', 'Mechanics:', 'Blind test', 'Registers:', 'Samples:']) {
      assert.equal(output.includes(marker), false, `skip output must not contain ${marker}`);
    }
  }
});

test('onboarded true but confirmedByUser false is not ready', (t) => {
  const home = makeHome(t);
  writeReadyProfile(home, { confirmedByUser: false });

  for (const command of ['status', 'validate']) {
    const result = runCli(home, [command, '--json']);
    assert.equal(result.status, 2);
    const report = parseJson(result);
    assert.equal(report.ready, false);
    assert.equal(report.state, 'needs-repair');
    assert.ok(report.reasons.some((reason) => reason.includes('confirmedByUser')));
  }

  const questions = runCli(home, ['questions', '--json']);
  assert.equal(questions.status, 0);
  const payload = parseJson(questions);
  assert.equal(payload.ask, true);
  assert.equal(payload.state, 'needs-repair');
  assert.ok(payload.questions.length >= 6);
});

test('onboarded profile with a missing required file is needs-repair and questions still asks', (t) => {
  const home = makeHome(t);
  writeReadyProfile(home);
  fs.rmSync(path.join(home, 'examples.md'));

  const status = runCli(home, ['status', '--json']);
  assert.equal(status.status, 2);
  const report = parseJson(status);
  assert.equal(report.state, 'needs-repair');
  assert.equal(report.ready, false);
  assert.ok(report.reasons.some((reason) => reason.includes('examples.md')));

  const questions = runCli(home, ['questions', '--json']);
  assert.equal(questions.status, 0);
  const payload = parseJson(questions);
  assert.equal(payload.ask, true);
  assert.equal(payload.state, 'needs-repair');
  assert.ok(payload.questions.length >= 6);

  const human = runCli(home, ['questions']);
  assert.notEqual(human.stdout.trim(), 'already onboarded; skip onboarding questions');

  // Repair scaffolds only the missing file; existing files stay byte-for-byte intact.
  const repaired = runCli(home, ['init', '--json']);
  assert.equal(repaired.status, 0);
  const out = parseJson(repaired);
  assert.deepEqual(out.created, ['examples.md']);
  assert.equal(out.skipped.length, 3);
  assert.equal(fs.readFileSync(path.join(home, 'voice-profile.md'), 'utf8'), PROFILE_TEXT);
  assert.ok(fs.readFileSync(path.join(home, 'state.json'), 'utf8').includes('"onboarded": true'));

  const after = parseJson(runCli(home, ['status', '--json']));
  assert.equal(after.state, 'needs-repair');
  assert.ok(after.reasons.some((reason) => reason.includes('examples.md') && reason.includes('sentinel')));
});

test('a template sentinel in a required file is not ready', (t) => {
  const home = makeHome(t);
  writeReadyProfile(home);
  fs.writeFileSync(
    path.join(home, 'voice-profile.md'),
    `${PROFILE_TEXT}\n<!-- ONBOARDING_INCOMPLETE: replace this template -->\n`,
  );

  const status = runCli(home, ['status', '--json']);
  assert.equal(status.status, 2);
  const report = parseJson(status);
  assert.equal(report.ready, false);
  assert.equal(report.state, 'needs-repair');
  assert.ok(report.reasons.some((reason) => reason.includes('sentinel') && reason.includes('voice-profile.md')));

  const validate = runCli(home, ['validate']);
  assert.equal(validate.status, 2);
  assert.match(validate.stdout, /voice-profile\.md/);
  assert.match(validate.stdout, /not ready \(needs-repair\)/);
});

test('corrupt state JSON is not ready and still asks onboarding questions', (t) => {
  const home = makeHome(t);
  writeReadyProfile(home);
  fs.writeFileSync(path.join(home, 'state.json'), '{ "schemaVersion": 1, "onboarded": tru');

  const status = runCli(home, ['status', '--json']);
  assert.equal(status.status, 2);
  const report = parseJson(status);
  assert.equal(report.ready, false);
  assert.equal(report.state, 'needs-repair');
  assert.ok(report.reasons.some((reason) => reason.includes('not valid JSON')));

  const questions = runCli(home, ['questions', '--json']);
  assert.equal(questions.status, 0);
  const payload = parseJson(questions);
  assert.equal(payload.ask, true);
  assert.equal(payload.state, 'needs-repair');
});

test('required files under 100 non-whitespace characters are rejected even with a ready state', (t) => {
  const home = makeHome(t);
  writeReadyProfile(home);
  fs.writeFileSync(path.join(home, 'do-not-copy.md'), '# Do not copy\n\nShort placeholder.\n');

  const status = runCli(home, ['status', '--json']);
  assert.equal(status.status, 2);
  const report = parseJson(status);
  assert.equal(report.state, 'needs-repair');
  assert.equal(report.ready, false);
  assert.ok(report.reasons.some((reason) => reason.includes('too short') && reason.includes('do-not-copy.md')));
});

test('a ready claim with invalid state fields is not ready', (t) => {
  const cases = [
    { schemaVersion: 2 },
    { profileVersion: 0 },
    { profileVersion: 1.5 },
    { registers: [] },
    { registers: ['docs', '   '] },
    { onboardedAt: '' },
    { registers: 'docs' },
  ];

  for (const overrides of cases) {
    const home = makeHome(t);
    writeReadyProfile(home, overrides);
    const result = runCli(home, ['status', '--json']);
    const label = JSON.stringify(overrides);
    assert.equal(result.status, 2, label);
    const report = parseJson(result);
    assert.equal(report.ready, false, label);
    assert.equal(report.state, 'needs-repair', label);
    assert.ok(report.reasons.length > 0, label);
  }
});

test('filled files with onboarded false stay needs-onboarding and ask questions', (t) => {
  const home = makeHome(t);
  writeReadyProfile(home, { onboarded: false, confirmedByUser: false, profileVersion: 0, onboardedAt: '' });

  const status = runCli(home, ['status', '--json']);
  assert.equal(status.status, 2);
  const report = parseJson(status);
  assert.equal(report.state, 'needs-onboarding');
  assert.equal(report.ready, false);

  const payload = parseJson(runCli(home, ['questions', '--json']));
  assert.equal(payload.ask, true);
  assert.equal(payload.state, 'needs-onboarding');
  assert.ok(payload.questions.length >= 6);
});

test('--home overrides YOUR_VOICE_HOME, accepts relative paths, and works in any position', (t) => {
  const envHome = makeHome(t);
  const cwd = makeHome(t);
  const ready = path.join(cwd, 'ready-profile');
  fs.mkdirSync(ready);
  writeReadyProfile(ready);

  let result = spawnVoice(['status', '--json', '--home', 'ready-profile'], { envHome, cwd });
  assert.equal(result.status, 0);
  let report = parseJson(result);
  assert.equal(report.state, 'ready');
  assert.equal(report.profileDir, ready);

  result = spawnVoice(['--home=ready-profile', '--json', 'status'], { envHome, cwd });
  assert.equal(result.status, 0);
  assert.equal(parseJson(result).profileDir, ready);

  result = spawnVoice(['--home', 'ready-profile', 'questions', '--json'], { envHome, cwd });
  assert.equal(result.status, 0);
  assert.deepEqual(parseJson(result), { ask: false, state: 'ready' });

  result = spawnVoice(['init', '--json', '--home', 'fresh-profile'], { envHome, cwd });
  assert.equal(result.status, 0);
  const initOut = parseJson(result);
  assert.equal(initOut.profileDir, path.join(cwd, 'fresh-profile'));
  assert.equal(initOut.created.length, 4);
  assert.equal(fs.readdirSync(envHome).length, 0, 'YOUR_VOICE_HOME must be ignored when --home is given');
  assert.equal(fs.existsSync(path.join(envHome, 'state.json')), false);
});

test('bad arguments exit 1 with a message, write nothing, and --help exits 0', (t) => {
  const home = makeHome(t);
  const cases = [
    { args: [], needle: 'missing command' },
    { args: ['bogus'], needle: 'unknown command' },
    { args: ['status', '--wat'], needle: 'unknown option' },
    { args: ['status', 'extra'], needle: 'unexpected argument' },
    { args: ['status', '--home'], needle: '--home requires' },
    { args: ['status', '--home', '--json'], needle: '--home requires' },
    { args: ['status', '--home='], needle: '--home requires' },
  ];

  for (const { args, needle } of cases) {
    const result = runCli(home, args);
    assert.equal(result.status, 1, args.join(' '));
    assert.ok(result.stderr.includes(needle), `${args.join(' ')} -> ${result.stderr}`);
    assert.equal(result.stdout, '', args.join(' '));
  }
  assert.equal(fs.readdirSync(home).length, 0);

  const help = runCli(home, ['--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /^Usage: voice\.mjs/m);
  assert.equal(fs.readdirSync(home).length, 0);
});
